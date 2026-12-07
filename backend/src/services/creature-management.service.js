const { Player, PlayerCreature, Battle, CreatureSpecies, EventLog } = require('../models');
const HttpError = require('../utils/http-error');
const sequelize = require('../config/database');
const { creatureRefund, creatureEnergy, levelUpCost, healCost, nearSpring } = require('../utils/lore-rules');
const MAX_CREATURE_LEVEL = 50;
async function rename(userId, creatureId, nickname) {
  const player = await Player.findOne({ where: { userId } });
  const creature = await PlayerCreature.findOne({ where: { id: creatureId, playerId: player.id } });
  if (!creature) throw new HttpError(404, 'Criatura no encontrada.');
  if (nickname === undefined) throw new HttpError(400, 'Debes enviar nickname (texto o null).');
  const value = nickname === null ? null : String(nickname).trim();
  if (value !== null && (value.length < 1 || value.length > 80)) throw new HttpError(400, 'El apodo debe tener entre 1 y 80 caracteres.');
  creature.nickname = value; await creature.save();
  return { id: creature.id, nickname: creature.nickname };
}
// Elimina una criatura y sus combates (la clave foránea de Battle impide borrarla sin ellos).
async function removeCreature(creature, t) {
  await Battle.destroy({ where: { playerCreatureId: creature.id }, transaction: t });
  await creature.destroy({ transaction: t });
}

async function ownedCreature(userId, creatureId, t, withSpecies = false) {
  const player = await Player.findOne({ where: { userId }, transaction: t, lock: t.LOCK.UPDATE });
  if (!player) throw new HttpError(404, 'Personaje no encontrado.');
  const creature = await PlayerCreature.findOne({
    where: { id: creatureId, playerId: player.id }, transaction: t, lock: t.LOCK.UPDATE,
    ...(withSpecies ? { include: [{ model: CreatureSpecies, as: 'species' }] } : {})
  });
  if (!creature) throw new HttpError(404, 'Criatura no encontrada.');
  if (await Battle.findOne({ where: { playerId: player.id, status: 'active' }, transaction: t })) {
    throw new HttpError(409, 'No puedes gestionar criaturas durante un combate.');
  }
  return { player, creature };
}

// Sacrificio (lore): la criatura desaparece y su dueño recupera una fracción de su energía.
// Permite liberar un espacio del equipo para otra criatura. Una criatura sacrificada no se recupera.
// Una criatura que ya murió solo se descarta de la lista: su energía ya se devolvió al morir.
async function release(userId, creatureId) {
  return sequelize.transaction(async (t) => {
    const { player, creature } = await ownedCreature(userId, creatureId, t, true);
    const name = creature.nickname || creature.species.name;
    const energy = creature.isDead ? 0 : creatureRefund(creature);
    player.money += energy;
    await player.save({ transaction: t });
    await EventLog.create({ playerId: player.id, type: 'creature_released', message: creature.isDead ? `Descartaste los restos de ${name}.` : `Sacrificaste a ${name} y recuperaste ${energy} de energía.` }, { transaction: t });
    await removeCreature(creature, t);
    return { released: true, creatureId: Number(creatureId), energy, money: player.money };
  });
}

// Subir de nivel una criatura gastando energía (lore). Sube también su energía máxima.
async function levelUp(userId, creatureId) {
  return sequelize.transaction(async (t) => {
    const { player, creature } = await ownedCreature(userId, creatureId, t, true);
    if (creature.isDead) throw new HttpError(400, 'Una criatura muerta no puede subir de nivel.');
    if (creature.level >= MAX_CREATURE_LEVEL) throw new HttpError(400, 'La criatura ya está en el nivel máximo.');
    const cost = levelUpCost(creature);
    if (player.money < cost) throw new HttpError(400, `Necesitas ${cost} de energía (tienes ${player.money}).`);
    player.money -= cost;
    creature.level += 1;
    creature.maxHealth += 5; creature.attack += 2; creature.defense += 1;
    creature.health = Math.min(creature.maxHealth, creature.health + 5);
    await player.save({ transaction: t }); await creature.save({ transaction: t });
    const name = creature.nickname || creature.species.name;
    await EventLog.create({ playerId: player.id, type: 'level_up', message: `${name} subió al nivel ${creature.level} (−${cost} de energía).` }, { transaction: t });
    return { id: creature.id, level: creature.level, maxHealth: creature.maxHealth, health: creature.health, attack: creature.attack, defense: creature.defense, energy: creatureEnergy(creature), cost, money: player.money, nextCost: levelUpCost(creature) };
  });
}

// Curar a una criatura con energía. Junto al manantial es gratis. Las muertas no se curan.
async function heal(userId, creatureId) {
  return sequelize.transaction(async (t) => {
    const { player, creature } = await ownedCreature(userId, creatureId, t, true);
    if (creature.isDead) throw new HttpError(400, 'Una criatura muerta no se puede curar.');
    if (creature.health >= creature.maxHealth) throw new HttpError(400, 'La criatura ya tiene la salud al máximo.');
    const free = nearSpring(player);
    const cost = free ? 0 : healCost(creature);
    if (player.money < cost) throw new HttpError(400, `Curar a la criatura cuesta ${cost} de energía (tienes ${player.money}).`);
    player.money -= cost;
    creature.health = creature.maxHealth;
    await player.save({ transaction: t }); await creature.save({ transaction: t });
    const name = creature.nickname || creature.species.name;
    await EventLog.create({ playerId: player.id, type: 'healing', message: free ? `El manantial curó a ${name}.` : `Curaste a ${name} (−${cost} de energía).` }, { transaction: t });
    return { id: creature.id, health: creature.health, maxHealth: creature.maxHealth, cost, money: player.money };
  });
}
module.exports = { rename, release, levelUp, heal, removeCreature };
