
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
const sequelize = require('../config/database');
const { Encounter, Battle } = require('../models');
const { Op } = require('sequelize');
const { mapPayload } = require('./world.service');
const lore = require('./lore.service');
const loreRules = require('../utils/lore-rules');
const { activeEffects } = require('../utils/inventory-rules');

const presentCreature = c => ({
  id: c.id,
  name: c.nickname || c.species.name,
  speciesName: c.species.name,
  speciesCode: c.species.code || null,
  type: c.species.type,
  role: c.species.role || 'common',
  image: c.species.image || null,
  level: c.level,
  experience: c.experience,
  health: c.health,
  maxHealth: c.maxHealth,
  attack: c.attack,
  defense: c.defense,
  inSquad: c.inSquad,
  isDead: c.isDead,
  state: c.isDead ? 'dead' : c.health <= c.maxHealth * 0.5 ? 'weak' : 'ok',
  energy: loreRules.creatureEnergy(c),
  sacrificeEnergy: loreRules.creatureRefund(c),
  levelUpCost: loreRules.levelUpCost(c)
});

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

  // Se prepara el equipo activo con los datos necesarios para el juego.
  const squad = p.creatures
    .filter(c => c.inSquad && !c.isDead)
    .map(presentCreature);

  // Encuentro activo (no expirado), para restaurar el estado del juego al recargar.
  const encounter = await Encounter.findOne({
    where: { playerId: p.id, status: 'active', expiresAt: { [Op.gt]: new Date() } },
    include: [{ model: CreatureSpecies, as: 'species' }]
  });
  const activeBattle = await Battle.findOne({ where: { playerId: p.id, status: 'active' }, attributes: ['id'] });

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
      experienceToNext: p.level * 100,
      activeEffects: activeEffects(p),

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
          category: i.item.category,
          rarity: i.item.rarity,
          description: i.item.description,
          icon: i.item.icon,
          stackMax: i.item.stackMax,
          usable: i.item.usable,
          droppable: i.item.droppable,
          effect: i.item.effect,
          captureProfile: i.item.captureProfile,
          quantity: i.quantity
        })),

      squad,

      creatures: p.creatures.map(presentCreature)
    },

    encounter: encounter ? {
      id: encounter.id,
      name: encounter.species.name,
      code: encounter.species.code || null,
      type: encounter.species.type,
      role: encounter.species.role || 'common',
      level: encounter.level,
      health: encounter.health,
      maxHealth: encounter.maxHealth,
      expiresAt: encounter.expiresAt
    } : null,

    activeBattleId: activeBattle ? activeBattle.id : null,

    avatars: loreRules.AVATARS,

    currentMap: {
      name: p.currentMap.name,
      url: `${process.env.API_BASE_URL || 'http://localhost:3000'}/api/maps/${p.currentMapId}`,
      id: p.currentMapId
    },

    story: await lore.story(p),

    map: await mapPayload(p.currentMap, p)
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
  let sealed = null;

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

    // Lore: un portal que aún no se abrió necesita energía. Pisarlo no consume nada;
    // se abre con activatePortal (tecla E), que descuenta la energía una sola vez.
    const alreadyOpen = await PlayerMap.findOne({ where: { playerId: p.id, mapId: destination.id } });
    if (portal.energyCost > 0 && !alreadyOpen) {
      sealed = { id: portal.id, label: portal.label, destinationName: destination.name, energyCost: portal.energyCost };
    }
  }

  if (portal && !sealed) {
    const destination = await GameMap.findByPk(portal.destinationMapId);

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
    type: portal && !sealed ? 'portal' : 'movement',
    message: portal && !sealed
      ? `Viajaste mediante ${portal.label}.`
      : `Te desplazaste en ${map.name}.`,
    data: {
      tileX: p.tileX,
      tileY: p.tileY
    }
  });

  // Encuentro aleatorio: lo decide el servidor al caminar fuera de portales (probabilidad por mapa).
  let encounter = null;
  if (!portal) encounter = await require('./exploration.service').tryStepEncounter(p);

  return {
    position: {
      tileX: p.tileX,
      tileY: p.tileY
    },
    currentMap: p.currentMapId,
    transition,
    sealedPortal: sealed,
    encounter
  };
}

// Activa el portal sobre el que está el jugador. La primera vez que se abre cuesta energía; el
// servidor valida posición, energía y destino, y todo se guarda en una transacción.
async function activatePortal(userId, portalId) {
  return sequelize.transaction(async (t) => {
    const p = await Player.findOne({ where: { userId }, transaction: t, lock: t.LOCK.UPDATE });
    if (!p) throw new HttpError(404, 'Personaje no encontrado.');
    if (await Battle.findOne({ where: { playerId: p.id, status: 'active' }, transaction: t })) {
      throw new HttpError(409, 'No puedes usar un portal durante un combate.');
    }
    const portal = await Portal.findByPk(portalId, { transaction: t });
    // El portal debe existir y pertenecer al mapa actual.
    if (!portal || portal.sourceMapId !== p.currentMapId) throw new HttpError(404, 'Portal no disponible en esta zona.');
    // El jugador debe encontrarse exactamente sobre el portal.
    if (p.tileX !== portal.tileX || p.tileY !== portal.tileY) throw new HttpError(400, 'Debes estar sobre el portal para activarlo.');
    if (p.level < portal.requiredLevel) throw new HttpError(403, `Necesitas nivel ${portal.requiredLevel} para utilizar este portal.`);
    const destination = await GameMap.findByPk(portal.destinationMapId, { transaction: t });
    if (!destination || !destination.active) throw new HttpError(404, 'El destino del portal no existe.');

    // Lore: abrir un portal por primera vez cuesta energía.
    let energySpent = 0;
    const alreadyOpen = await PlayerMap.findOne({ where: { playerId: p.id, mapId: destination.id }, transaction: t });
    if (portal.energyCost > 0 && !alreadyOpen) {
      if (p.money < portal.energyCost) {
        throw new HttpError(403, `El portal está sellado: necesita ${portal.energyCost} de energía (tienes ${p.money}).`);
      }
      p.money -= portal.energyCost;
      energySpent = portal.energyCost;
    }
    await PlayerMap.findOrCreate({ where: { playerId: p.id, mapId: destination.id }, transaction: t });
    p.currentMapId = destination.id;
    p.tileX = portal.destinationX;
    p.tileY = portal.destinationY;
    await p.save({ transaction: t });
    await EventLog.create({
      playerId: p.id,
      type: energySpent ? 'portal_unlocked' : 'portal',
      message: energySpent
        ? `Abriste ${portal.label} con ${energySpent} de energía y viajaste.`
        : `Viajaste mediante ${portal.label}.`,
      data: { portalId: portal.id, destinationMap: destination.id }
    }, { transaction: t });
    return {
      currentMap: {
        id: destination.id,
        name: destination.name,
        url: `${process.env.API_BASE_URL || 'http://localhost:3000'}/api/maps/${destination.id}`
      },
      position: { tileX: p.tileX, tileY: p.tileY },
      energySpent,
      money: p.money
    };
  });
}

// Cambia el avatar del personaje (solo los avatares jugables de game_engine/characters.js).
async function setAvatar(userId, skin) {
  if (!loreRules.AVATARS.includes(skin)) throw new HttpError(400, `Avatar no válido. Disponibles: ${loreRules.AVATARS.join(', ')}.`);
  const p = await Player.findOne({ where: { userId } });
  if (!p) throw new HttpError(404, 'Personaje no encontrado.');
  p.skin = skin;
  await p.save();
  return { skin: p.skin };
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
  setAvatar,
  history
};
