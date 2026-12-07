// Lectura de los mapas Tiled (Nexus-master Mapas) para registrarlos en GameMap.
// Los JSON no se modifican: se leen desde la carpeta de datos del frontend
// (frontend/public/data), que es desde donde los carga el motor Canvas.
const fs = require('fs');
const path = require('path');

const GID_MASK = 0x1FFFFFFF;
const WORLD_TILE_SIZE = 32; // mismo criterio que el mapLoader original: tiles de 16 px × 2

function dataDir() {
    return path.resolve(process.env.GAME_DATA_DIR || path.join(__dirname, '..', '..', 'frontend', 'public', 'data'));
}

function readJson(file) {
    try {
        return JSON.parse(fs.readFileSync(file, 'utf8'));
    } catch (error) {
        throw new Error(`No se pudo leer ${file}: ${error.message}`);
    }
}

const readProps = list => Array.isArray(list) ? Object.fromEntries(list.map(p => [p.name, p.value])) : { ...(list || {}) };

function loadTiledMap(id) {
    const mapFile = path.join(dataDir(), 'maps', `${id}.json`);
    const raw = readJson(mapFile);
    if (raw.orientation && raw.orientation !== 'orthogonal') throw new Error(`${id}: solo se admiten mapas ortogonales.`);
    if (raw.infinite) throw new Error(`${id}: no se admiten mapas infinitos.`);

    const tilesets = (raw.tilesets || []).map(ref => {
        const ts = ref.source ? readJson(path.resolve(path.dirname(mapFile), ref.source)) : ref;
        const imageFile = path.resolve(path.dirname(ref.source ? path.resolve(path.dirname(mapFile), ref.source) : mapFile), ts.image);
        if (!fs.existsSync(imageFile)) throw new Error(`${id}: falta la imagen del tileset ${ts.image} (${imageFile}).`);
        const solid = new Set((ts.tiles || []).filter(t => readProps(t.properties).solid).map(t => t.id));
        return { firstgid: ref.firstgid, solid, image: imageFile };
    }).sort((a, b) => a.firstgid - b.firstgid);

    const { width, height } = raw;
    const solid = new Array(width * height).fill(0);
    const objects = [];
    for (const layer of raw.layers || []) {
        if (layer.type === 'tilelayer') {
            if (!Array.isArray(layer.data)) throw new Error(`${id}: la capa ${layer.name} no está en CSV.`);
            layer.data.forEach((value, i) => {
                if (!value) return;
                const gid = value & GID_MASK;
                let ts = null;
                for (let k = tilesets.length - 1; k >= 0; k--) if (gid >= tilesets[k].firstgid) { ts = tilesets[k]; break; }
                if (ts && ts.solid.has(gid - ts.firstgid)) solid[i] = 1;
            });
        } else if (layer.type === 'objectgroup') {
            objects.push(...(layer.objects || []));
        }
    }

    const matrix = [];
    for (let y = 0; y < height; y++) matrix.push(solid.slice(y * width, (y + 1) * width));
    // El manantial del Santuario ocupa casillas sólidas que no existen en el JSON de Tiled.
    const spring = require('../src/utils/lore-rules').SPRING;
    if (spring && spring.map === id) {
        for (let dy = 0; dy < spring.height; dy++) for (let dx = 0; dx < spring.width; dx++) matrix[spring.tileY + dy][spring.tileX + dx] = 1;
    }

    // Punto de aparición: objeto "player" (centro de la tile), igual que el mapLoader original.
    const spawnObject = objects.find(o => o.name === 'player') || objects.find(o => (o.class || o.type) === 'spawn');
    let spawn;
    if (spawnObject) {
        spawn = { tileX: Math.floor(spawnObject.x / raw.tilewidth), tileY: Math.floor(spawnObject.y / raw.tileheight) };
    } else {
        // Sin objeto de aparición: la tile transitable más cercana al centro.
        let best = null, bestDist = Infinity;
        for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
            if (matrix[y][x]) continue;
            const d = (x - (width - 1) / 2) ** 2 + (y - (height - 1) / 2) ** 2;
            if (d < bestDist) { bestDist = d; best = { tileX: x, tileY: y }; }
        }
        spawn = best;
    }
    if (!spawn || matrix[spawn.tileY][spawn.tileX]) throw new Error(`${id}: el punto de aparición no es transitable.`);

    // Casillas alcanzables a pie desde la aparición (para validar portales).
    const reachable = matrix.map(row => row.map(() => false));
    const queue = [[spawn.tileX, spawn.tileY]];
    reachable[spawn.tileY][spawn.tileX] = true;
    while (queue.length) {
        const [x, y] = queue.shift();
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
            const nx = x + dx, ny = y + dy;
            if (nx < 0 || ny < 0 || nx >= width || ny >= height || matrix[ny][nx] || reachable[ny][nx]) continue;
            reachable[ny][nx] = true;
            queue.push([nx, ny]);
        }
    }

    const scale = readProps(raw.properties).scale || Math.max(1, Math.round(WORLD_TILE_SIZE / raw.tilewidth));
    return { id, width, height, tileSize: raw.tilewidth * scale, matrix, spawn, reachable, layers: raw.layers.length };
}

module.exports = { loadTiledMap, dataDir };
