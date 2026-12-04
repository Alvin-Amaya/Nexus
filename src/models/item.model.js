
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
    }
});

module.exports = Item;
