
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

async function capture(userId, encounterId, code = 'capture_orb') {
  const player = await Player.findOne({ where: { userId } });
  if (!player) throw new HttpError(404, 'Personaje no encontrado.');

  const encounter = await Encounter.findOne({
    where: {
      id: encounterId,
      playerId: player.id
    },
    include: [
      {
        model: CreatureSpecies,
        as: 'species'
      }
    ]
  });

  if (!encounter) {
    throw new HttpError(404, 'Encuentro no encontrado.');
  }

  // Impedir capturas en encuentros finalizados o cuyo tiempo haya expirado.
  if (
    encounter.status !== 'active' ||
    encounter.expiresAt < new Date()
  ) {
    encounter.status =
      encounter.expiresAt < new Date()
        ? 'expired'
        : encounter.status;

    await encounter.save();
    if (encounter.status === 'expired') await Battle.update({ status: 'escaped', turn: 'finished' }, { where: { encounterId: encounter.id, status: 'active' } });

    throw new HttpError(409, 'El encuentro ya no está activo.');
  }

  // Verificar que el objeto solicitado sea de tipo captura.
  const item = await Item.findOne({
    where: {
      code,
      type: 'capture'
    }
  });

  if (!item) {
    throw new HttpError(400, 'Objeto de captura no válido.');
  }

  // Comprobar que el jugador tenga unidades disponibles del objeto.
  const inventory = await Inventory.findOne({
    where: {
      playerId: player.id,
      itemId: item.id
    }
  });

  if (!inventory || inventory.quantity < 1) {
    throw new HttpError(400, 'No tienes ese objeto.');
  }

  // Consultar cuántas criaturas forman parte actualmente del equipo.
  const party = await PlayerCreature.count({
    where: {
      playerId: player.id,
      inSquad: true
    }
  });

  // Calcular la probabilidad de captura según la salud, el objeto y el nivel.
  const chance = Math.min(
    0.9,
    Math.max(
      0.08,
      (1 - encounter.health / encounter.maxHealth) * 0.65 +
      (item.code === 'super_orb' ? 0.2 : 0) +
      (encounter.level <= player.level ? 0.1 : 0)
    )
  );

  // Consumir el objeto antes de determinar el resultado del intento.
  inventory.quantity -= 1;
  await inventory.save();

  const success = Math.random() < chance;

  if (success) {
    const species = encounter.species;

    // Crear la criatura conservando su salud actual y calculando sus estadísticas.
    const creature = await PlayerCreature.create({
      playerId: player.id,
      speciesId: species.id,
      level: encounter.level,
      health: encounter.health,
      maxHealth: encounter.maxHealth,
      attack: species.baseAttack + encounter.level * 2,
      defense: species.baseDefense + encounter.level,
      inSquad: party < 6
    });

    encounter.status = 'captured';
    await encounter.save();
    await Battle.update({ status: 'escaped', turn: 'finished' }, { where: { encounterId: encounter.id, status: 'active' } });

    player.money += 5 + encounter.level;
    await player.save();

    // Guardar el resultado de la captura en el historial del jugador.
    await EventLog.create({
      playerId: player.id,
      type: 'capture',
      message: `Capturaste a ${species.name}.`,
      data: {
        creatureId: creature.id
      }
    });

    return {
      captured: true,
      creature: {
        id: creature.id,
        name: species.name,
        level: creature.level,
        inSquad: creature.inSquad
      },
      chance: Math.round(chance * 100),
      message: party < 6
        ? 'La criatura se unió a tu equipo.'
        : 'La criatura quedó en tu colección; tu equipo está completo.'
    };
  }

  // Registrar el intento fallido sin finalizar el encuentro.
  await EventLog.create({
    playerId: player.id,
    type: 'capture_failed',
    message: `Falló el intento de captura de ${encounter.species.name}.`
  });

  return {
    captured: false,
    chance: Math.round(chance * 100),
    message: 'La criatura escapó del objeto. Puedes volver a intentarlo.'
  };
}

module.exports = {
  capture
};
