const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');
module.exports = sequelize.define('MapSpawnRule', {
  id: { type: DataTypes.INTEGER.UNSIGNED, primaryKey: true, autoIncrement: true },
  mapId: { type: DataTypes.STRING(40), allowNull: false, field: 'map_id' },
  speciesId: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false, field: 'species_id' },
  weight: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
  rare: { type: DataTypes.BOOLEAN, defaultValue: false }
}, { indexes: [{ unique: true, fields: ['map_id', 'species_id'] }] });
