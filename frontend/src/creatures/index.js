// Registro de las 25 criaturas de Nexus + utilidades para crearlas en un Stage.
//
//   import { spawnCreature, spawnAtTile, CREATURE_REGISTRY, ZONE_CREATURES } from './creatures/index.js';
//   const boss = spawnAtTile(stage, 'luminan', 20, 15);      // la añade a stage.entities
//
// 17 especies (una por imagen de referencia) + 8 variantes que reutilizan el modelo
// de su especie con otra paleta/parámetros. La columna `model` indica qué clase y
// qué spritesheet comparten.
import { CreatureBase } from './CreatureBase.js';
import { Luminan } from './Luminan.js';
import { Bolso } from './Bolso.js';
import { Ambar } from './Ambar.js';
import { Aurelio } from './Aurelio.js';
import { Fenrir } from './Fenrir.js';
import { Bartolomeo, BARTOLOMEO_NEVADO } from './Bartolomeo.js';
import { Gactus } from './Gactus.js';
import { Gatongo } from './Gatongo.js';
import { Ignis, IGNIS_VIOLETA, IGNIS_DORADO } from './Ignis.js';
import { Kira, KIRA_ESCARCHA } from './Kira.js';
import { Manuelitos, MANUELITOS_NIEVE, ManuelitosPilar } from './Manuelitos.js';
import { Planta1 } from './Planta1.js';
import { Planta2, PLANTA2_ESCARCHADA } from './Planta2.js';
import { Producto666 } from './Producto666.js';
import { Tizon } from './Tizon.js';
import { Vortice } from './Vortice.js';
import { Zenits, ZENITS_ARENAS } from './Zenits.js';

