
const {
    GameMap,
    Portal,
    Player,
    PlayerMap
} = require('../models');

const HttpError = require('../utils/http-error');


async function listMaps(userId) {
    const p = await Player.findOne({ where: { userId } });

    const unlocked = p
        ? await PlayerMap.findAll({ where: { playerId: p.id } })
        : [];

    const ids = new Set(unlocked.map(x => x.mapId));

    const maps = await GameMap.findAll({
        where: { active: true },
        order: [['id', 'ASC']]
    });

    return maps.map(m => ({
        id: m.id,
        name: m.name,
        description: m.description,
        minLevel: m.minLevel,
        unlocked: ids.has(m.id)
    }));
}


async function getMap(id, userId) {
    const map = await GameMap.findByPk(id);

    if (!map || !map.active) {
        throw new HttpError(404, 'Mapa no encontrado.');
    }

    // Si se proporciona un usuario, se comprueba que tenga desbloqueado el mapa.
    if (userId) {
        const p = await Player.findOne({ where: { userId } });

        if (!p) {
            throw new HttpError(404, 'Personaje no encontrado.');
        }

        const unlocked = await PlayerMap.findOne({
            where: {
                playerId: p.id,
                mapId: id
            }
        });

        if (!unlocked) {
            throw new HttpError(403, 'Esta zona todavía está bloqueada.');
        }
    }

    const portals = await Portal.findAll({
        where: { sourceMapId: id }
    });

    return {
        ...map.toJSON(),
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
    };
}


module.exports = {
    listMaps,
    getMap
};
