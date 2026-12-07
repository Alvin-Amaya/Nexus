
const {
    GameMap,
    Portal,
    Player,
    PlayerMap,
    MapSpawnRule,
    CreatureSpecies,
    PlayerBossProgress
} = require('../models');

const presentPortal = x => ({
    id: x.id,
    tileX: x.tileX,
    tileY: x.tileY,
    destinationMap: x.destinationMapId,
    destinationX: x.destinationX,
    destinationY: x.destinationY,
    requiredLevel: x.requiredLevel,
    energyCost: x.energyCost || 0,
    label: x.label
});

// Datos completos de un mapa para el motor Canvas: registro GameMap + portales +
// criaturas de la zona con sprite (las dibuja el frontend como entidades del mapa).
async function mapPayload(map, player = null) {
    const portals = await Portal.findAll({ where: { sourceMapId: map.id } });
    // Portales sellados: el destino aún no está abierto para este jugador y cuesta energía.
    let openMaps = null;
    let defeated = new Set();
    if (player) {
        openMaps = new Set((await PlayerMap.findAll({ where: { playerId: player.id } })).map(x => x.mapId));
        defeated = new Set((await PlayerBossProgress.findAll({ where: { playerId: player.id } })).map(x => x.bossCode));
    }
    const names = Object.fromEntries((await GameMap.findAll({ where: { id: portals.map(x => x.destinationMapId) } })).map(m => [m.id, m.name]));
    const rules = await MapSpawnRule.findAll({
        where: { mapId: map.id },
        include: [{ model: CreatureSpecies, as: 'species' }]
    });
    // Criaturas ambientales del mapa (solo decoración animada): los encuentros los decide el servidor.
    const spawns = rules
        .filter(r => r.species && r.species.code && r.species.sprite && r.species.role === 'common')
        .map(r => ({
            code: r.species.code,
            name: r.species.name,
            role: r.species.role,
            weight: r.weight,
            rare: r.rare
        }));
    // Jefe de la zona: estático, en una posición fija; desaparece para quien ya lo derrotó.
    const bossEntries = Object.entries(BOSSES).filter(([code, d]) => d.map === map.id && !defeated.has(code));
    const bossSpecies = bossEntries.length
        ? await CreatureSpecies.findAll({ where: { code: bossEntries.map(([code]) => code) } }) : [];
    const bosses = bossEntries.map(([code, d]) => {
        const sp = bossSpecies.find(x => x.code === code);
        return { code, name: sp ? sp.name : code, role: sp ? sp.role : 'boss', tileX: d.tileX, tileY: d.tileY, radius: d.radius };
    });
    return {
        ...map.toJSON(),
        portals: portals.map(x => ({
            ...presentPortal(x),
            destinationName: names[x.destinationMapId] || x.destinationMapId,
            locked: !!(openMaps && x.energyCost > 0 && !openMaps.has(x.destinationMapId))
        })),
        spawns,
        bosses,
        spring: map.id === SPRING.map ? { tileX: SPRING.tileX, tileY: SPRING.tileY, width: SPRING.width, height: SPRING.height, reach: SPRING.reach } : null
    };
}

const HttpError = require('../utils/http-error');
const { BOSSES, SPRING } = require('../utils/lore-rules');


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
        format: m.format,
        hasServices: m.hasServices,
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

    return mapPayload(map, userId ? await Player.findOne({ where: { userId } }) : null);
}


module.exports = {
    listMaps,
    getMap,
    mapPayload,
    presentPortal
};
