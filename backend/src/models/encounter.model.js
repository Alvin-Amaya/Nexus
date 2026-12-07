
const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const Encounter = sequelize.define('Encounter', {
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
    mapId: {
        type: DataTypes.STRING(40),
        allowNull: false,
        field: 'map_id'
    },
    speciesId: {
        type: DataTypes.INTEGER.UNSIGNED,
        allowNull: false,
        field: 'species_id'
    },
    level: {
        type: DataTypes.INTEGER.UNSIGNED,
        allowNull: false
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
    // Enemigos elegidos por el servidor: [{ speciesId, level }]. El primero es el principal.
    group: {
        type: DataTypes.JSON,
        allowNull: true
    },
    status: {
        type: DataTypes.ENUM(
            'active',
            'captured',
            'defeated',
            'escaped',
            'expired'
        ),
        defaultValue: 'active'
    },
    expiresAt: {
        type: DataTypes.DATE,
        allowNull: false,
        field: 'expires_at'
    }
});

module.exports = Encounter;
