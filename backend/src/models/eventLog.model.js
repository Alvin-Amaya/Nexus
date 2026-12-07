
const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const EventLog = sequelize.define('EventLog', {
    id: {
        type: DataTypes.BIGINT.UNSIGNED,
        primaryKey: true,
        autoIncrement: true
    },
    playerId: {
        type: DataTypes.INTEGER.UNSIGNED,
        allowNull: false,
        field: 'player_id'
    },
    type: {
        type: DataTypes.STRING(50),
        allowNull: false
    },
    message: {
        type: DataTypes.STRING(500),
        allowNull: false
    },
    data: {
        type: DataTypes.JSON,
        allowNull: true
    }
});

module.exports = EventLog;
