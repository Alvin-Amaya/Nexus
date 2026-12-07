const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

// Jefes derrotados por cada jugador. La restricción única (jugador, jefe) impide
// duplicar la recompensa: la llave solo se entrega al insertar la fila.
const PlayerBossProgress = sequelize.define('PlayerBossProgress', {
    id: { type: DataTypes.INTEGER.UNSIGNED, primaryKey: true, autoIncrement: true },
    playerId: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false, field: 'player_id' },
    bossCode: { type: DataTypes.STRING(40), allowNull: false, field: 'boss_code' },
    keyCode: { type: DataTypes.STRING(60), allowNull: true, field: 'key_code' },
    defeatedAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW, field: 'defeated_at' }
}, {
    indexes: [{ unique: true, fields: ['player_id', 'boss_code'] }]
});

module.exports = PlayerBossProgress;
