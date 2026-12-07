
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');

const {
  User,
  Player,
  GameMap,
  PlayerMap,
  PlayerCreature,
  CreatureSpecies,
  Inventory,
  Item,
  EventLog
} = require('../models');

const HttpError = require('../utils/http-error');
const loreRules = require('../utils/lore-rules');
const database = require('../config/database');

async function register({ email, password, name, skin, starter: starterName }) {
  // Validar los datos obligatorios antes de iniciar el registro.
  if (!email || !password || !name) {
    throw new HttpError(400, 'Email, contraseña y nombre de jugador son obligatorios.'
    );
  }

  if (skin !== undefined && !loreRules.AVATARS.includes(skin)) throw new HttpError(400, `El avatar debe ser uno de: ${loreRules.AVATARS.join(', ')}.`);
  if (starterName !== undefined && !loreRules.STARTERS.includes(starterName)) throw new HttpError(400, `La criatura inicial debe ser una de: ${loreRules.STARTERS.join(', ')}.`);

  if (password.length < 8) {
    throw new HttpError(
      400,
      'La contraseña debe tener al menos 8 caracteres.'
    );
  }

  // Evitar nombres con caracteres especiales o longitudes no permitidas.
  if (!/^[a-zA-Z0-9 _-]{3,40}$/.test(name)) {
    throw new HttpError(
      400,
      'El nombre debe tener entre 3 y 40 caracteres y solo puede contener letras, números, espacios, guiones o guiones bajos.'
    );
  }

  // Guardar únicamente el hash de la contraseña, nunca la contraseña original.
  const hash = await bcrypt.hash(
    password,
    Number(process.env.BCRYPT_ROUNDS) || 12
  );

  // La transacción garantiza que el registro y los recursos iniciales
  // se creen juntos o se reviertan si ocurre algún error.
  return database.transaction(async (t) => {
    const user = await User.create(
      {
        email: email.toLowerCase().trim(),
        passwordHash: hash
      },
      { transaction: t }
    );

    // Obtener el mapa inicial necesario para crear al jugador. Con la integración de los
    // mapas Tiled el inicio es el Santuario (START_MAP_ID); si no existe se usa map01.
    const map = await GameMap.findByPk(loreRules.HOME_MAP, { transaction: t });

    if (!map) {
      throw new HttpError(
        503,
        'No existen mapas iniciales. Ejecuta npm run db:seed.'
      );
    }

    // Utilizar las coordenadas configuradas en el mapa o las predeterminadas.
    const start = map.playerStart || {
      tileX: 2,
      tileY: 5
    };

    const player = await Player.create(
      {
        userId: user.id,
        name,
        skin: skin || 'hero0',
        currentMapId: map.id,
        tileX: start.tileX,
        tileY: start.tileY
      },
      { transaction: t }
    );

    // Registrar el mapa inicial y el primer portal (abierto desde el principio).
    await PlayerMap.create({ playerId: player.id, mapId: map.id }, { transaction: t });
    await PlayerMap.create({ playerId: player.id, mapId: loreRules.HUB_PORTALS[0].world }, { transaction: t });

    // Buscar la criatura inicial para incorporarla al equipo del jugador.
    const starter = await CreatureSpecies.findOne({
      where: { name: starterName || 'Lumino' },
      transaction: t
    });

    if (!starter) throw new HttpError(503, 'No existe la criatura inicial Lumino. Ejecuta npm run db:seed.');
    if (starter) {
      await PlayerCreature.create(
        {
          playerId: player.id,
          speciesId: starter.id,
          nickname: null,
          level: 1,
          health: starter.baseHealth,
          maxHealth: starter.baseHealth,
          attack: starter.baseAttack,
          defense: starter.baseDefense,
          inSquad: true
        },
        { transaction: t }
      );
    }

    // Entregar los objetos iniciales únicamente si existen en la base de datos.
    const orb = await Item.findOne({
      where: { code: 'capture_orb' },
      transaction: t
    });

    const potion = await Item.findOne({
      where: { code: 'potion' },
      transaction: t
    });

    if (!orb || !potion) throw new HttpError(503, 'Faltan objetos iniciales. Ejecuta npm run db:seed.');
    if (orb) {
      await Inventory.create(
        {
          playerId: player.id,
          itemId: orb.id,
          quantity: 5
        },
        { transaction: t }
      );
    }

    if (potion) {
      await Inventory.create(
        {
          playerId: player.id,
          itemId: potion.id,
          quantity: 3
        },
        { transaction: t }
      );
    }

    // Registrar el evento inicial en el historial del jugador.
    await EventLog.create(
      {
        playerId: player.id,
        type: 'registration',
        message: `Despiertas en ${map.name}. El manantial, fuente de vida y energía, se está muriendo: te entrega a ${starter.name}. Abre los portales, vence a los jefes y reúne sus llaves para salvarlo.`
      },
      { transaction: t }
    );

    // Generar el token de autenticación asociado al usuario recién creado.
    const token = jwt.sign(
      { sub: user.id },
      process.env.JWT_SECRET,
      {
        expiresIn: process.env.JWT_EXPIRES_IN || '1d'
      }
    );

    return {
      token,
      user: {
        id: user.id,
        email: user.email
      },
      player: {
        id: player.id,
        name: player.name
      }
    };
  });
}

async function login({ email, password }) {
  const user = await User.findOne({
    where: {
      email: (email || '').toLowerCase().trim()
    }
  });

  // Usar el mismo mensaje para evitar revelar si un correo está registrado.
  if (
    !user ||
    !user.active ||
    !(await bcrypt.compare(password || '', user.passwordHash))
  ) {
    throw new HttpError(
      401,
      'Correo o contraseña incorrectos.'
    );
  }

  // Emitir un nuevo token después de verificar las credenciales.
  const token = jwt.sign(
    { sub: user.id },
    process.env.JWT_SECRET,
    {
      expiresIn: process.env.JWT_EXPIRES_IN || '1d'
    }
  );

  return {
    token,
    user: {
      id: user.id,
      email: user.email
    }
  };
}

module.exports = {
  register,
  login
};
