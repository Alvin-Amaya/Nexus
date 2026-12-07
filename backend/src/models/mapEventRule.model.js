const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');
module.exports = sequelize.define('MapEventRule', {
  mapId: { type: DataTypes.STRING(40), primaryKey: true, field: 'map_id' },
  nothingWeight: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false, field: 'nothing_weight' },
  itemWeight: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false, field: 'item_weight' },
  creatureWeight: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false, field: 'creature_weight' }
});
