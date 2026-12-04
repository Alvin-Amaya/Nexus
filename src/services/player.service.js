
const {
  Player,
  GameMap,
  Portal,
  PlayerMap,
  PlayerCreature,
  CreatureSpecies,
  Inventory,
  Item,
  EventLog
} = require('../models');

const HttpError = require('../utils/http-error');

// Obtiene toda la información necesaria para mostrar el estado del jugador.
async function getPlayer(userId) {
  const p = await Player.findOne({
    where: { userId },
    include: [
      { model: GameMap, as: 'currentMap' },
      {
        model: PlayerCreature,
        as: 'creatures',
        include: [{ model: CreatureSpecies, as: 'species' }]
      },
      {
        model: Inventory,
        as: 'inventory',
        include: [{ model: Item, as: 'item' }]
      }
    ]
  });

  if (!p) {
    throw new HttpError(404, 'No tienes un personaje creado.');
  }

  // Se consultan únicamente los portales del mapa actual.
  const portals = await Portal.findAll({
    where: { sourceMapId: p.currentMapId }
  });

  // Se prepara el equipo activo con los datos necesarios para el juego.
  const squad = p.creatures
    .filter(c => c.inSquad)
    .map(c => ({
      id: c.id,
      name: c.nickname || c.species.name,
      type: c.species.type,
      level: c.level,
      health: c.health,
      maxHealth: c.maxHealth
    }));

  return {
    player: {
      id: p.id,
      name: p.name,
      level: p.level,
      experience: p.experience,
      health: p.health,
      maxHealth: p.maxHealth,
      money: p.money,
      skin: p.skin,

      position: {
        tileX: p.tileX,
        tileY: p.tileY
      },

      // No se incluyen objetos cuya cantidad sea cero.
      items: p.inventory
        .filter(i => i.quantity > 0)
        .map(i => ({
          id: i.item.id,
          code: i.item.code,
          name: i.item.name,
          type: i.item.type,
          quantity: i.quantity
        })),

      squad,

      creatures: p.creatures.map(c => ({
        id: c.id,
        name: c.nickname || c.species.name,
        type: c.species.type,
        level: c.level,
        health: c.health,
        maxHealth: c.maxHealth,
        inSquad: c.inSquad
      }))
    },

    currentMap: {
      name: p.currentMap.name,
      url: `${process.env.API_BASE_URL || 'http://localhost:3000'}/api/maps/${p.currentMapId}`,
      id: p.currentMapId
    },

    map: {
      ...p.currentMap.toJSON(),
      portals: portals.map(x => ({
        id: x.id,
        tileX: x.tileX,
        tileY: x.tileY,
        destinationMap: x.destinationMapId,
        destinationX: x.destinationX,
        destinationY: x.destinationY,
        requiredLevel: x.requiredLevel,
        label: x.label
      }))
    }
  };
}

