const { Player, GameMap, CreatureSpecies, Encounter, Item, Inventory, EventLog, MapEventRule, MapSpawnRule, Battle, PlayerCreature, PlayerBossProgress } = require('../models');
const sequelize = require('../config/database');
const { weightedChoice } = require('../utils/random');
const HttpError = require('../utils/http-error');
const { Op } = require('sequelize');
const { addItem } = require('../utils/inventory-rules');
const lore = require('./lore.service');
const loreRules = require('../utils/lore-rules');

// Comprobaciones previas comunes a explorar y a enfrentarse a una criatura del mapa.
async function prepareForEncounter(userId) {
  const player = await Player.findOne({ where: { userId } });
  if (!player) throw new HttpError(404, 'Personaje no encontrado.');
  const expiredEncounters = await Encounter.findAll({ where: { playerId: player.id, status: 'active', expiresAt: { [Op.lt]: new Date() } }, attributes: ['id'] });
  if (expiredEncounters.length) {
    const expiredIds = expiredEncounters.map(e => e.id);
    await Encounter.update({ status: 'expired' }, { where: { id: { [Op.in]: expiredIds } } });
    await Battle.update({ status: 'escaped', turn: 'finished' }, { where: { encounterId: { [Op.in]: expiredIds }, status: 'active' } });
  }
  const activeEncounter = await Encounter.findOne({ where: { playerId: player.id, status: 'active' } });
  if (activeEncounter) throw new HttpError(409, 'Ya tienes un encuentro activo.');
  const activeBattle = await Battle.findOne({ where: { playerId: player.id, status: 'active' } });
  if (activeBattle) throw new HttpError(409, 'Debes finalizar tu combate activo antes de explorar.');
  return player;
}

function presentEncounter(encounter, species, rare, group = []) {
  return {
    id: encounter.id, name: species.name, code: species.code || null, type: species.type, role: species.role || 'common',
    level: encounter.level, health: encounter.health, maxHealth: encounter.maxHealth, rare, expiresAt: encounter.expiresAt,
    enemies: group.map(g => ({ name: g.name, code: g.code, level: g.level, role: g.role }))
  };
}

const levelFor = player => Math.max(1, Math.min(10, player.level + Math.floor(Math.random() * 3) - 1));

// El servidor elige qué criaturas aparecen (1 a MAX_ENEMIES) según las reglas de la zona.
async function createRandomEncounter(player, t) {
  const spawnRules = await MapSpawnRule.findAll({ where: { mapId: player.currentMapId }, include: [{ model: CreatureSpecies, as: 'species' }], transaction: t });
  const valid = spawnRules.filter(r => r.species && r.weight > 0);
  const first = weightedChoice(valid.map(r => ({ rule: r, weight: r.weight })));
  if (!first) throw new HttpError(503, 'La zona no tiene criaturas configuradas para aparecer.');
  const size = weightedChoice([{ n: 1, weight: 55 }, { n: 2, weight: 30 }, { n: 3, weight: 15 }]).n;
  const picks = [first.rule];
  while (picks.length < Math.min(size, loreRules.MAX_ENEMIES)) {
    picks.push(weightedChoice(valid.map(r => ({ rule: r, weight: r.weight }))).rule);
  }
  const members = picks.map(r => ({ rule: r, species: r.species, level: levelFor(player) }));
  const lead = members[0];
  const maxHealth = lead.species.baseHealth + lead.level * 3;
  const encounter = await Encounter.create({
    playerId: player.id, mapId: player.currentMapId, speciesId: lead.species.id, level: lead.level,
    health: maxHealth, maxHealth, group: members.map(m => ({ speciesId: m.species.id, level: m.level })),
    expiresAt: new Date(Date.now() + 15 * 60 * 1000)
  }, { transaction: t });
  await EventLog.create({
    playerId: player.id, type: 'encounter',
    message: `Aparecen ${members.map(m => `${m.species.name} NV ${m.level}`).join(', ')}.`,
    data: { encounterId: encounter.id, rare: lead.rule.rare }
  }, { transaction: t });
  return presentEncounter(encounter, lead.species, lead.rule.rare,
    members.map(m => ({ name: m.species.name, code: m.species.code || null, level: m.level, role: m.species.role || 'common' })));
}

async function explore(userId) {
  const player = await prepareForEncounter(userId);

  const rules = await MapEventRule.findByPk(player.currentMapId);
  if (!rules) throw new HttpError(503, 'La zona no tiene reglas de exploración configuradas.');
  const result = weightedChoice([
    { kind: 'nothing', weight: rules.nothingWeight },
    { kind: 'item', weight: rules.itemWeight },
    { kind: 'creature', weight: rules.creatureWeight }
  ]);
  if (!result) throw new HttpError(503, 'Las probabilidades de exploración no son válidas.');

  if (result.kind === 'nothing') {
    await EventLog.create({ playerId: player.id, type: 'exploration', message: 'Exploraste la zona, pero no encontraste nada.' });
    return { event: 'nothing', message: 'No encontraste nada. Sigue explorando.' };
  }
  if (result.kind === 'item') {
    const item = await Item.findOne({ where: { code: 'potion' } });
    if (!item) throw new HttpError(503, 'No existe el objeto configurado para exploración.');
    // Respeta el límite de pila del inventario (Nexus_Inventory).
    const { added } = await addItem(player.id, item, 1);
    await EventLog.create({ playerId: player.id, type: 'item_found', message: added ? `Encontraste ${item.name}.` : `Encontraste ${item.name}, pero no te cabe en el inventario.` });
    return { event: 'item', item: { code: item.code, name: item.name, icon: item.icon || null, quantityAdded: added } };
  }
  const encounter = await sequelize.transaction(t => createRandomEncounter(player, t));
  return { event: 'creature', encounter };
}

