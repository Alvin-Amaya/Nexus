
const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const Battle = sequelize.define('Battle', {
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
    encounterId: {
        type: DataTypes.INTEGER.UNSIGNED,
        allowNull: false,
        field: 'encounter_id'
    },
    playerCreatureId: {
        type: DataTypes.INTEGER.UNSIGNED,
        allowNull: false,
        field: 'player_creature_id'
    },
    playerHealth: {
        type: DataTypes.INTEGER.UNSIGNED,
        allowNull: false,
        field: 'player_health'
    },
    enemyHealth: {
        type: DataTypes.INTEGER.UNSIGNED,
        allowNull: false,
        field: 'enemy_health'
    },
    // Estado completo del combate por turnos (participantes, orden y turno actual).
    state: {
        type: DataTypes.JSON,
        allowNull: true
    },
    // Maná del combate (lore: comando Magia).
    mana: {
        type: DataTypes.INTEGER.UNSIGNED,
        allowNull: false,
        defaultValue: 0
    },
    turn: {
        type: DataTypes.ENUM('player', 'enemy', 'finished'),
        defaultValue: 'player'
    },
    status: {
        type: DataTypes.ENUM('active', 'won', 'lost', 'escaped'),
        defaultValue: 'active'
    },
    log: {
        type: DataTypes.JSON,
        defaultValue: []
    }
});

module.exports = Battle;
