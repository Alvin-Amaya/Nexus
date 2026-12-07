
const {
  Player,
  Encounter,
  CreatureSpecies,
  Inventory,
  Item,
  PlayerCreature,
  EventLog,
  Battle
} = require('../models');

const HttpError = require('../utils/http-error');
const { effectMultiplier } = require('../utils/inventory-rules');
const sequelize = require('../config/database');
const rules = require('../utils/lore-rules');

// Bonificación del objeto en la fórmula existente. super_orb conserva exactamente su
// +0,20 original; las cápsulas de Nexus_Inventory traducen su multiplicador con la
// misma equivalencia (×1,5 -> +0,20): bonus = (multiplicador - 1) × 0,4.
function itemBonus(item, profile, multiplier) {
    if (!profile) return item.code === 'super_orb' ? 0.2 : 0;
    return (multiplier - 1) * 0.4;
}

// Intento de captura contra un enemigo concreto. Lo usan la acción Objeto del combate y
// el endpoint independiente. Todo ocurre dentro de la transacción `t` recibida.
//   enemy: { species, level, hp, maxHp }   (hp = salud actual en el combate)
async function attempt({ player, item, enemy, fought, t }) {
  const species = enemy.species;
  if (species.capturable === false || rules.isBossRole(species.role)) {
    throw new HttpError(400, `${species.name} no se puede capturar.`);
  }
  if (enemy.hp <= 0) throw new HttpError(400, 'Ese enemigo ya fue derrotado.');
  // Solo se captura a un enemigo debilitado.
  if (enemy.hp > enemy.maxHp * rules.WEAK_RATIO) {
    throw new HttpError(400, `${species.name} todavía está fuerte: debilítalo hasta el ${Math.round(rules.WEAK_RATIO * 100)} % de vida o menos.`);
  }
  if (item.type !== 'capture') throw new HttpError(400, 'Objeto de captura no válido.');

  const inventory = await Inventory.findOne({ where: { playerId: player.id, itemId: item.id }, transaction: t, lock: t.LOCK.UPDATE });
  if (!inventory || inventory.quantity < 1) throw new HttpError(400, 'No tienes ese objeto.');

  const party = await PlayerCreature.count({ where: { playerId: player.id, inSquad: true, isDead: false }, transaction: t });
  const profile = item.captureProfile || null;

  // Multiplicador de la cápsula: afinidad por tipo, sigilo y Cebo Dulce activo.
  let multiplier = profile ? (profile.multiplier || 1) : 1;
  const speciesTypes = (species.types || [species.type]).map(x => String(x).toLowerCase());
  if (profile && profile.affinity && profile.affinity.types.some(x => speciesTypes.includes(x))) multiplier *= profile.affinity.multiplier;
  if (profile && profile.unaware && !fought) multiplier *= profile.unaware;
  multiplier *= effectMultiplier(player, 'captureBonus');

  const rateFactor = species.captureRate != null ? Math.min(1.4, Math.max(0.25, species.captureRate / 0.4)) : 1;
  const chance = profile && profile.guaranteed ? 1 : Math.min(0.9, Math.max(0.08,
    ((1 - enemy.hp / enemy.maxHp) * 0.65 + itemBonus(item, profile, multiplier) + (enemy.level <= player.level ? 0.1 : 0)) * rateFactor));

  inventory.quantity -= 1;
  await inventory.save({ transaction: t });
  const success = Math.random() < chance;
  const result = { captured: success, remaining: inventory.quantity, chance: Math.round(chance * 100) };

  if (!success) {
    await EventLog.create({ playerId: player.id, type: 'capture_failed', message: `Falló el intento de captura de ${species.name}.` }, { transaction: t });
    result.message = `${species.name} escapó de la cápsula.`;
    return result;
  }
  const creature = await PlayerCreature.create({
    playerId: player.id, speciesId: species.id, level: enemy.level,
    health: profile && profile.healOnCapture ? enemy.maxHp : enemy.hp, maxHealth: enemy.maxHp,
    attack: species.baseAttack + enemy.level * 2, defense: species.baseDefense + enemy.level,
    inSquad: party < rules.MAX_SQUAD
  }, { transaction: t });
  player.money += 5 + enemy.level;
  await player.save({ transaction: t });
  await EventLog.create({ playerId: player.id, type: 'capture', message: `Capturaste a ${species.name}.`, data: { creatureId: creature.id } }, { transaction: t });
  result.creature = { id: creature.id, name: species.name, code: species.code, level: creature.level, health: creature.health, maxHealth: creature.maxHealth, inSquad: creature.inSquad };
  result.message = party < rules.MAX_SQUAD ? 'La criatura se unió a tu equipo.' : 'La criatura quedó en tu colección; tu equipo está completo.';
  return result;
}

// Endpoint independiente (POST /encounters/:id/capture): solo fuera de un combate activo.
// Con combate abierto, la captura se hace con la acción Objeto del combate.
async function capture(userId, encounterId, code = 'capture_orb') {
  return sequelize.transaction(async (t) => {
    const player = await Player.findOne({ where: { userId }, transaction: t, lock: t.LOCK.UPDATE });
    if (!player) throw new HttpError(404, 'Personaje no encontrado.');
    const encounter = await Encounter.findOne({
      where: { id: encounterId, playerId: player.id },
      include: [{ model: CreatureSpecies, as: 'species' }], transaction: t, lock: t.LOCK.UPDATE
    });
    if (!encounter) throw new HttpError(404, 'Encuentro no encontrado.');
    if (encounter.status !== 'active' || encounter.expiresAt < new Date()) {
      if (encounter.status === 'active') { encounter.status = 'expired'; await encounter.save({ transaction: t }); }
      throw new HttpError(409, 'El encuentro ya no está activo.');
    }
    const live = await Battle.findOne({ where: { encounterId: encounter.id, status: 'active' }, transaction: t });
    if (live) throw new HttpError(409, 'Hay un combate abierto: usa la acción Objeto del combate para capturar.');
    const item = await Item.findOne({ where: { code, type: 'capture' }, transaction: t });
    if (!item) throw new HttpError(400, 'Objeto de captura no válido.');
    const fought = await Battle.count({ where: { encounterId: encounter.id }, transaction: t });
    const result = await attempt({
      player, item, fought,
      enemy: { species: encounter.species, level: encounter.level, hp: encounter.health, maxHp: encounter.maxHealth }, t
    });
    if (result.captured) { encounter.status = 'captured'; await encounter.save({ transaction: t }); }
    return result;
  });
}

module.exports = {
  capture,
  attempt
};
