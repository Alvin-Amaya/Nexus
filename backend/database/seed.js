
require('dotenv').config();

const {
    sequelize,
    GameMap,
    Portal,
    CreatureSpecies,
    Item,
    MapEventRule,
    MapSpawnRule
} = require('../src/models');

// Integración: mapas Tiled (Nexus-master Mapas), criaturas (Nexus_Creatures) e inventario (Nexus_Inventory).
const tiled = require('./tiled');
const CREATURES = require('./data/creatures.data');
const INVENTORY = require('./data/items.data');


// Matriz general de los mapas: 1 representa una pared y 0 una casilla transitable.
const matrix = [
    [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
    [1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
    [1, 0, 0, 1, 1, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
    [1, 1, 0, 1, 1, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1],
    [1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1],
    [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1],
    [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1],
    [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1],
    [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1]
];


// Matriz exclusiva del mapa inicial, que incluye elementos adicionales.
const initialMatrix = [
    [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
    [1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
    [1, 0, 0, 1, 1, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
    [1, 1, 0, 1, 1, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1],
    [1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1],
    [1, 2, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1],
    [1, 2, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1],
    [1, 3, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1],
    [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1]
];


// Localidades principales con tienda y curación (antes una lista fija en inventory.service).
const SERVICE_MAPS = ['map06', 'map07', 'map08'];

// Datos básicos de los mapas: identificador, nombre, descripción y nivel requerido.
const maps = [
    ['map02', 'Ruta 01', 'Pradera de los primeros encuentros', 1],
    ['map03', 'Bosque Antiguo', 'Un bosque de criaturas', 2],
    ['map04', 'Lago Esmeralda', 'Zona acuática', 3],
    ['map05', 'Cueva Rocosa', 'Una cueva de acceso restringido', 4],
    ['map06', 'Pueblo Norte', 'Localidad avanzada', 5],
    ['map07', 'Aldea del Lago', 'Localidad junto al Lago Esmeralda', 5],
    ['map08', 'Puerto Bruma', 'Localidad comercial del norte', 6],
    ['map09', 'Ruta 02', 'Camino elevado hacia las regiones del norte', 6]
];


// Estadísticas base de las especies: nombre, tipo, salud, ataque y defensa.
const species = [
    ['Lumino', 'Luz', 34, 9, 5],
    ['Bramblet', 'Planta', 40, 8, 8],
    ['Cindercub', 'Fuego', 32, 12, 4],
    ['Aquaff', 'Agua', 38, 9, 7],
    ['Voltkit', 'Electrico', 30, 13, 4],
    ['Mossback', 'Planta', 48, 8, 11],
    ['Pebblit', 'Tierra', 42, 10, 9],
    ['Frostfin', 'Hielo', 35, 11, 6],
    ['Noctowl', 'Sombra', 36, 12, 5],
    ['Emberox', 'Fuego', 45, 14, 8],
    ['Shellbit', 'Agua', 50, 8, 13],
    ['Thornox', 'Planta', 46, 13, 9],
    ['Zephyra', 'Aire', 33, 14, 5],
    ['Glacieron', 'Hielo', 52, 13, 11],
    ['Draklet', 'Dragon', 44, 15, 9],
    ['Shadewisp', 'Sombra', 37, 14, 6],
    ['Terrapup', 'Tierra', 48, 10, 12],
    ['Solara', 'Luz', 42, 15, 8],
    ['Aquarion', 'Agua', 55, 14, 12],
    ['Pyronix', 'Fuego', 50, 17, 10]
];


// URL base para cargar los recursos gráficos de los mapas. Vacía = rutas relativas al
// frontend (Nexus-ui sirve public/assets en /assets). Las imágenes NO están en /src/assets.
const assetBaseUrl = (process.env.ASSET_BASE_URL || '').replace(/\/$/, '');


// Identificadores y coordenadas de los portales que conectan los mapas.
const portalDefs = [

    ['portal02', 'map02', 17, 5, 'map03', 1, 5, 2, 'Bosque Antiguo'],
    ['portal02_return', 'map03', 1, 5, 'map02', 2, 5, 1, 'Ruta 01'],

    ['portal03', 'map03', 17, 5, 'map04', 1, 5, 3, 'Lago Esmeralda'],
    ['portal03_return', 'map04', 1, 5, 'map03', 2, 5, 2, 'Bosque Antiguo'],

    ['portal04', 'map04', 17, 5, 'map05', 1, 5, 4, 'Cueva Rocosa'],
    ['portal04_return', 'map05', 1, 5, 'map04', 2, 5, 3, 'Lago Esmeralda'],

    ['portal05', 'map05', 17, 5, 'map06', 1, 5, 5, 'Pueblo Norte'],
    ['portal05_return', 'map06', 1, 5, 'map05', 2, 5, 4, 'Cueva Rocosa'],
    ['portal06', 'map06', 17, 5, 'map07', 1, 5, 5, 'Aldea del Lago'],
    ['portal06_return', 'map07', 1, 5, 'map06', 2, 5, 5, 'Pueblo Norte'],
    ['portal07', 'map07', 17, 5, 'map08', 1, 5, 6, 'Puerto Bruma'],
    ['portal07_return', 'map08', 1, 5, 'map07', 2, 5, 5, 'Aldea del Lago'],
    ['portal08', 'map08', 17, 5, 'map09', 1, 5, 6, 'Ruta 02'],
    ['portal08_return', 'map09', 1, 5, 'map08', 2, 5, 6, 'Puerto Bruma']
];


// Objetos iniciales: código, nombre, descripción, tipo, poder y precio.
const items = [
    [
        'capture_orb',
        'Orbe de captura',
        'Permite intentar capturar una criatura.',
        'capture',
        0,
        25
    ],
    [
        'super_orb',
        'Orbe superior',
        'Mejora la probabilidad de captura.',
        'capture',
        20,
        60
    ],
    [
        'potion',
        'Poción',
        'Recupera 30 puntos de salud.',
        'healing',
        30,
        15
    ],
    [
        'mega_potion',
        'Superpoción',
        'Recupera 70 puntos de salud.',
        'healing',
        70,
        40
    ]
];


async function seedMaps() {
    for (const [id, name, description, minLevel] of maps) {
        const isStart = false;

        await GameMap.findOrCreate({
            where: { id },
            defaults: {
                name,
                description,
                minLevel,
                hasServices: SERVICE_MAPS.includes(id),
                mapMatrix: isStart ? initialMatrix : matrix,
                background: `${assetBaseUrl}/assets/background.png`,
                playerStart: {
                    tileX: 2,
                    tileY: 5
                },
                elements: isStart
                    ? [
                        {
                            type: 'tree',
                            tileX: 1,
                            tileY: 5,
                            width: 1,
                            height: 1,
                            image: `${assetBaseUrl}/assets/tree.png`
                        }
                    ]
                    : []
            }
        });
    }
}


async function seedPortals() {
    for (const portal of portalDefs) {
        const [
            id,
            sourceMapId,
            tileX,
            tileY,
            destinationMapId,
            destinationX,
            destinationY,
            requiredLevel,
            label
        ] = portal;

        await Portal.findOrCreate({
            where: { id },
            defaults: {
                sourceMapId,
                tileX,
                tileY,
                destinationMapId,
                destinationX,
                destinationY,
                requiredLevel,
                label
            }
        });
    }
}


async function seedSpecies() {
    for (const [name, type, baseHealth, baseAttack, baseDefense] of species) {
        await CreatureSpecies.findOrCreate({
            where: { name },
            defaults: {
                type,
                baseHealth,
                baseAttack,
                baseDefense,
                description: `Criatura de tipo ${type}.`
            }
        });
    }
}


async function seedExplorationRules() {
    const eventRules = [
        ['map02', 35, 15, 50], ['map03', 25, 15, 60],
        ['map04', 30, 15, 55], ['map05', 20, 10, 70], ['map06', 35, 15, 50],
        ['map07', 30, 20, 50], ['map08', 35, 15, 50], ['map09', 20, 10, 70]
    ];
    for (const [mapId, nothingWeight, itemWeight, creatureWeight] of eventRules) {
        await MapEventRule.findOrCreate({ where: { mapId }, defaults: { nothingWeight, itemWeight, creatureWeight } });
    }

    const allSpecies = await CreatureSpecies.findAll();
    const byName = Object.fromEntries(allSpecies.map(s => [s.name, s.id]));
    const zoneSpecies = {
        map02: [['Bramblet', 35, false], ['Cindercub', 25, false], ['Voltkit', 25, false], ['Draklet', 2, true], ['Solara', 3, true]],
        map03: [['Mossback', 30, false], ['Thornox', 25, false], ['Noctowl', 20, false], ['Shadewisp', 15, false], ['Draklet', 3, true]],
        map04: [['Aquaff', 30, false], ['Frostfin', 25, false], ['Shellbit', 25, false], ['Aquarion', 4, true]],
        map05: [['Pebblit', 25, false], ['Terrapup', 25, false], ['Emberox', 20, false], ['Glacieron', 15, false], ['Pyronix', 3, true]],
        map06: [['Zephyra', 25, false], ['Solara', 25, false], ['Aquarion', 20, false], ['Draklet', 4, true]],
        map07: [['Aquaff', 25, false], ['Frostfin', 20, false], ['Aquarion', 20, false], ['Glacieron', 4, true]],
        map08: [['Voltkit', 25, false], ['Noctowl', 20, false], ['Zephyra', 20, false], ['Pyronix', 4, true]],
        map09: [['Draklet', 25, false], ['Glacieron', 20, false], ['Pyronix', 15, false], ['Solara', 4, true]]
    };
    for (const [mapId, entries] of Object.entries(zoneSpecies)) {
        for (const [name, weight, rare] of entries) {
            await MapSpawnRule.findOrCreate({ where: { mapId, speciesId: byName[name] }, defaults: { weight, rare } });
        }
    }
}


async function seedItems() {
    for (const [code, name, description, type, power, price] of items) {
        await Item.findOrCreate({
            where: { code },
            defaults: {
                name,
                description,
                type,
                power,
                price
            }
        });
    }
}


// ---------------------------------------------------------------------------
// INTEGRACIÓN — Mapas Tiled
// ---------------------------------------------------------------------------
// Los JSON de Tiled se conservan sin cambios en frontend/public/data/maps y los
// renderiza el motor Canvas de Nexus-ui. Aquí se leen para registrar cada mapa en
// GameMap con su matriz de colisión (tiles con la propiedad `solid` del tileset) y
// su punto de aparición (objeto "player"), de forma que el movimiento, los portales,
// los desbloqueos y la exploración existentes funcionen igual que con los mapas heredados.
// [id, nombre, descripción, nivel mínimo, tiene tienda/curación]
const tiledMaps = [
    ['santuario', 'Santuario', 'Santuario de Luminan. Zona segura de inicio con tienda y curación.', 1, true],
    ['bosque', 'Bosque encantado', 'Bosque de Bolso, lleno de criaturas de tipo Planta y Hongo.', 1, false],
    ['pueblo', 'Pueblo medieval', 'La Aldea que protege Aurelio. Localidad con tienda y curación.', 1, true],
    ['desierto', 'Desierto de las ruinas', 'Ruinas custodiadas por Fenrir.', 1, false],
    ['hielo', 'Reino de hielo', 'Zona helada de Ámbar.', 1, false]
];

// Portales del hub (ver lore-rules.js): todos salen del Santuario y cada mundo tiene un
// único portal de regreso. Las casillas se validan al cargar el seed (transitables y alcanzables).
const lore = require('../src/utils/lore-rules');
const tiledPortalDefs = [
    ...lore.HUB_PORTALS.map(p => [p.id, lore.HOME_MAP, p.tile[0], p.tile[1], p.world, p.arrive[0], p.arrive[1], 1, p.label, p.cost]),
    ...lore.RETURN_PORTALS.map(p => [p.id, p.world, p.tile[0], p.tile[1], lore.HOME_MAP, p.arrive[0], p.arrive[1], 1, 'Santuario', 0])
];

async function seedTiledMaps() {
    const loaded = {};
    for (const [id, name, description, minLevel, hasServices] of tiledMaps) {
        const data = tiled.loadTiledMap(id);
        loaded[id] = data;
        const values = {
            name,
            description,
            minLevel,
            format: 'tiled',
            tiledUrl: `/data/maps/${id}.json`,
            tileSize: data.tileSize,
            mapMatrix: data.matrix,
            background: null,
            playerStart: data.spawn,
            elements: [],
            hasServices
        };
        const [map, created] = await GameMap.findOrCreate({ where: { id }, defaults: values });
        // La geometría se deriva siempre del JSON original: si el mapa se edita en Tiled,
        // volver a ejecutar el seed actualiza colisiones y aparición sin tocar jugadores.
        if (!created) {
            await map.update({ format: 'tiled', tiledUrl: values.tiledUrl, tileSize: values.tileSize, mapMatrix: values.mapMatrix, playerStart: values.playerStart });
        }
    }
    return loaded;
}

async function seedTiledPortals(loaded) {
    for (const [id, sourceMapId, tileX, tileY, destinationMapId, destinationX, destinationY, requiredLevel, label, energyCost] of tiledPortalDefs) {
        for (const [mapId, x, y, what] of [[sourceMapId, tileX, tileY, 'origen'], [destinationMapId, destinationX, destinationY, 'destino']]) {
            const map = loaded[mapId] || (await GameMap.findByPk(mapId));
            if (!map) throw new Error(`Portal ${id}: el mapa ${mapId} no existe.`);
            const matrix = map.matrix || map.mapMatrix;
            if (!matrix[y] || matrix[y][x] === undefined || matrix[y][x] === 1) {
                throw new Error(`Portal ${id}: la casilla de ${what} (${x},${y}) en ${mapId} no es transitable.`);
            }
            if (map.reachable && !map.reachable[y][x]) {
                throw new Error(`Portal ${id}: la casilla de ${what} (${x},${y}) en ${mapId} no es alcanzable desde la aparición.`);
            }
        }
        await Portal.findOrCreate({
            where: { id },
            defaults: { sourceMapId, tileX, tileY, destinationMapId, destinationX, destinationY, requiredLevel, label, energyCost }
        });
        // Idempotente: si se cambia el diseño del hub, el seed actualiza los portales existentes.
        await Portal.update({ sourceMapId, tileX, tileY, destinationMapId, destinationX, destinationY, requiredLevel, label, energyCost }, { where: { id } });
    }
}

// ---------------------------------------------------------------------------
// INTEGRACIÓN — Criaturas (Nexus_Creatures)
// ---------------------------------------------------------------------------
// Las 25 criaturas conservan nombre, rol, variante, tipos, sprite, animación,
// estadísticas de tiempo real (realtimeStats) y botín. El combate por turnos del
// backend usa baseHealth/baseAttack/baseDefense con la escala de las 20 especies
// existentes (salud 30-55, ataque 8-17, defensa 4-13), así que esos tres valores se
// DERIVAN de las estadísticas originales con esta conversión documentada (monótona:
// conserva el orden relativo entre criaturas). Las especies existentes no se tocan.
const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
function turnBasedStats({ role, realtime }) {
    const { maxHp, speed, damage } = realtime;
    if (role === 'boss' || role === 'guardian') {
        return {
            baseHealth: clamp(Math.round(60 + (maxHp - 200) * 30 / 200), 60, 90),
            baseAttack: clamp(14 + 2 * (damage - 2) + Math.round(speed / 40), 14, 20),
            baseDefense: clamp(10 + Math.round((maxHp - 260) / 50), 9, 14)
        };
    }
    return {
        baseHealth: clamp(Math.round(30 + (maxHp - 10) * 25 / 80), 30, 55),
        baseAttack: clamp(8 + 2 * (damage - 1) + Math.round(speed / 40), 8, 17),
        baseDefense: clamp(4 + Math.round((maxHp - 10) / 10) + (speed < 30 ? 2 : 0), 4, 13)
    };
}

const capitalize = text => text.charAt(0).toUpperCase() + text.slice(1);

async function seedNexusCreatures() {
    for (const c of CREATURES) {
        const stats = turnBasedStats(c);
        const values = {
            name: c.name,
            type: capitalize(c.types[0]),
            description: c.description,
            ...stats,
            image: `/assets/creatures/sprites/${c.sprite.file}`,
            code: c.code,
            role: c.role,
            kind: c.kind,
            model: c.model,
            types: c.types.map(capitalize),
            captureRate: c.captureRate,
            capturable: c.capturable,
            sprite: { ...c.sprite, url: `/assets/creatures/sprites/${c.sprite.file}` },
            animation: `/assets/creatures/animations/${c.code}.json`,
            realtimeStats: c.realtime,
            lootTable: c.loot,
            zones: c.zones
        };
        const [species, created] = await CreatureSpecies.findOrCreate({ where: { name: c.name }, defaults: values });
        if (!created && !species.code) await species.update(values);
    }
}

// Reglas de exploración de los mapas Tiled y apariciones según las zonas de Nexus_Creatures.
// Especies: peso 30 · variantes: peso 15 · jefes: peso 0 (no salen al explorar; se
// enfrentan en el mapa) · Aurelio (protector): sin regla, no se puede combatir ni capturar.
async function seedNexusExplorationRules() {
    const eventRules = [
        ['santuario', 40, 20, 40], ['bosque', 25, 15, 60], ['pueblo', 60, 25, 15],
        ['desierto', 25, 15, 60], ['hielo', 20, 10, 70]
    ];
    for (const [mapId, nothingWeight, itemWeight, creatureWeight] of eventRules) {
        await MapEventRule.findOrCreate({ where: { mapId }, defaults: { nothingWeight, itemWeight, creatureWeight } });
    }
    const byCode = Object.fromEntries((await CreatureSpecies.findAll()).filter(s => s.code).map(s => [s.code, s]));
    for (const c of CREATURES) {
        if (c.role === 'guardian' || !c.capturable && c.role !== 'boss') continue;
        const species = byCode[c.code];
        for (const mapId of c.zones) {
            const weight = c.role === 'boss' ? 0 : (c.kind === 'variante' ? 15 : 30);
            await MapSpawnRule.findOrCreate({
                where: { mapId, speciesId: species.id },
                defaults: { weight, rare: c.role === 'boss' || c.kind === 'variante' }
            });
        }
    }
}

// ---------------------------------------------------------------------------
// INTEGRACIÓN — Inventario (Nexus_Inventory)
// ---------------------------------------------------------------------------
// 46 objetos con su categoría, rareza, descripción, icono, límite de pila y efecto.
// `type` (capture/healing/misc) se conserva para la lógica existente. Se venden en la
// tienda las curaciones, cápsulas y especiales de rareza común a rara, al precio `value`
// del catálogo; materiales, coleccionables, misión y objetos épicos/legendarios se
// obtienen como botín.
const ITEM_TYPE_BY_CATEGORY = { healing: 'healing', capsule: 'capture' };
const SHOP_CATEGORIES = new Set(['healing', 'capsule', 'special']);
const SHOP_RARITIES = new Set(['common', 'uncommon', 'rare']);

function inventoryItemValues(def, order) {
    const effect = def.effect || null;
    return {
        name: def.name,
        description: def.description,
        type: ITEM_TYPE_BY_CATEGORY[def.category] || 'misc',
        power: effect && effect.type === 'heal' ? (effect.flat || 0) : 0,
        price: def.value || 0,
        category: def.category,
        rarity: def.rarity,
        stackMax: def.stackMax,
        icon: `/assets/items/${def.icon}`,
        effect,
        captureProfile: def.capture || null,
        usable: def.usable !== false && Boolean(effect),
        droppable: def.droppable !== false,
        purchasable: SHOP_CATEGORIES.has(def.category) && SHOP_RARITIES.has(def.rarity) && (def.value || 0) > 0,
        sortOrder: order
    };
}

async function seedInventoryItems() {
    // Objetos existentes del backend: se conservan nombre, descripción, poder y precio;
    // solo se completan los campos nuevos. "potion" existe en ambos catálogos: se
    // fusiona en el registro existente (30 PS) para no alterar el equilibrio actual.
    const legacy = {
        capture_orb: { category: 'capsule', rarity: 'common', stackMax: 99, captureProfile: { multiplier: 1 }, effect: { type: 'capture' }, sortOrder: 100 },
        super_orb: { category: 'capsule', rarity: 'uncommon', stackMax: 99, captureProfile: { multiplier: 1.5 }, effect: { type: 'capture' }, sortOrder: 101 },
        potion: { category: 'healing', rarity: 'common', stackMax: 99, icon: '/assets/items/healing/potion.png', effect: { type: 'heal', flat: 30 }, sortOrder: 1 },
        mega_potion: { category: 'healing', rarity: 'uncommon', stackMax: 50, effect: { type: 'heal', flat: 70 }, sortOrder: 102 }
    };
    for (const [code, values] of Object.entries(legacy)) {
        const item = await Item.findOne({ where: { code } });
        if (item && !item.category) await item.update(values);
    }
    let order = 0;
    for (const def of INVENTORY.items) {
        order += 1;
        if (legacy[def.id]) continue;
        const values = inventoryItemValues(def, order);
        const [item, created] = await Item.findOrCreate({ where: { code: def.id }, defaults: values });
        if (!created && !item.category) await item.update(values);
    }
}

async function seed() {
    try {
        await sequelize.authenticate();

        await seedMaps();
        await seedPortals();
        await seedSpecies();
        await seedExplorationRules();
        await seedItems();

        const loaded = await seedTiledMaps();
        await seedTiledPortals(loaded);
        await seedNexusCreatures();
        await seedNexusExplorationRules();
        await seedInventoryItems();
        await require('./lore').applyLore();

        console.log('Datos iniciales cargados.');

        process.exit(0);
    } catch (e) {
        console.error(e);
        process.exit(1);
    }
}


seed();
