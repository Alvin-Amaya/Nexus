
const sequelize = require('../config/database');

// Importar modelos
const User = require('./user.model');
const Player = require('./player.model');
const GameMap = require('./gameMap.model');
const Portal = require('./portal.model');
const PlayerMap = require('./playerMap.model');
const CreatureSpecies = require('./creatureSpecies.model');
const PlayerCreature = require('./playerCreature.model');
const Item = require('./item.model');
const Inventory = require('./inventory.model');
const Encounter = require('./encounter.model');
const Battle = require('./battle.model');
const EventLog = require('./eventLog.model');
const MapEventRule = require('./mapEventRule.model');
const MapSpawnRule = require('./mapSpawnRule.model');
const PlayerBossProgress = require('./playerBossProgress.model');

// Agrupar modelos
const models = {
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
    MapSpawnRule,
    PlayerBossProgress
};

// Registrar asociaciones
require('./associations')(models);

// Exportar modelos y conexión
module.exports = {
    sequelize,
    ...models
};