// Valida y registra el movimiento del jugador dentro del mapa.
async function move(userId, { tileX, tileY }) {
  const p = await Player.findOne({ where: { userId } });

  if (!p) {
    throw new HttpError(404, 'Personaje no encontrado.');
  }

  // Las coordenadas deben ser números enteros.
  if (!Number.isInteger(tileX) || !Number.isInteger(tileY)) {
    throw new HttpError(400, 'tileX y tileY deben ser enteros.');
  }

  const map = await GameMap.findByPk(p.currentMapId);
  const matrix = map.mapMatrix;

  // Se comprueba que la posición esté dentro de los límites del mapa.
  if (
    tileY < 0 ||
    tileY >= matrix.length ||
    tileX < 0 ||
    tileX >= matrix[tileY].length
  ) {
    throw new HttpError(400, 'La posición está fuera del mapa.');
  }

  // Las casillas con valor 1 representan obstáculos.
  if (matrix[tileY][tileX] === 1) {
    throw new HttpError(400, 'No puedes atravesar obstáculos.');
  }

  // Se comprueba la colisión con elementos que bloquean el movimiento.
  const blockedByElement = (map.elements || []).some(el =>
    el.collision !== false &&
    tileX >= el.tileX &&
    tileX < el.tileX + (el.width || 1) &&
    tileY >= el.tileY &&
    tileY < el.tileY + (el.height || 1)
  );

  if (blockedByElement) {
    throw new HttpError(400, 'Hay un elemento que bloquea el paso.');
  }

  // Se permite avanzar únicamente a una casilla adyacente.
  if (Math.abs(tileX - p.tileX) + Math.abs(tileY - p.tileY) !== 1) {
    throw new HttpError(400, 'Solo puedes desplazarte una casilla por movimiento.');
  }

  p.tileX = tileX;
  p.tileY = tileY;
  await p.save();

  // Si la nueva posición coincide con un portal, se intenta realizar la transición.
  const portal = await Portal.findOne({
    where: {
      sourceMapId: p.currentMapId,
      tileX,
      tileY
    }
  });

  let transition = null;

  if (portal) {
    if (p.level < portal.requiredLevel) {
      throw new HttpError(
        403,
        `Necesitas nivel ${portal.requiredLevel} para utilizar este portal.`
      );
    }

    const destination = await GameMap.findByPk(portal.destinationMapId);

    if (!destination) {
      throw new HttpError(500, 'El destino del portal no está disponible.');
    }

    // Se registra el mapa como descubierto antes de cambiar al jugador.
    await PlayerMap.findOrCreate({
      where: {
        playerId: p.id,
        mapId: destination.id
      }
    });

    p.currentMapId = destination.id;
    p.tileX = portal.destinationX;
    p.tileY = portal.destinationY;

    await p.save();

    transition = {
      map: destination.id,
      name: destination.name,
      position: {
        tileX: p.tileX,
        tileY: p.tileY
      }
    };
  }

  // Se guarda un evento para mantener el historial de movimientos y viajes.
  await EventLog.create({
    playerId: p.id,
    type: portal ? 'portal' : 'movement',
    message: portal
      ? `Viajaste mediante ${portal.label}.`
      : `Te desplazaste en ${map.name}.`,
    data: {
      tileX: p.tileX,
      tileY: p.tileY
    }
  });

  return {
    position: {
      tileX: p.tileX,
      tileY: p.tileY
    },
    currentMap: p.currentMapId,
    transition
  };
}

// Permite activar manualmente un portal desde la posición del jugador.
async function activatePortal(userId, portalId) {
  const p = await Player.findOne({ where: { userId } });

  if (!p) {
    throw new HttpError(404, 'Personaje no encontrado.');
  }

  const portal = await Portal.findByPk(portalId);

  // El portal debe existir y pertenecer al mapa actual.
  if (!portal || portal.sourceMapId !== p.currentMapId) {
    throw new HttpError(404, 'Portal no disponible en esta zona.');
  }

  // El jugador debe encontrarse exactamente sobre el portal.
  if (p.tileX !== portal.tileX || p.tileY !== portal.tileY) {
    throw new HttpError(400, 'Debes estar sobre el portal para activarlo.');
  }

  if (p.level < portal.requiredLevel) {
    throw new HttpError(
      403,
      `Necesitas nivel ${portal.requiredLevel} para utilizar este portal.`
    );
  }

  const destination = await GameMap.findByPk(portal.destinationMapId);

  if (!destination) {
    throw new HttpError(404, 'El destino del portal no existe.');
  }

  // Se registra el descubrimiento del mapa de destino.
  await PlayerMap.findOrCreate({
    where: {
      playerId: p.id,
      mapId: destination.id
    }
  });

  // Se actualizan el mapa y las coordenadas del jugador.
  p.currentMapId = destination.id;
  p.tileX = portal.destinationX;
  p.tileY = portal.destinationY;

  await p.save();

  await EventLog.create({
    playerId: p.id,
    type: 'portal',
    message: `Viajaste mediante ${portal.label}.`,
    data: {
      portalId: portal.id,
      destinationMap: destination.id
    }
  });

  return {
    currentMap: {
      id: destination.id,
      name: destination.name,
      url: `${process.env.API_BASE_URL || 'http://localhost:3000'}/api/maps/${destination.id}`
    },
    position: {
      tileX: p.tileX,
      tileY: p.tileY
    }
  };
}

// Devuelve los eventos recientes del jugador, limitando la consulta a 100 registros.
async function history(userId, limit = 30) {
  const p = await Player.findOne({ where: { userId } });

  if (!p) {
    throw new HttpError(404, 'Personaje no encontrado.');
  }

  return EventLog.findAll({
    where: { playerId: p.id },
    order: [['createdAt', 'DESC']],
    limit: Math.min(Math.max(Number(limit) || 30, 1), 100)
  });
}

module.exports = {
  getPlayer,
  move,
  activatePortal,
  history
};
