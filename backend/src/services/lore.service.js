// Historia de Nexus: jefes, llaves, puerta del santuario, jefe final, muerte del jugador y progreso.
const {
    Player, GameMap, Portal, PlayerMap, PlayerCreature, CreatureSpecies, Item, Encounter, EventLog,
    PlayerBossProgress
} = require('../models');
const { col } = require('sequelize');
const HttpError = require('../utils/http-error');
const rules = require('../utils/lore-rules');
const { addItem } = require('../utils/inventory-rules');

// Progreso persistido en MySQL (PlayerBossProgress) y mundos abiertos (PlayerMap).
async function story(player, t) {
    const opts = t ? { transaction: t } : {};
    const done = await PlayerBossProgress.findAll({ where: { playerId: player.id }, ...opts });
    const defeated = new Set(done.map(d => d.bossCode));
    const open = new Set((await PlayerMap.findAll({ where: { playerId: player.id }, ...opts })).map(x => x.mapId));
    const species = Object.fromEntries((await CreatureSpecies.findAll({ where: { code: [...Object.keys(rules.BOSSES), rules.FINAL_BOSS] }, ...opts })).map(s => [s.code, s]));
    const items = Object.fromEntries((await Item.findAll({ where: { code: Object.values(rules.BOSSES).map(b => b.item) }, ...opts })).map(i => [i.code, i]));
    const portals = await Portal.findAll({ where: { sourceMapId: rules.HOME_MAP }, ...opts });
    const maps = Object.fromEntries((await GameMap.findAll({ where: { id: rules.HUB_PORTALS.map(p => p.world) }, ...opts })).map(m => [m.id, m]));

    const keys = Object.entries(rules.BOSSES).map(([boss, def]) => ({
        boss, bossName: species[boss] ? species[boss].name : boss, map: def.map,
        itemCode: def.item, name: items[def.item] ? items[def.item].name : def.item,
        icon: items[def.item] ? items[def.item].icon : null,
        obtained: defeated.has(boss), defeated: defeated.has(boss)
    }));
    const worlds = rules.HUB_PORTALS.map(h => {
        const portal = portals.find(p => p.id === h.id);
        const cost = portal ? portal.energyCost : h.cost;
        const boss = Object.entries(rules.BOSSES).find(([, d]) => d.map === h.world);
        return {
            id: h.world, name: maps[h.world] ? maps[h.world].name : h.world, portalId: h.id,
            unlocked: cost === 0 || open.has(h.world), energyCost: cost,
            boss: boss ? { code: boss[0], name: species[boss[0]] ? species[boss[0]].name : boss[0], defeated: defeated.has(boss[0]) } : null
        };
    });
    const collected = keys.filter(k => k.obtained).length;
    const finalDefeated = defeated.has(rules.FINAL_BOSS);
    const total = keys.length;
    const doorOpen = collected === total;
    return {
        keys, collected, total, remaining: total - collected,
        bossesDefeated: collected, bossesTotal: total,
        doorOpen, springRestored: finalDefeated,
        finalBoss: {
            code: rules.FINAL_BOSS, name: species[rules.FINAL_BOSS] ? species[rules.FINAL_BOSS].name : 'Luminan',
            defeated: finalDefeated, available: doorOpen && !finalDefeated
        },
        worlds,
        progressPct: Math.round(((collected + (finalDefeated ? 1 : 0)) / (total + 1)) * 100)
    };
}

// Registra la derrota de un jefe (una sola vez por jugador) y entrega su llave.
// La restricción única de PlayerBossProgress impide duplicar la recompensa.
async function recordBossDefeat(player, species, t) {
    const def = rules.BOSSES[species.code];
    if (!def && species.code !== rules.FINAL_BOSS) return { first: false, key: null };
    const [row, created] = await PlayerBossProgress.findOrCreate({
        where: { playerId: player.id, bossCode: species.code },
        defaults: { keyCode: def ? def.item : null }, transaction: t
    });
    if (!created) return { first: false, key: null };
    let key = null;
    if (def) {
        const item = await Item.findOne({ where: { code: def.item }, transaction: t });
        if (item) {
            await addItem(player.id, item, 1, { transaction: t });
            key = { code: item.code, name: item.name, icon: item.icon };
        }
        await EventLog.create({ playerId: player.id, type: 'boss_defeated', message: `Derrotaste a ${species.name} y obtuviste ${key ? key.name : 'su llave'}.`, data: { boss: species.code } }, { transaction: t });
    } else {
        await EventLog.create({ playerId: player.id, type: 'spring_restored', message: 'Derrotaste al parásito cósmico: el manantial fue restaurado.' }, { transaction: t });
    }
    return { first: true, key, row };
}

