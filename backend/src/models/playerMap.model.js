
const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const PlayerMap = sequelize.define('PlayerMap', {
    playerId: {
        type: DataTypes.INTEGER.UNSIGNED,
        primaryKey: true,
        field: 'player_id'
    },
    mapId: {
        type: DataTypes.STRING(40),
        primaryKey: true,
        field: 'map_id'
    },
    unlockedAt: {
        type: DataTypes.DATE,
        defaultValue: DataTypes.NOW,
        field: 'unlocked_at'
    }
});

module.exports = PlayerMap;
