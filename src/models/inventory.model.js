
const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const Inventory = sequelize.define('Inventory', {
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
    itemId: {
        type: DataTypes.INTEGER.UNSIGNED,
        allowNull: false,
        field: 'item_id'
    },
    quantity: {
        type: DataTypes.INTEGER.UNSIGNED,
        defaultValue: 0
    }
}, {
    indexes: [
        {
            unique: true,
            fields: ['player_id', 'item_id']
        }
    ]
});

module.exports = Inventory;
