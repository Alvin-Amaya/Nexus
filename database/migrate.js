require('dotenv').config();
const { sequelize } = require('../src/models');

(async () => { 
    try { 
        await sequelize.sync(); 
        console.log('Tablas creadas/verificadas sin alterar tablas existentes.'); 
        process.exit(0); 
    } catch (e) { 
        console.error(e); process.exit(1); 
    } })();
