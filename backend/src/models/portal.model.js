
const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const Portal = sequelize.define('Portal', {
    id: {
        type: DataTypes.STRING(50),
        primaryKey: true
    },
    sourceMapId: {
        type: DataTypes.STRING(40),
        allowNull: false,
        field: 'source_map_id'
    },
    tileX: {
        type: DataTypes.INTEGER,
        allowNull: false,
        field: 'tile_x'
    },
    tileY: {
        type: DataTypes.INTEGER,
        allowNull: false,
        field: 'tile_y'
    },
    destinationMapId: {
        type: DataTypes.STRING(40),
        allowNull: false,
        field: 'destination_map_id'
    },
    destinationX: {
        type: DataTypes.INTEGER,
        allowNull: false,
        field: 'destination_x'
    },
    destinationY: {
        type: DataTypes.INTEGER,
        allowNull: false,
        field: 'destination_y'
    },
    requiredLevel: {
        type: DataTypes.INTEGER.UNSIGNED,
        defaultValue: 1,
        field: 'required_level'
    },
    // Energía necesaria para abrir el portal por primera vez (lore). 0 = sin coste.
    energyCost: {
        type: DataTypes.INTEGER.UNSIGNED,
        allowNull: false,
        defaultValue: 0,
        field: 'energy_cost'
    },
    requiredFlag: {
        type: DataTypes.STRING(80),
        allowNull: true,
        field: 'required_flag'
    },
    label: {
        type: DataTypes.STRING(80),
        defaultValue: 'Portal'
    }
});

module.exports = Portal;
