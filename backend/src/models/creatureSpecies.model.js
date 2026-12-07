
const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const CreatureSpecies = sequelize.define('CreatureSpecies', {
    id: {
        type: DataTypes.INTEGER.UNSIGNED,
        primaryKey: true,
        autoIncrement: true
    },
    name: {
        type: DataTypes.STRING(80),
        allowNull: false,
        unique: true
    },
    type: {
        type: DataTypes.STRING(40),
        allowNull: false
    },
    description: DataTypes.TEXT,
    baseHealth: {
        type: DataTypes.INTEGER.UNSIGNED,
        allowNull: false
    },
    baseAttack: {
        type: DataTypes.INTEGER.UNSIGNED,
        allowNull: false
    },
    baseDefense: {
        type: DataTypes.INTEGER.UNSIGNED,
        allowNull: false
    },
    image: DataTypes.STRING(500),
    // Integración Nexus_Creatures / Nexus_Inventory. Todos opcionales: las especies
    // heredadas siguen funcionando con los valores nulos/por defecto.
    code: {
        type: DataTypes.STRING(40),
        allowNull: true,
        unique: true
    },
    role: {
        type: DataTypes.STRING(20),
        allowNull: false,
        defaultValue: 'common'
    },
    kind: {
        type: DataTypes.STRING(20),
        allowNull: false,
        defaultValue: 'especie'
    },
    model: {
        type: DataTypes.STRING(40),
        allowNull: true
    },
    types: {
        type: DataTypes.JSON,
        allowNull: true
    },
    captureRate: {
        type: DataTypes.FLOAT,
        allowNull: true
    },
    capturable: {
        type: DataTypes.BOOLEAN,
        allowNull: false,
        defaultValue: true
    },
    sprite: {
        type: DataTypes.JSON,
        allowNull: true
    },
    animation: {
        type: DataTypes.STRING(500),
        allowNull: true
    },
    realtimeStats: {
        type: DataTypes.JSON,
        allowNull: true
    },
    lootTable: {
        type: DataTypes.JSON,
        allowNull: true
    },
    zones: {
        type: DataTypes.JSON,
        allowNull: true
    }
});

module.exports = CreatureSpecies;