// Puerta del santuario: crea el encuentro con el jefe final si el jugador cumple las condiciones.
async function finalBossEncounter(player, t) {
    if (player.currentMapId !== rules.HOME_MAP) throw new HttpError(400, 'La puerta del jefe final está en el santuario.');
    const s = await story(player, t);
    if (s.springRestored) throw new HttpError(409, 'El manantial ya fue restaurado.');
    if (!s.doorOpen) throw new HttpError(403, `La puerta sigue sellada: tienes ${s.collected} de ${s.total} llaves.`);
    const species = await CreatureSpecies.findOne({ where: { code: rules.FINAL_BOSS }, transaction: t });
    if (!species) throw new HttpError(503, 'No existe el jefe final. Ejecuta npm run db:seed.');
    const level = Math.max(5, Math.min(12, player.level + 3));
    const maxHealth = species.baseHealth + level * 3;
    const encounter = await Encounter.create({
        playerId: player.id, mapId: player.currentMapId, speciesId: species.id, level,
        health: maxHealth, maxHealth, group: [{ speciesId: species.id, level }],
        expiresAt: new Date(Date.now() + 15 * 60 * 1000)
    }, { transaction: t });
    await EventLog.create({
        playerId: player.id, type: 'encounter',
        message: `Abriste la puerta del santuario. ${species.name}, la criatura cósmica que consume el manantial, te espera.`,
        data: { encounterId: encounter.id, final: true }
    }, { transaction: t });
    return { encounter, species };
}

// Si el equipo cae, el jugador muere y el manantial lo devuelve al santuario con otra criatura inicial.
async function playerDeath(player, t) {
    const home = await GameMap.findByPk(rules.HOME_MAP, { transaction: t });
    const start = home.playerStart || { tileX: 2, tileY: 5 };
    player.currentMapId = home.id;
    player.tileX = start.tileX;
    player.tileY = start.tileY;
    player.health = player.maxHealth;
    await player.save({ transaction: t });
    await PlayerMap.findOrCreate({ where: { playerId: player.id, mapId: home.id }, transaction: t });
    await Encounter.update({ status: 'escaped' }, { where: { playerId: player.id, status: 'active' }, transaction: t });
    // El manantial sana a las criaturas vivas que quedan (Caja PC). Las muertas no se recuperan.
    await PlayerCreature.update({ health: col('max_health') }, { where: { playerId: player.id, isDead: false }, transaction: t });
    const name = rules.STARTERS[Math.floor(Math.random() * rules.STARTERS.length)];
    const starter = await CreatureSpecies.findOne({ where: { name }, transaction: t });
    let starterName = null;
    if (starter) {
        const inSquad = (await PlayerCreature.count({ where: { playerId: player.id, inSquad: true, isDead: false }, transaction: t })) < rules.MAX_SQUAD;
        await PlayerCreature.create({
            playerId: player.id, speciesId: starter.id, nickname: null, level: 1,
            health: starter.baseHealth, maxHealth: starter.baseHealth,
            attack: starter.baseAttack, defense: starter.baseDefense, inSquad
        }, { transaction: t });
        starterName = starter.name;
    }
    const message = `Tu equipo fue derrotado. El manantial te devuelve a ${home.name}${starterName ? ` y te entrega otra criatura inicial: ${starterName}` : ''}.`;
    await EventLog.create({ playerId: player.id, type: 'player_death', message }, { transaction: t });
    return { died: true, map: home.id, mapName: home.name, starter: starterName, message };
}

const progressOf = p => (p.progress && typeof p.progress === 'object' ? p.progress : {});

module.exports = { story, recordBossDefeat, finalBossEncounter, playerDeath, progressOf };
