// Reglas del lore de Nexus (Nexus_Lore.txt) y del hub del Santuario en un solo lugar.
// "Todo es energía": la energía del jugador es la columna Player.money (se muestra como ENERGÍA).

const HOME_MAP = 'santuario';

// Manantial: elemento central del Santuario. Ocupa casillas sólidas; sana a quien esté a `reach` casillas.
const SPRING = { map: HOME_MAP, tileX: 19, tileY: 16, width: 2, height: 2, reach: 3 };

// Todos los portales a otros mundos están en el Santuario; cada mundo solo tiene uno de regreso.
// cost = energía para abrirlo la primera vez (el primero está abierto desde el inicio).
const HUB_PORTALS = [
    { id: 'santuario_bosque', world: 'bosque', label: 'Bosque encantado', tile: [0, 18], arrive: [1, 13], cost: 0 },
    { id: 'santuario_pueblo', world: 'pueblo', label: 'Pueblo medieval', tile: [20, 29], arrive: [20, 28], cost: 100 },
    { id: 'santuario_desierto', world: 'desierto', label: 'Desierto de las ruinas', tile: [39, 17], arrive: [1, 20], cost: 250 },
    { id: 'santuario_hielo', world: 'hielo', label: 'Reino de hielo', tile: [20, 0], arrive: [20, 28], cost: 500 }
];
const RETURN_PORTALS = [
    { id: 'bosque_santuario', world: 'bosque', tile: [0, 13], arrive: [1, 18] },
    { id: 'pueblo_santuario', world: 'pueblo', tile: [20, 29], arrive: [20, 28] },
    { id: 'desierto_santuario', world: 'desierto', tile: [0, 20], arrive: [38, 17] },
    { id: 'hielo_santuario', world: 'hielo', tile: [20, 29], arrive: [20, 1] }
];

// Un jefe por mundo, estático en una zona del mapa. Su llave es un objeto de misión del catálogo.
// radius = casillas (distancia de Chebyshev) a las que se activa el encuentro; el servidor lo valida.
const BOSSES = {
    bolso: { map: 'bosque', item: 'core_bolso', tileX: 37, tileY: 27, radius: 3 },
    aurelio: { map: 'pueblo', item: 'sanctuary_key', tileX: 36, tileY: 9, radius: 3 },
    fenrir: { map: 'desierto', item: 'core_fenrir', tileX: 37, tileY: 2, radius: 3 },
    ambar: { map: 'hielo', item: 'core_ambar', tileX: 5, tileY: 5, radius: 3 }
};
// Compatibilidad con el código anterior.
const BOSS_KEYS = BOSSES;

// Jefe final: tras la puerta del Santuario, con todas las llaves.
const FINAL_BOSS = 'luminan';

// Probabilidad de encuentro aleatorio por casilla recorrida (decide el servidor).
const STEP_ENCOUNTER_RATE = { santuario: 0, bosque: 0.06, pueblo: 0.03, desierto: 0.06, hielo: 0.07 };
const MAX_ENEMIES = 3;

const STARTERS = ['Lumino', 'Bramblet', 'Cindercub', 'Aquaff'];
// Avatares jugables de game_engine/characters.js (los demás son personajes no jugables).
const AVATARS = ['hero0', 'hero1', 'hero2', 'hero3'];

const MAGIC_COST = 10;
const MAX_SQUAD = 6;
const DEATH_REFUND = 0.5; // fracción de la energía de una criatura que se recupera al morir o sacrificarla
const WEAK_RATIO = 0.5;   // un enemigo está debilitado con el 50 % de vida o menos

const creatureEnergy = c => 10 + c.level * 10;
const creatureRefund = c => Math.floor(creatureEnergy(c) * DEATH_REFUND);
const levelUpCost = c => c.level * 40;
const healCost = c => Math.max(5, Math.ceil((c.maxHealth - c.health) / 2));
const maxMana = level => 20 + level * 2;
const enemyEnergy = (level, role) => (20 + level * 5) * (role === 'boss' || role === 'guardian' ? 5 : 1);
const isBossRole = role => role === 'boss' || role === 'guardian';

// ¿Está el jugador junto al manantial (a `reach` casillas de su borde)?
function nearSpring(p) {
    if (p.currentMapId !== SPRING.map) return false;
    const dx = Math.max(SPRING.tileX - p.tileX, 0, p.tileX - (SPRING.tileX + SPRING.width - 1));
    const dy = Math.max(SPRING.tileY - p.tileY, 0, p.tileY - (SPRING.tileY + SPRING.height - 1));
    return Math.max(dx, dy) <= SPRING.reach;
}

module.exports = {
    nearSpring,
    HOME_MAP, SPRING, HUB_PORTALS, RETURN_PORTALS, BOSSES, BOSS_KEYS, FINAL_BOSS, STEP_ENCOUNTER_RATE, MAX_ENEMIES,
    STARTERS, AVATARS, MAGIC_COST, MAX_SQUAD, WEAK_RATIO,
    creatureEnergy, creatureRefund, levelUpCost, healCost, maxMana, enemyEnergy, isBossRole
};
