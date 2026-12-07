// Adjunta a la respuesta de una acción el estado actualizado del jugador (GET /players/me),
// para que el frontend refresque todos sus paneles sin pedir nada más.
const { getPlayer } = require('../services/player.service');

async function withState(userId, data) {
    if (!data || typeof data !== 'object' || Array.isArray(data)) return data;
    return { ...(typeof data.toJSON === 'function' ? data.toJSON() : data), state: await getPlayer(userId) };
}

module.exports = { withState };
