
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


// Datos básicos de los mapas: identificador, nombre, descripción y nivel requerido.
const maps = [
    ['map01', 'Pueblo Inicial', 'Zona segura de inicio', 1],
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


// URL base para cargar los recursos gráficos de los mapas.
const assetBaseUrl = process.env.ASSET_BASE_URL || 'http://localhost:5173';


// Identificadores y coordenadas de los portales que conectan los mapas.
const portalDefs = [
    ['portal01', 'map01', 17, 5, 'map02', 1, 5, 1, 'Ruta 01'],
    ['portal01_return', 'map02', 1, 5, 'map01', 2, 5, 1, 'Pueblo Inicial'],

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
        const isStart = id === 'map01';

        await GameMap.findOrCreate({
            where: { id },
            defaults: {
                name,
                description,
                minLevel,
                mapMatrix: isStart ? initialMatrix : matrix,
                background: `${assetBaseUrl}/src/assets/background.png`,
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
                            image: `${assetBaseUrl}/src/assets/tree.png`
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
        ['map01', 70, 20, 10], ['map02', 35, 15, 50], ['map03', 25, 15, 60],
        ['map04', 30, 15, 55], ['map05', 20, 10, 70], ['map06', 35, 15, 50],
        ['map07', 30, 20, 50], ['map08', 35, 15, 50], ['map09', 20, 10, 70]
    ];
    for (const [mapId, nothingWeight, itemWeight, creatureWeight] of eventRules) {
        await MapEventRule.findOrCreate({ where: { mapId }, defaults: { nothingWeight, itemWeight, creatureWeight } });
    }

    const allSpecies = await CreatureSpecies.findAll();
    const byName = Object.fromEntries(allSpecies.map(s => [s.name, s.id]));
    const zoneSpecies = {
        map01: [['Lumino', 50, false], ['Bramblet', 35, false], ['Solara', 5, true]],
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


async function seed() {
    try {
        await sequelize.authenticate();

        await seedMaps();
        await seedPortals();
        await seedSpecies();
        await seedExplorationRules();
        await seedItems();

        console.log('Datos iniciales cargados.');

        process.exit(0);
    } catch (e) {
        console.error(e);
        process.exit(1);
    }
}


seed();
