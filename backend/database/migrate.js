require('dotenv').config();
const { DataTypes } = require('sequelize');
const { sequelize } = require('../src/models');

// Columnas añadidas por la integración (mapas Tiled, criaturas e inventario).
// sequelize.sync() solo crea tablas nuevas; en una base existente estas columnas
// se agregan aquí sin tocar los datos.
const NEW_COLUMNS = {
  GameMap: {
    format: { type: DataTypes.STRING(16), allowNull: false, defaultValue: 'matrix' },
    tiled_url: { type: DataTypes.STRING(500), allowNull: true },
    tile_size: { type: DataTypes.INTEGER.UNSIGNED, allowNull: true },
    has_services: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false }
  },
  PlayerCreature: {
    is_dead: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
    died_at: { type: DataTypes.DATE, allowNull: true }
  },
  Encounter: {
    group: { type: DataTypes.JSON, allowNull: true }
  },
  Portal: {
    energy_cost: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false, defaultValue: 0 }
  },
  Battle: {
    state: { type: DataTypes.JSON, allowNull: true },
    mana: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false, defaultValue: 0 }
  },
  CreatureSpecies: {
    code: { type: DataTypes.STRING(40), allowNull: true, unique: true },
    role: { type: DataTypes.STRING(20), allowNull: false, defaultValue: 'common' },
    kind: { type: DataTypes.STRING(20), allowNull: false, defaultValue: 'especie' },
    model: { type: DataTypes.STRING(40), allowNull: true },
    types: { type: DataTypes.JSON, allowNull: true },
    capture_rate: { type: DataTypes.FLOAT, allowNull: true },
    capturable: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true },
    sprite: { type: DataTypes.JSON, allowNull: true },
    animation: { type: DataTypes.STRING(500), allowNull: true },
    realtime_stats: { type: DataTypes.JSON, allowNull: true },
    loot_table: { type: DataTypes.JSON, allowNull: true },
    zones: { type: DataTypes.JSON, allowNull: true }
  },
  Item: {
    category: { type: DataTypes.STRING(20), allowNull: true },
    rarity: { type: DataTypes.STRING(20), allowNull: true },
    stack_max: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false, defaultValue: 99 },
    icon: { type: DataTypes.STRING(500), allowNull: true },
    effect: { type: DataTypes.JSON, allowNull: true },
    capture_profile: { type: DataTypes.JSON, allowNull: true },
    usable: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true },
    droppable: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true },
    purchasable: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true },
    sort_order: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false, defaultValue: 0 }
  },
  Player: {
    active_effects: { type: DataTypes.JSON, allowNull: true }
  }
};

async function ensureColumns(qi) {
  const added = [];
  for (const [table, columns] of Object.entries(NEW_COLUMNS)) {
    const current = await qi.describeTable(table);
    for (const [column, definition] of Object.entries(columns)) {
      if (!current[column]) {
        await qi.addColumn(table, column, definition);
        added.push(`${table}.${column}`);
      }
    }
  }
  return added;
}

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
    const added = await ensureColumns(qi);
    // Las localidades con tienda/curación eran una lista fija en inventory.service
    // (map01, map06, map07, map08); ahora es la columna has_services.
    await sequelize.query("UPDATE `GameMap` SET `has_services` = 1 WHERE `id` IN ('map06','map07','map08')");
    // Los mapas heredados apuntaban a <ASSET_BASE_URL>/src/assets/*.png, ruta que no existe
    // en Nexus-ui (las imágenes están en public/assets). Se corrige solo esa ruta.
    await sequelize.query("UPDATE `GameMap` SET `background` = '/assets/background.png' WHERE `background` LIKE '%/src/assets/background.png'");
    await sequelize.query("UPDATE `GameMap` SET `elements` = CAST(REGEXP_REPLACE(CAST(`elements` AS CHAR), 'https?://[^\"]*/src/assets/', '/assets/') AS JSON) WHERE CAST(`elements` AS CHAR) LIKE '%/src/assets/%'");
    console.log(`Migración completada: tablas, reglas de exploración y progreso verificados.${added.length ? ` Columnas añadidas: ${added.join(', ')}.` : ''}`);
    await sequelize.close();
  } catch (error) {
    console.error(error); process.exitCode = 1;
  }
})();
