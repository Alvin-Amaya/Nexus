
const { Sequelize } = require('sequelize');

const sequelize = new Sequelize(
  process.env.DB_NAME,
  process.env.DB_USER,
  process.env.DB_PASSWORD,
  {
    host: process.env.DB_HOST || 'localhost',
    port: Number(process.env.DB_PORT) || 3306,
    dialect: 'mysql',

    dialectOptions: {
      connectAttributes: {
        program_name: 'GameHub RPG Backend'
      },
      ssl: false,
      // Permite recuperar la clave RSA de MySQL
      // Úsalo solamente en desarrollo local.
      allowPublicKeyRetrieval: true
    },

    logging: false,
    timezone: '+00:00',

    pool: {
      max: 10,
      min: 0,
      acquire: 30000,
      idle: 10000
    },

    define: {
      underscored: true,
      freezeTableName: true
    }
  }
);

module.exports = sequelize;
