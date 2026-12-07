
const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const Item = sequelize.define('Item', {
    id: {
        type: DataTypes.INTEGER.UNSIGNED,
        primaryKey: true,
        autoIncrement: true
    },
    code: {
        type: DataTypes.STRING(40),
        allowNull: false,
        unique: true
    },
    name: {
        type: DataTypes.STRING(80),
        allowNull: false
    },
    description: DataTypes.TEXT,
    type: {
        type: DataTypes.ENUM('capture', 'healing', 'misc'),
        allowNull: false
    },
    power: {
        type: DataTypes.INTEGER.UNSIGNED,
        defaultValue: 0
    },
    price: {
        type: DataTypes.INTEGER.UNSIGNED,
        defaultValue: 0
    },
    // Integración Nexus_Inventory. `type` se conserva (capture/healing/misc) para
    // la lógica existente; `category` es la categoría del catálogo del inventario.
    category: {
        type: DataTypes.STRING(20),
        allowNull: true
    },
    rarity: {
        type: DataTypes.STRING(20),
        allowNull: true
    },
    stackMax: {
        type: DataTypes.INTEGER.UNSIGNED,
        allowNull: false,
        defaultValue: 99
    },
    icon: {
        type: DataTypes.STRING(500),
        allowNull: true
    },
    effect: {
        type: DataTypes.JSON,
        allowNull: true
    },
    captureProfile: {
        type: DataTypes.JSON,
        allowNull: true
    },
    usable: {
        type: DataTypes.BOOLEAN,
        allowNull: false,
        defaultValue: true
    },
    droppable: {
        type: DataTypes.BOOLEAN,
        allowNull: false,
        defaultValue: true
    },
    purchasable: {
        type: DataTypes.BOOLEAN,
        allowNull: false,
        defaultValue: true
    },
    sortOrder: {
        type: DataTypes.INTEGER.UNSIGNED,
        allowNull: false,
        defaultValue: 0
    }
});

module.exports = Item;