// kind: 'especie' (modelo propio, con imagen de referencia) | 'variante' (reutiliza el modelo de `model`)
export const CREATURE_REGISTRY = [
    // --- Especiales ---
    { id: 'luminan', name: 'Luminan', role: 'boss', kind: 'especie', cls: Luminan, config: {}, zones: ['santuario'], model: 'luminan', file: 'Luminan.js' },
    { id: 'bolso', name: 'Bolso', role: 'boss', kind: 'especie', cls: Bolso, config: {}, zones: ['bosque'], model: 'bolso', file: 'Bolso.js' },
    { id: 'ambar', name: 'Ámbar', role: 'boss', kind: 'especie', cls: Ambar, config: {}, zones: ['hielo'], model: 'ambar', file: 'Ambar.js' },
    { id: 'aurelio', name: 'Aurelio', role: 'guardian', kind: 'especie', cls: Aurelio, config: {}, zones: ['pueblo'], model: 'aurelio', file: 'Aurelio.js' },
    { id: 'fenrir', name: 'Fenrir', role: 'boss', kind: 'especie', cls: Fenrir, config: {}, zones: ['desierto'], model: 'fenrir', file: 'Fenrir.js' },
    // --- Comunes: especies ---
    { id: 'bartolomeo', name: 'Bartolomeo', role: 'common', kind: 'especie', cls: Bartolomeo, config: {}, zones: ['pueblo'], model: 'bartolomeo', file: 'Bartolomeo.js' },
    { id: 'gactus', name: 'Gactus', role: 'common', kind: 'especie', cls: Gactus, config: {}, zones: ['desierto'], model: 'gactus', file: 'Gactus.js' },
    { id: 'gatongo', name: 'Gatongo', role: 'common', kind: 'especie', cls: Gatongo, config: {}, zones: ['bosque'], model: 'gatongo', file: 'Gatongo.js' },
    { id: 'ignis', name: 'Ignis', role: 'common', kind: 'especie', cls: Ignis, config: {}, zones: ['bosque'], model: 'ignis', file: 'Ignis.js' },
    { id: 'kira', name: 'Kira', role: 'common', kind: 'especie', cls: Kira, config: {}, zones: ['bosque', 'santuario'], model: 'kira', file: 'Kira.js' },
    { id: 'manuelitos', name: 'Manuelitos', role: 'common', kind: 'especie', cls: Manuelitos, config: {}, zones: ['desierto'], model: 'manuelitos', file: 'Manuelitos.js' },
    { id: 'planta1', name: 'Planta 1', role: 'common', kind: 'especie', cls: Planta1, config: {}, zones: ['bosque'], model: 'planta1', file: 'Planta1.js' },
    { id: 'planta2', name: 'Planta 2', role: 'common', kind: 'especie', cls: Planta2, config: {}, zones: ['bosque'], model: 'planta2', file: 'Planta2.js' },
    { id: 'producto666', name: 'Producto 666', role: 'common', kind: 'especie', cls: Producto666, config: {}, zones: ['desierto', 'santuario'], model: 'producto666', file: 'Producto666.js' },
    { id: 'tizon', name: 'Tizón', role: 'common', kind: 'especie', cls: Tizon, config: {}, zones: ['bosque'], model: 'tizon', file: 'Tizon.js' },
    { id: 'vortice', name: 'Vórtice', role: 'common', kind: 'especie', cls: Vortice, config: {}, zones: ['bosque'], model: 'vortice', file: 'Vortice.js' },
    { id: 'zenits', name: 'Zenits', role: 'common', kind: 'especie', cls: Zenits, config: {}, zones: ['pueblo'], model: 'zenits', file: 'Zenits.js' },
    // --- Comunes: variantes (mismo modelo, otra paleta y/o comportamiento) ---
    { id: 'bartolomeo_nevado', name: 'Bartolomeo Nevado', role: 'common', kind: 'variante', cls: Bartolomeo, config: BARTOLOMEO_NEVADO, zones: ['hielo'], model: 'bartolomeo', file: 'Bartolomeo.js' },
    { id: 'ignis_violeta', name: 'Ignis Violeta', role: 'common', kind: 'variante', cls: Ignis, config: IGNIS_VIOLETA, zones: ['bosque'], model: 'ignis', file: 'Ignis.js' },
    { id: 'ignis_dorado', name: 'Ignis Dorado', role: 'common', kind: 'variante', cls: Ignis, config: IGNIS_DORADO, zones: ['santuario'], model: 'ignis', file: 'Ignis.js' },
    { id: 'kira_escarcha', name: 'Kira Escarcha', role: 'common', kind: 'variante', cls: Kira, config: KIRA_ESCARCHA, zones: ['hielo'], model: 'kira', file: 'Kira.js' },
    { id: 'manuelitos_nieve', name: 'Manuelitos Nieve', role: 'common', kind: 'variante', cls: Manuelitos, config: MANUELITOS_NIEVE, zones: ['hielo'], model: 'manuelitos', file: 'Manuelitos.js' },
    { id: 'manuelitos_pilar', name: 'Manuelitos Pilar', role: 'common', kind: 'variante', cls: ManuelitosPilar, config: {}, zones: ['santuario', 'desierto'], model: 'manuelitos', file: 'Manuelitos.js' },
    { id: 'planta2_escarchada', name: 'Planta 2 Escarchada', role: 'common', kind: 'variante', cls: Planta2, config: PLANTA2_ESCARCHADA, zones: ['hielo'], model: 'planta2', file: 'Planta2.js' },
    { id: 'zenits_arenas', name: 'Zenits Arenas', role: 'common', kind: 'variante', cls: Zenits, config: ZENITS_ARENAS, zones: ['desierto'], model: 'zenits', file: 'Zenits.js' }
];

export const CREATURE_BY_ID = Object.fromEntries(CREATURE_REGISTRY.map(e => [e.id, e]));

// Qué criaturas encajan en cada mapa de Nexus (nombres de data/maps/maps.json).
export const ZONE_CREATURES = {};
for (const e of CREATURE_REGISTRY) for (const z of e.zones) (ZONE_CREATURES[z] ??= []).push(e.id);

// Crea la criatura, la enlaza al stage y la añade a stage.entities.
// (x, y) = esquina superior izquierda de su huella, en px del mundo.
export function spawnCreature(stage, id, x, y, overrides = {}) {
    const entry = CREATURE_BY_ID[id];
    if (!entry) throw new Error(`Criatura desconocida: "${id}"`);
    const creature = new entry.cls(x, y, { ...entry.config, ...overrides });
    creature.attach(stage);
    stage.entities.push(creature);
    return creature;
}

// Igual, pero indicando columna/fila de tile (centra la huella en la tile).
export function spawnAtTile(stage, id, col, row, overrides = {}) {
    const ts = stage.tileSize || 32;
    const entry = CREATURE_BY_ID[id];
    const size = { ...entry.cls.CONFIG, ...entry.config, ...overrides }.size ?? 32;
    return spawnCreature(stage, id, col * ts + ts / 2 - size / 2, row * ts + ts - size, overrides);
}

// Permite que los jefes invoquen aliados.
CreatureBase.spawner = spawnCreature;

export { CreatureBase };