// Encuentro aleatorio al caminar: el servidor decide si ocurre (probabilidad por mapa en lore-rules).
async function tryStepEncounter(player) {
  const rate = loreRules.STEP_ENCOUNTER_RATE[player.currentMapId] || 0;
  if (!rate || Math.random() >= rate) return null;
  if (await Encounter.findOne({ where: { playerId: player.id, status: 'active', expiresAt: { [Op.gt]: new Date() } } })) return null;
  if (await Battle.findOne({ where: { playerId: player.id, status: 'active' } })) return null;
  const hasSquad = await PlayerCreature.count({ where: { playerId: player.id, inSquad: true, isDead: false, health: { [Op.gt]: 0 } } });
  if (!hasSquad) return null;
  return sequelize.transaction(t => createRandomEncounter(player, t));
}

// Jefe de mundo: está quieto en una zona del mapa. El cliente avisa de que el jugador se acerca,
// pero el servidor valida mapa, distancia, jefe ya derrotado y que no haya otro encuentro.
async function encounterCreature(userId, speciesCode) {
  const player = await prepareForEncounter(userId);
  const code = String(speciesCode || '');
  const def = loreRules.BOSSES[code];
  if (code === loreRules.FINAL_BOSS) throw new HttpError(400, 'El jefe final solo se enfrenta desde la puerta del santuario con todas las llaves.');
  if (!def) throw new HttpError(400, 'Los encuentros normales los decide el servidor al explorar. Solo los jefes de zona se activan por proximidad.');
  if (def.map !== player.currentMapId) throw new HttpError(400, 'Ese jefe no habita en esta zona.');
  const dist = Math.max(Math.abs(player.tileX - def.tileX), Math.abs(player.tileY - def.tileY));
  if (dist > def.radius) throw new HttpError(403, 'Todavía estás demasiado lejos del jefe.');
  if (await PlayerBossProgress.findOne({ where: { playerId: player.id, bossCode: code } })) {
    throw new HttpError(409, 'Ya derrotaste a este jefe: su llave es tuya.');
  }
  const species = await CreatureSpecies.findOne({ where: { code } });
  if (!species) throw new HttpError(404, 'Criatura no encontrada.');
  const level = Math.min(10, player.level + 2);
  const maxHealth = species.baseHealth + level * 3;
  const encounter = await sequelize.transaction(async (t) => {
    const e = await Encounter.create({ playerId: player.id, mapId: player.currentMapId, speciesId: species.id, level, health: maxHealth, maxHealth, group: [{ speciesId: species.id, level }], expiresAt: new Date(Date.now() + 15 * 60 * 1000) }, { transaction: t });
    await EventLog.create({ playerId: player.id, type: 'encounter', message: `${species.name} sale a tu encuentro (jefe de zona).`, data: { encounterId: e.id, source: 'boss' } }, { transaction: t });
    return e;
  });
  return { event: 'creature', encounter: presentEncounter(encounter, species, false, [{ name: species.name, code: species.code, level, role: species.role }]) };
}

// Puerta del santuario: con todas las llaves se enfrenta al jefe final.
async function finalBoss(userId) {
  const player = await prepareForEncounter(userId);
  return sequelize.transaction(async (t) => {
    const locked = await Player.findByPk(player.id, { transaction: t, lock: t.LOCK.UPDATE });
    const { encounter, species } = await lore.finalBossEncounter(locked, t);
    return { event: 'creature', encounter: presentEncounter(encounter, species, false, [{ name: species.name, code: species.code, level: encounter.level, role: species.role }]) };
  });
}

async function getEncounter(userId, id) {
  const player = await Player.findOne({ where: { userId } });
  if (!player) throw new HttpError(404, 'Personaje no encontrado.');
  const encounter = await Encounter.findOne({ where: { id, playerId: player.id }, include: [{ model: CreatureSpecies, as: 'species' }] });
  if (!encounter) throw new HttpError(404, 'Encuentro no encontrado.');
  if (encounter.status === 'active' && encounter.expiresAt <= new Date()) {
    encounter.status = 'expired'; await encounter.save();
    await Battle.update({ status: 'escaped', turn: 'finished' }, { where: { encounterId: encounter.id, status: 'active' } });
  }
  return encounter;
}

async function closeBattleForEncounter(encounterId, status = 'escaped') {
  await Battle.update({ status, turn: 'finished' }, { where: { encounterId, status: 'active' } });
}

async function escapeEncounter(userId, id) {
  const encounter = await getEncounter(userId, id);
  if (encounter.status !== 'active') throw new HttpError(409, 'El encuentro ya terminó.');
  if (await Battle.findOne({ where: { encounterId: encounter.id, status: 'active' } })) throw new HttpError(409, 'Hay un combate abierto: usa la acción Huir del combate.');
  encounter.status = 'escaped'; await encounter.save();
  await closeBattleForEncounter(encounter.id, 'escaped');
  return { message: 'Escapaste del encuentro.' };
}
module.exports = { explore, finalBoss, tryStepEncounter, encounterCreature, getEncounter, escapeEncounter, closeBattleForEncounter };
