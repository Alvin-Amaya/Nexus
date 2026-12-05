const { Player, GameMap, CreatureSpecies, Encounter, Item, Inventory, EventLog, MapEventRule, MapSpawnRule, Battle } = require('../models');
const { weightedChoice } = require('../utils/random');
const HttpError = require('../utils/http-error');
const { Op } = require('sequelize');

async function explore(userId) {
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
    const [inventory] = await Inventory.findOrCreate({ where: { playerId: player.id, itemId: item.id }, defaults: { quantity: 0 } });
    inventory.quantity += 1; await inventory.save();
    await EventLog.create({ playerId: player.id, type: 'item_found', message: `Encontraste ${item.name}.` });
    return { event: 'item', item: { code: item.code, name: item.name, quantityAdded: 1 } };
  }
  const spawnRules = await MapSpawnRule.findAll({ where: { mapId: player.currentMapId }, include: [{ model: CreatureSpecies, as: 'species' }] });
  const validRules = spawnRules.filter(r => r.species && r.weight > 0);
  const chosenRule = weightedChoice(validRules.map(r => ({ rule: r, weight: r.weight })));
  if (!chosenRule) throw new HttpError(503, 'La zona no tiene criaturas configuradas para aparecer.');
  const chosen = chosenRule.rule.species;
  const level = Math.max(1, Math.min(10, player.level + Math.floor(Math.random() * 3) - 1));
  const maxHealth = chosen.baseHealth + level * 3;
  const encounter = await Encounter.create({ playerId: player.id, mapId: player.currentMapId, speciesId: chosen.id, level, health: maxHealth, maxHealth, expiresAt: new Date(Date.now() + 15 * 60 * 1000) });
  await EventLog.create({ playerId: player.id, type: 'encounter', message: `Encontraste a ${chosen.name}${chosenRule.rule.rare ? ' (criatura especial)' : ''}.`, data: { encounterId: encounter.id, rare: chosenRule.rule.rare } });
  return { event: 'creature', encounter: { id: encounter.id, name: chosen.name, type: chosen.type, level, health: maxHealth, maxHealth, rare: chosenRule.rule.rare, expiresAt: encounter.expiresAt } };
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
  encounter.status = 'escaped'; await encounter.save();
  await closeBattleForEncounter(encounter.id, 'escaped');
  return { message: 'Escapaste del encuentro.' };
}
module.exports = { explore, getEncounter, escapeEncounter, closeBattleForEncounter };
