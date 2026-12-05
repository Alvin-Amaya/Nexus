require('dotenv').config();
const { sequelize } = require('../src/models');
(async () => {
  try {
    await sequelize.authenticate();
    await sequelize.sync();
    const qi = sequelize.getQueryInterface();
    const columns = await qi.describeTable('Player');
    if (!columns.progress) {
      await sequelize.query("ALTER TABLE `Player` ADD COLUMN `progress` JSON NULL");
      await sequelize.query("UPDATE `Player` SET `progress` = JSON_OBJECT() WHERE `progress` IS NULL");
      await sequelize.query("ALTER TABLE `Player` MODIFY `progress` JSON NOT NULL");
    }
    console.log('Migración completada: tablas, reglas de exploración y progreso verificados.');
    await sequelize.close();
  } catch (error) {
    console.error(error); process.exitCode = 1;
  }
})();
