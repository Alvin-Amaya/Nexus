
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
    image: DataTypes.STRING(500)
});

module.exports = CreatureSpecies;
