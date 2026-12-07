// Carga de mapas Tiled para el motor Canvas de Nexus-ui.
// Adaptado de Nexus-master Mapas (src/gameEngine/mapLoader.js): misma resolución de
// rutas relativa al archivo (como Tiled), mismas validaciones, mismos tilesets, capas,
// propiedades, banderas de volteo, propiedad `solid` y objeto de aparición "player".
// Los JSON originales no se modifican: se sirven desde public/data/maps y public/data/tilesets.

// Tamaño de tile del mundo del juego (px). Un tileset de 16 px se dibuja con scale = 2.
const WORLD_TILE_SIZE = 32;

const imageCache = new Map();

// Las rutas dentro de un .json de mapa/tileset son relativas a ese archivo (igual que Tiled).
const resolveUrl = (relative, base) => new URL(relative, new URL(base, document.baseURI)).href;

export const readProps = list => {
    if (!list) return {};
    if (Array.isArray(list)) return Object.fromEntries(list.map(p => [p.name, p.value]));
    return { ...list };
};

async function fetchJson(url, what) {
    let response;
    try {
        response = await fetch(url);
    } catch (error) {
        throw new Error(`Could not fetch ${what} (${url}): ${error.message}`);
    }
    if (!response.ok) throw new Error(`Failed to load ${what} (${url}): ${response.status} ${response.statusText}`);
    try {
        return await response.json();
    } catch (error) {
        throw new Error(`${what} (${url}) is not valid JSON: ${error.message}`);
    }
}

function loadImage(url) {
    if (!imageCache.has(url)) {
        const promise = new Promise((resolve, reject) => {
            const image = new Image();
            image.onload = () => resolve(image);
            image.onerror = () => reject(new Error(`Failed to load image: ${url}`));
            image.src = url;
        });
        // Si falla no se queda en caché, para permitir reintentos.
        promise.catch(() => imageCache.delete(url));
        imageCache.set(url, promise);
    }
    return imageCache.get(url);
}

async function loadTileset(ref, mapUrl) {
    let tileset = ref;
    let baseUrl = mapUrl;
    if (ref.source) {
        baseUrl = resolveUrl(ref.source, mapUrl);
        tileset = await fetchJson(baseUrl, `tileset "${ref.source}"`);
    }
    if (!tileset.image) {
        throw new Error(`Tileset "${tileset.name ?? ref.source}" has no image. Only single-image tilesets are supported.`);
    }
    const image = await loadImage(resolveUrl(tileset.image, baseUrl));
    const tw = tileset.tilewidth, th = tileset.tileheight;
    const margin = tileset.margin ?? 0, spacing = tileset.spacing ?? 0;
    const columns = tileset.columns || Math.floor((image.width - 2 * margin + spacing) / (tw + spacing));
    const rows = Math.floor((image.height - 2 * margin + spacing) / (th + spacing));
    // Una tile es "sólida" si en el tileset tiene la propiedad booleana personalizada `solid`.
    const solid = new Set();
    for (const tile of tileset.tiles ?? []) {
        if (readProps(tile.properties).solid) solid.add(tile.id);
    }
    return {
        name: tileset.name ?? ref.source, firstgid: ref.firstgid, image, tw, th,
        margin, spacing, columns, tilecount: tileset.tilecount || columns * rows, solid,
        source: ref.source ?? null, imageUrl: resolveUrl(tileset.image, baseUrl)
    };
}

const findTileset = (tilesets, gid) => {
    for (let i = tilesets.length - 1; i >= 0; i--) {
        if (gid >= tilesets[i].firstgid) return tilesets[i];
    }
    return null;
};

export async function buildTiledMap(raw, mapUrl, name) {
    if (raw.orientation && raw.orientation !== "orthogonal") {
        throw new Error(`orientation "${raw.orientation}" is not supported (use orthogonal)`);
    }
    if (raw.infinite) {
        throw new Error(`infinite maps are not supported (uncheck "Infinite" in Tiled map properties)`);
    }
    if (raw.tilewidth !== raw.tileheight) throw new Error(`non-square tiles are not supported`);

    const properties = readProps(raw.properties);
    const scale = properties.scale ?? Math.max(1, Math.round(WORLD_TILE_SIZE / raw.tilewidth));
    const tilesets = (await Promise.all((raw.tilesets ?? []).map(ref => loadTileset(ref, mapUrl))))
        .sort((a, b) => a.firstgid - b.firstgid);
    for (const ts of tilesets) {
        if (ts.tw !== raw.tilewidth || ts.th !== raw.tileheight) {
            throw new Error(`tileset "${ts.name}" uses ${ts.tw}x${ts.th} tiles but the map uses ${raw.tilewidth}x${raw.tileheight}`);
        }
    }

    const { width, height } = raw;
    const layers = [];
    const objects = [];
    const solid = new Uint8Array(width * height);

    for (const layer of raw.layers ?? []) {
        if (layer.type === "tilelayer") {
            if (!Array.isArray(layer.data)) {
                throw new Error(`layer "${layer.name}" is not stored as CSV (set Tile Layer Format = CSV in Tiled)`);
            }
            const data = Uint32Array.from(layer.data);
            layers.push({
                name: layer.name, data,
                visible: layer.visible !== false,
                opacity: layer.opacity ?? 1,
                offsetx: layer.offsetx ?? 0, offsety: layer.offsety ?? 0
            });
            for (let i = 0; i < data.length; i++) {
                if (!data[i]) continue;
                const gid = data[i] & 0x1FFFFFFF;
                const ts = findTileset(tilesets, gid);
                if (ts && ts.solid.has(gid - ts.firstgid)) solid[i] = 1;
            }
        } else if (layer.type === "objectgroup") {
            objects.push(...(layer.objects ?? []));
        }
    }
    if (layers.length === 0) throw new Error(`map has no tile layers`);

    const tileSize = raw.tilewidth * scale;
    const map = {
        format: "tiled", name, tileSize, tileWidth: raw.tilewidth, scale, width, height,
        pixelWidth: width * tileSize, pixelHeight: height * tileSize,
        layers, tilesets, solid, properties, objects, spawn: null, spawnTile: null
    };

    // Spawn: objeto llamado "player" (o de clase/tipo "spawn") en cualquier capa de objetos.
    // El punto marca el CENTRO de la tile donde aparece el jugador.
    const spawnObject = objects.find(o => o.name === "player")
        ?? objects.find(o => (o.class ?? o.type) === "spawn");
    if (spawnObject) {
        map.spawn = { x: spawnObject.x * scale - tileSize / 2, y: spawnObject.y * scale - tileSize / 2 };
        map.spawnTile = { tileX: Math.floor(spawnObject.x / raw.tilewidth), tileY: Math.floor(spawnObject.y / raw.tileheight) };
    } else {
        console.warn(`Map "${name}" has no spawn object ("player"); the backend start position is used.`);
    }
    return map;
}

export async function loadTiledMap(url, name) {
    const raw = await fetchJson(url, `map "${name}"`);
    if (!raw.layers || !raw.tilesets) throw new Error(`Map "${name}" (${url}) is not a Tiled JSON map`);
    try {
        return await buildTiledMap(raw, url, name);
    } catch (error) {
        throw new Error(`Map "${name}" (${url}): ${error.message}`);
    }
}
