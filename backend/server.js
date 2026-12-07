require('dotenv').config();
const app = require('./src/app');
const sequelize = require('./src/config/database');
const PORT = Number(process.env.PORT) || 3000;

if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32 || /replace|reemplaza|cambia/i.test(process.env.JWT_SECRET)) {
  console.error('JWT_SECRET debe configurarse con al menos 32 caracteres en el archivo .env.');
  process.exit(1);
}(
  async () => {
  try {
    await sequelize.authenticate();
    console.log('MySQL conectado correctamente.');
    app.listen(PORT, () => console.log(`Nexus escuchando en http://localhost:${PORT}
Swagger: http://localhost:${PORT}/api-docs`));
  } catch (error) {
    console.error('No fue posible iniciar el servidor:', error.message);
    process.exit(1);
  }
})();
