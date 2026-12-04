
const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const GameMap = sequelize.define('GameMap', {
    id: {
        type: DataTypes.STRING(40),
        primaryKey: true
    },
    name: {
        type: DataTypes.STRING(80),
        allowNull: false
    },
    mapMatrix: {
        type: DataTypes.JSON,
        allowNull: false,
        field: 'map_matrix'
    },
    background: {
        type: DataTypes.STRING(500),
        allowNull: true
    },
    playerStart: {
        type: DataTypes.JSON,
        allowNull: false,
        field: 'player_start'
    },
    elements: {
        type: DataTypes.JSON,
        allowNull: false,
        defaultValue: []
    },
    description: {
        type: DataTypes.TEXT,
        allowNull: true
    },
    minLevel: {
        type: DataTypes.INTEGER.UNSIGNED,
        defaultValue: 1,
        field: 'min_level'
    },
    active: {
        type: DataTypes.BOOLEAN,
        defaultValue: true
    }
});

module.exports = GameMap;
