
const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const Player = sequelize.define('Player', {
    id: {
        type: DataTypes.INTEGER.UNSIGNED,
        primaryKey: true,
        autoIncrement: true
    },
    userId: {
        type: DataTypes.INTEGER.UNSIGNED,
        allowNull: false,
        unique: true,
        field: 'user_id'
    },
    name: {
        type: DataTypes.STRING(40),
        allowNull: false
    },
    level: {
        type: DataTypes.INTEGER.UNSIGNED,
        defaultValue: 1
    },
    experience: {
        type: DataTypes.INTEGER.UNSIGNED,
        defaultValue: 0
    },
    health: {
        type: DataTypes.INTEGER.UNSIGNED,
        defaultValue: 100
    },
    maxHealth: {
        type: DataTypes.INTEGER.UNSIGNED,
        defaultValue: 100,
        field: 'max_health'
    },
    skin: {
        type: DataTypes.STRING(60),
        defaultValue: 'hero0'
    },
    money: {
        type: DataTypes.INTEGER.UNSIGNED,
        defaultValue: 100
    },
    progress: {
        type: DataTypes.JSON,
        allowNull: false,
        defaultValue: {}
    },
    // Potenciadores temporales de objetos (Nexus_Inventory): { stat: { multiplier, until } }.
    activeEffects: {
        type: DataTypes.JSON,
        allowNull: true,
        field: 'active_effects'
    },
    currentMapId: {
        type: DataTypes.STRING(40),
        allowNull: false,
        defaultValue: 'santuario',
        field: 'current_map_id'
    },
    tileX: {
        type: DataTypes.INTEGER,
        defaultValue: 2,
        field: 'tile_x'
    },
    tileY: {
        type: DataTypes.INTEGER,
        defaultValue: 5,
        field: 'tile_y'
    }
});

module.exports = Player;
