
const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const PlayerCreature = sequelize.define('PlayerCreature', {
    id: {
        type: DataTypes.INTEGER.UNSIGNED,
        primaryKey: true,
        autoIncrement: true
    },
    playerId: {
        type: DataTypes.INTEGER.UNSIGNED,
        allowNull: false,
        field: 'player_id'
    },
    speciesId: {
        type: DataTypes.INTEGER.UNSIGNED,
        allowNull: false,
        field: 'species_id'
    },
    nickname: DataTypes.STRING(80),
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
        allowNull: false
    },
    maxHealth: {
        type: DataTypes.INTEGER.UNSIGNED,
        allowNull: false,
        field: 'max_health'
    },
    attack: {
        type: DataTypes.INTEGER.UNSIGNED,
        allowNull: false
    },
    defense: {
        type: DataTypes.INTEGER.UNSIGNED,
        allowNull: false
    },
    inSquad: {
        type: DataTypes.BOOLEAN,
        defaultValue: false,
        field: 'in_squad'
    },
    // Muerte permanente (lore): una criatura muerta no se cura, no combate y deja libre su sitio.
    isDead: {
        type: DataTypes.BOOLEAN,
        allowNull: false,
        defaultValue: false,
        field: 'is_dead'
    },
    diedAt: {
        type: DataTypes.DATE,
        allowNull: true,
        field: 'died_at'
    },
    capturedAt: {
        type: DataTypes.DATE,
        defaultValue: DataTypes.NOW,
        field: 'captured_at'
    }
});

module.exports = PlayerCreature;
