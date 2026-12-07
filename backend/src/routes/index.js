
const router = require('express').Router();

const auth = require('../middlewares/auth.middleware');

// Importar módulos de rutas
const systemRoutes = require('./system.routes');
const authRoutes = require('./auth.routes');
const playerRoutes = require('./player.routes');
const worldRoutes = require('./world.routes');
const explorationRoutes = require('./exploration.routes');
const captureRoutes = require('./capture.routes');
const battleRoutes = require('./battle.routes');
const inventoryRoutes = require('./inventory.routes');
const creatureRoutes = require('./creature.routes');

// Swagger
/**
 * @swagger
 * tags:
 *   - name: Sistema
 *   - name: Autenticación
 *   - name: Jugador
 *   - name: Mundo
 *   - name: Exploración
 *   - name: Combate
 *   - name: Inventario
 *   - name: Criaturas
 */

// Rutas públicas
router.use(systemRoutes);
router.use(authRoutes);

// Rutas protegidas
router.use(auth);

router.use(playerRoutes);
router.use(worldRoutes);
router.use(explorationRoutes);
router.use(captureRoutes);
router.use(battleRoutes);
router.use(inventoryRoutes);
router.use(creatureRoutes);

module.exports = router;
