const { Player, PlayerCreature, Battle, CreatureSpecies, EventLog } = require('../models');
const HttpError = require('../utils/http-error');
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
async function release(userId, creatureId) {
  const player = await Player.findOne({ where: { userId } });
  const creature = await PlayerCreature.findOne({ where: { id: creatureId, playerId: player.id } });
  if (!creature) throw new HttpError(404, 'Criatura no encontrada.');
  if (creature.inSquad) throw new HttpError(409, 'Retira la criatura del equipo antes de liberarla.');
  const active = await Battle.findOne({ where: { playerId: player.id, playerCreatureId: creature.id, status: 'active' } });
  if (active) throw new HttpError(409, 'No puedes liberar una criatura que participa en un combate.');
  const species = await CreatureSpecies.findByPk(creature.speciesId);
  await EventLog.create({ playerId: player.id, type: 'creature_released', message: `Liberaste a ${creature.nickname || species.name}.` });
  await creature.destroy();
  return { released: true, creatureId: Number(creatureId) };
}
module.exports = { rename, release };
