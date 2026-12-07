
module.exports = (models) => {
    const {
        User,
        Player,
        GameMap,
        Portal,
        PlayerMap,
        CreatureSpecies,
        PlayerCreature,
        Item,
        Inventory,
        Encounter,
        Battle,
        EventLog,
        MapEventRule,
        MapSpawnRule
    } = models;

    // Usuarios y jugadores
    User.hasOne(Player, {
        foreignKey: 'userId',
        as: 'player'
    });

    Player.belongsTo(User, {
        foreignKey: 'userId',
        as: 'user'
    });

    // Jugadores y mapas
    Player.belongsTo(GameMap, {
        foreignKey: 'currentMapId',
        as: 'currentMap'
    });

    Player.belongsToMany(GameMap, {
        through: PlayerMap,
        foreignKey: 'playerId',
        otherKey: 'mapId',
        as: 'unlockedMaps'
    });

    GameMap.belongsToMany(Player, {
        through: PlayerMap,
        foreignKey: 'mapId',
        otherKey: 'playerId',
        as: 'unlockedBy'
    });

    // Mapas y portales
    GameMap.hasMany(Portal, {
        foreignKey: 'sourceMapId',
        as: 'portals'
    });

    Portal.belongsTo(GameMap, {
        foreignKey: 'sourceMapId',
        as: 'sourceMap'
    });

    Portal.belongsTo(GameMap, {
        foreignKey: 'destinationMapId',
        as: 'destinationMap'
    });

    // Especies y criaturas
    CreatureSpecies.hasMany(PlayerCreature, {
        foreignKey: 'speciesId',
        as: 'instances'
    });

    PlayerCreature.belongsTo(CreatureSpecies, {
        foreignKey: 'speciesId',
        as: 'species'
    });

    // Jugadores y criaturas
    Player.hasMany(PlayerCreature, {
        foreignKey: 'playerId',
        as: 'creatures'
    });

    PlayerCreature.belongsTo(Player, {
        foreignKey: 'playerId',
        as: 'player'
    });

    // Inventario
    Player.hasMany(Inventory, {
        foreignKey: 'playerId',
        as: 'inventory'
    });

    Inventory.belongsTo(Item, {
        foreignKey: 'itemId',
        as: 'item'
    });

    // Encuentros
    Player.hasMany(Encounter, {
        foreignKey: 'playerId',
        as: 'encounters'
    });

    Encounter.belongsTo(CreatureSpecies, {
        foreignKey: 'speciesId',
        as: 'species'
    });

    // Batallas
    Player.hasMany(Battle, {
        foreignKey: 'playerId',
        as: 'battles'
    });

    Battle.belongsTo(Encounter, {
        foreignKey: 'encounterId',
        as: 'encounter'
    });

    Battle.belongsTo(PlayerCreature, {
        foreignKey: 'playerCreatureId',
        as: 'playerCreature'
    });

    GameMap.hasOne(MapEventRule, { foreignKey: 'mapId', as: 'eventRules' });
    MapEventRule.belongsTo(GameMap, { foreignKey: 'mapId', as: 'map' });
    GameMap.hasMany(MapSpawnRule, { foreignKey: 'mapId', as: 'spawnRules' });
    MapSpawnRule.belongsTo(GameMap, { foreignKey: 'mapId', as: 'map' });
    CreatureSpecies.hasMany(MapSpawnRule, { foreignKey: 'speciesId', as: 'spawnRules' });
    MapSpawnRule.belongsTo(CreatureSpecies, { foreignKey: 'speciesId', as: 'species' });

    // Historial
    Player.hasMany(EventLog, {
        foreignKey: 'playerId',
        as: 'history'
    });
};
