// Adaptación al lore de Nexus (Nexus_Lore.txt) y al hub del Santuario.
// Se ejecuta al final del seed y es idempotente: también corrige las bases creadas con
// versiones anteriores de la integración (mundo blanco map01, portales entre mundos, etc.).
const { Op } = require('sequelize');
const {
    sequelize, GameMap, Portal, PlayerMap, Player, Encounter, Battle, MapEventRule, MapSpawnRule,
    CreatureSpecies, PlayerBossProgress, Inventory, Item
} = require('../src/models');
const rules = require('../src/utils/lore-rules');

const LEGACY_REMOVED = ['map01']; // mundo blanco de prueba: se elimina por completo
const WORLDS = ['bosque', 'pueblo', 'desierto', 'hielo'];

async function retireMaps() {
    const home = await GameMap.findByPk(rules.HOME_MAP);
    const start = home.playerStart;
    // Mapas heredados: map01 se borra; map02..map09 quedan en la base, inactivos y sin conexión con el Nexus.
    const legacy = (await GameMap.findAll({ where: { format: 'matrix' } })).map(m => m.id);
    for (const id of legacy) {
        await Player.update({ currentMapId: home.id, tileX: start.tileX, tileY: start.tileY }, { where: { currentMapId: id } });
        const encounters = (await Encounter.findAll({ where: { mapId: id, status: 'active' }, attributes: ['id'] })).map(e => e.id);
        if (encounters.length) {
            await Encounter.update({ status: 'escaped' }, { where: { id: { [Op.in]: encounters } } });
            await Battle.update({ status: 'escaped', turn: 'finished' }, { where: { encounterId: { [Op.in]: encounters }, status: 'active' } });
        }
    }
    await GameMap.update({ active: false }, { where: { format: 'matrix' } });

    for (const id of LEGACY_REMOVED) {
        const encIds = (await Encounter.findAll({ where: { mapId: id }, attributes: ['id'] })).map(e => e.id);
        if (encIds.length) await Battle.destroy({ where: { encounterId: { [Op.in]: encIds } } });
        await Encounter.destroy({ where: { mapId: id } });
        await PlayerMap.destroy({ where: { mapId: id } });
        await MapEventRule.destroy({ where: { mapId: id } });
        await MapSpawnRule.destroy({ where: { mapId: id } });
        await Portal.destroy({ where: { [Op.or]: [{ sourceMapId: id }, { destinationMapId: id }] } });
        await GameMap.destroy({ where: { id } });
    }
}

async function wireHub() {
    // Sin conexiones directas entre mundos: solo existen los portales del hub y los de regreso.
    const keep = [...rules.HUB_PORTALS, ...rules.RETURN_PORTALS].map(p => p.id);
    await Portal.destroy({ where: { sourceMapId: { [Op.in]: [rules.HOME_MAP, ...WORLDS] }, id: { [Op.notIn]: keep } } });
    await Portal.destroy({ where: { destinationMapId: { [Op.in]: [rules.HOME_MAP, ...WORLDS] }, sourceMapId: { [Op.in]: [rules.HOME_MAP, ...WORLDS] }, id: { [Op.notIn]: keep } } });
    await GameMap.update({
        description: 'Centro del multiverso. El manantial de vida y energía está en su corazón y todos los portales parten de aquí.',
        minLevel: 1, hasServices: true
    }, { where: { id: rules.HOME_MAP } });
    await GameMap.update({ minLevel: 1 }, { where: { id: { [Op.in]: WORLDS } } });
    // El Santuario es una zona segura: sin criaturas en la exploración.
    await MapEventRule.update({ nothingWeight: 70, itemWeight: 30, creatureWeight: 0 }, { where: { mapId: rules.HOME_MAP } });
    // El primer portal está abierto desde el inicio para todos los jugadores.
    const first = rules.HUB_PORTALS[0].world;
    for (const p of await Player.findAll({ attributes: ['id'] })) {
        await PlayerMap.findOrCreate({ where: { playerId: p.id, mapId: rules.HOME_MAP } });
        await PlayerMap.findOrCreate({ where: { playerId: p.id, mapId: first } });
    }
}

async function bosses() {
    // Lore: los jefes no pueden ser capturados y cada uno entrega una llave.
    await CreatureSpecies.update({ capturable: false }, { where: { role: ['boss', 'guardian'] } });
    const aurelio = await CreatureSpecies.findOne({ where: { code: 'aurelio' } });
    if (aurelio && !Array.isArray(aurelio.lootTable)) {
        await aurelio.update({ lootTable: [{ id: 'sanctuary_key', chance: 1, min: 1, max: 1 }] });
    }
    // Migración de la ronda anterior: progress.bosses y llaves del inventario -> PlayerBossProgress.
    const bosses = Object.entries(rules.BOSSES);
    for (const player of await Player.findAll()) {
        const progress = player.progress || {};
        for (const [code, def] of bosses) {
            let defeated = !!(progress.bosses && progress.bosses[code]);
            if (!defeated) {
                const item = await Item.findOne({ where: { code: def.item } });
                const inv = item && (await Inventory.findOne({ where: { playerId: player.id, itemId: item.id } }));
                defeated = !!(inv && inv.quantity > 0);
            }
            if (defeated) await PlayerBossProgress.findOrCreate({ where: { playerId: player.id, bossCode: code }, defaults: { keyCode: def.item } });
        }
        if (progress.springRestored) await PlayerBossProgress.findOrCreate({ where: { playerId: player.id, bossCode: rules.FINAL_BOSS }, defaults: { keyCode: null } });
    }
}

async function players() {
    await Player.update({ skin: 'hero0' }, { where: { skin: { [Op.notIn]: rules.AVATARS } } });
}

async function applyLore() {
    await retireMaps();
    await wireHub();
    await bosses();
    await players();
}

module.exports = { applyLore };
