// Integración de Nexus_Creatures con el motor Canvas de Nexus-ui y con el backend.
// Las criaturas que el backend configura para la zona (MapSpawnRule, campo `spawns` del
// mapa) se crean como entidades del Stage con su clase, IA, sprite, animaciones y efectos
// originales. Cuando una criatura alcanza al jugador (evento 'hit-player') se avisa a la
// GUI, que abre el encuentro en el backend (POST /exploration/encounters).
import { CreatureBase, spawnAtTile, CREATURE_BY_ID } from './index.js';
import { createCreatureStageView } from './stageAdapter.js';

// Los sprites se sirven desde public/assets/creatures/sprites.
CreatureBase.assetBase = '/assets/creatures/sprites/';

const MAX_COMMON = 7;           // criaturas comunes simultáneas por mapa
const MIN_DIST_FROM_PLAYER = 6; // tiles

function reachableTiles(stage, from) {
    const h = stage.mapMatrix.length, w = stage.mapMatrix[0].length;
    const seen = new Set([`${from.tileX},${from.tileY}`]);
    const queue = [[from.tileX, from.tileY]];
    const out = [];
    while (queue.length) {
        const [x, y] = queue.shift();
        out.push({ tileX: x, tileY: y, dist: Math.abs(x - from.tileX) + Math.abs(y - from.tileY) });
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
            const nx = x + dx, ny = y + dy, key = `${nx},${ny}`;
            if (nx < 0 || ny < 0 || nx >= w || ny >= h || seen.has(key) || stage.mapMatrix[ny][nx] === 1) continue;
            seen.add(key);
            queue.push([nx, ny]);
        }
    }
    return out;
}

function weightedPick(list) {
    const total = list.reduce((sum, e) => sum + e.weight, 0);
    let roll = Math.random() * total;
    for (const e of list) { roll -= e.weight; if (roll <= 0) return e; }
    return list[list.length - 1];
}

// Crea las criaturas del mapa en el Stage:
//  - Comunes: solo ambiente. Vagan pero NO atacan ni inician combates (los encuentros
//    aleatorios los decide el servidor).
//  - Jefes: estáticos en la posición que fija el servidor (map.bosses). Acercarse a su zona
//    dispara el encuentro, que el backend valida.
// Devuelve la lista de criaturas creadas.
export function populateStage(stage, spawns = [], { random = Math.random, bosses = [] } = {}) {
    if (!stage.tiled || !stage.player) return [];
    const view = createCreatureStageView(stage);
    const created = [];

    // Jefes estáticos.
    for (const b of bosses || []) {
        if (!CREATURE_BY_ID[b.code]) continue;
        try {
            const boss = spawnAtTile(view, b.code, b.tileX, b.tileY);
            boss.hostile = false;          // sin daño por contacto ni persecución en tiempo real
            boss.aggroRange = 0;
            boss.speed = 0;
            boss.think = function () { this.vx = 0; this.vy = 0; this.moving = false; };
            boss.isStaticBoss = true;
            boss.bossCode = b.code;
            boss.hpBar = false;
            if (boss.config) boss.config.hpBar = false;
            created.push(boss);
        } catch (error) {
            console.warn(`No se pudo crear al jefe ${b.code}:`, error);
        }
    }

    if (!Array.isArray(spawns) || spawns.length === 0) return created;
    const start = { tileX: stage.player.tileX, tileY: stage.player.tileY };
    const portalKeys = new Set(stage.portals.map(p => `${p.tileX},${p.tileY}`));
    const bossKeys = new Set((bosses || []).map(b => `${b.tileX},${b.tileY}`));
    const tiles = reachableTiles(stage, start).filter(t => !portalKeys.has(`${t.tileX},${t.tileY}`) && !bossKeys.has(`${t.tileX},${t.tileY}`));
    const used = new Set();
    const take = (minDist, maxDist = Infinity) => {
        const options = tiles.filter(t => t.dist >= minDist && t.dist <= maxDist && !used.has(`${t.tileX},${t.tileY}`));
        if (!options.length) return null;
        const tile = options[Math.floor(random() * options.length)];
        used.add(`${tile.tileX},${tile.tileY}`);
        return tile;
    };
    const commons = spawns.filter(s => s.role === 'common' && s.weight > 0);
    if (commons.length) {
        // Al menos una de cada especie de la zona (no se pierde ninguna variante) y el resto ponderado.
        const order = [...commons];
        while (order.length < MAX_COMMON) order.push(weightedPick(commons));
        for (const s of order.slice(0, Math.max(MAX_COMMON, commons.length))) {
            const tile = take(MIN_DIST_FROM_PLAYER);
            if (!tile || !CREATURE_BY_ID[s.code]) continue;
            try {
                const creature = spawnAtTile(view, s.code, tile.tileX, tile.tileY);
                creature.hostile = false;   // ambiente: no hiere ni inicia combates
                creature.aggroRange = 0;
                creature.ambient = true;
                created.push(creature);
            } catch (error) {
                console.warn(`No se pudo crear la criatura ${s.code}:`, error);
            }
        }
    }
    return created;
}

// Devuelve el jefe (de map.bosses) cuya zona contiene el tile dado; el servidor lo vuelve a validar.
export function bossInRange(bosses = [], tileX, tileY) {
    return (bosses || []).find(b => Math.max(Math.abs(b.tileX - tileX), Math.abs(b.tileY - tileY)) <= (b.radius ?? 3)) || null;
}

export { CreatureBase };
