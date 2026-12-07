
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
    },
    // Integración de mapas Tiled (Nexus-master Mapas).
    // format 'matrix' = mapa heredado (mapMatrix + background); 'tiled' = JSON de Tiled.
    // En los mapas Tiled, mapMatrix contiene la matriz de colisión derivada de las
    // tiles con la propiedad `solid`, para que la validación de movimiento no cambie.
    format: {
        type: DataTypes.STRING(16),
        allowNull: false,
        defaultValue: 'matrix'
    },
    tiledUrl: {
        type: DataTypes.STRING(500),
        allowNull: true,
        field: 'tiled_url'
    },
    tileSize: {
        type: DataTypes.INTEGER.UNSIGNED,
        allowNull: true,
        field: 'tile_size'
    },
    // Tienda y curación disponibles (antes una lista fija en inventory.service).
    hasServices: {
        type: DataTypes.BOOLEAN,
        allowNull: false,
        defaultValue: false,
        field: 'has_services'
    }
});

module.exports = GameMap;
