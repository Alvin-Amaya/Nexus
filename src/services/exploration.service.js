
const {
  Player,
  GameMap,
  CreatureSpecies,
  Encounter,
  Item,
  Inventory,
  EventLog,
  PlayerCreature
} = require('../models');

const { weightedChoice } = require('../utils/random');
const HttpError = require('../utils/http-error');
const { Op } = require('sequelize');

// Probabilidades de los eventos según el mapa actual.
const tables = {
  map01: [
    { kind: 'nothing', weight: 70 },
    { kind: 'item', weight: 20 },
    { kind: 'creature', weight: 10 }
  ],
  map02: [
    { kind: 'nothing', weight: 35 },
    { kind: 'item', weight: 15 },
    { kind: 'creature', weight: 50 }
  ],
  map03: [
    { kind: 'nothing', weight: 25 },
    { kind: 'item', weight: 15 },
    { kind: 'creature', weight: 60 }
  ],
  map04: [
    { kind: 'nothing', weight: 30 },
    { kind: 'item', weight: 15 },
    { kind: 'creature', weight: 55 }
  ],
  map05: [
    { kind: 'nothing', weight: 20 },
    { kind: 'item', weight: 10 },
    { kind: 'creature', weight: 70 }
  ],
  map06: [
    { kind: 'nothing', weight: 35 },
    { kind: 'item', weight: 15 },
    { kind: 'creature', weight: 50 }
  ]
};

// Explora el mapa y genera un evento aleatorio.
async function explore(userId) {
  const player = await Player.findOne({
    where: { userId }
  });

  if (!player) {
    throw new HttpError(404, 'Personaje no encontrado.');
  }

  // Los encuentros vencidos se cierran antes de comprobar si existe uno activo.
  await Encounter.update(
    { status: 'expired' },
    {
      where: {
        playerId: player.id,
        status: 'active',
        expiresAt: {
          [Op.lt]: new Date()
        }
      }
    }
  );

  const activeEncounter = await Encounter.findOne({
    where: {
      playerId: player.id,
      status: 'active'
    }
  });

  if (activeEncounter) {
    throw new HttpError(409, 'Ya tienes un encuentro activo.');
  }

  // Si el mapa no tiene una tabla definida, se utilizan las probabilidades de map02.
  const result = weightedChoice(
    tables[player.currentMapId] || tables.map02
  );

  // Evento: no encontrar nada.
  if (result.kind === 'nothing') {
    await EventLog.create({
      playerId: player.id,
      type: 'exploration',
      message: 'Exploraste la zona, pero no encontraste nada.'
    });

    return {
      event: 'nothing',
      message: 'No encontraste nada. Sigue explorando.'
    };
  }

  // Evento: encontrar un objeto.
  if (result.kind === 'item') {
    const item = await Item.findOne({
      where: { code: 'potion' }
    });

    const inventory = await Inventory.findOne({
      where: {
        playerId: player.id,
        itemId: item.id
      }
    });

    // Si ya tiene la poción, aumenta la cantidad; de lo contrario, crea una entrada.
    if (inventory) {
      inventory.quantity += 1;
      await inventory.save();
    } else {
      await Inventory.create({
        playerId: player.id,
        itemId: item.id,
        quantity: 1
      });
    }

    await EventLog.create({
      playerId: player.id,
      type: 'item_found',
      message: 'Encontraste una Poción.'
    });

    return {
      event: 'item',
      item: {
        code: item.code,
        name: item.name,
        quantityAdded: 1
      }
    };
  }

  // Evento: encontrar una criatura.
  const species = await CreatureSpecies.findAll();

  const chosen = species[
    Math.floor(Math.random() * species.length)
  ];

  // El nivel de la criatura puede variar entre uno menos y uno más que el del jugador.
  const level = Math.max(
    1,
    Math.min(10, player.level + Math.floor(Math.random() * 3) - 1)
  );

  const maxHealth = chosen.baseHealth + level * 3;

  const encounter = await Encounter.create({
    playerId: player.id,
    mapId: player.currentMapId,
    speciesId: chosen.id,
    level,
    health: maxHealth,
    maxHealth,
    expiresAt: new Date(Date.now() + 15 * 60 * 1000)
  });

  await EventLog.create({
    playerId: player.id,
    type: 'encounter',
    message: `Encontraste a ${chosen.name}.`,
    data: {
      encounterId: encounter.id
    }
  });

  return {
    event: 'creature',
    encounter: {
      id: encounter.id,
      name: chosen.name,
      type: chosen.type,
      level,
      health: maxHealth,
      maxHealth,
      expiresAt: encounter.expiresAt
    }
  };
}

// Obtiene un encuentro perteneciente al jugador y comprueba si ha vencido.
async function getEncounter(userId, id) {
  const player = await Player.findOne({
    where: { userId }
  });

  const encounter = await Encounter.findOne({
    where: {
      id,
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

  // Un encuentro activo que superó su tiempo límite deja de estar disponible.
  if (
    encounter.status === 'active' &&
    encounter.expiresAt < new Date()
  ) {
    encounter.status = 'expired';
    await encounter.save();
  }

  return encounter;
}

// Permite al jugador escapar de un encuentro que todavía está activo.
async function escapeEncounter(userId, id) {
  const encounter = await getEncounter(userId, id);

  if (encounter.status !== 'active') {
    throw new HttpError(409, 'El encuentro ya terminó.');
  }

  encounter.status = 'escaped';
  await encounter.save();

  return {
    message: 'Escapaste del encuentro.'
  };
}

module.exports = {
  explore,
  getEncounter,
  escapeEncounter
};
