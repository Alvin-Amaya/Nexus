const router=require('express').Router();const c=require('../controllers/controllers');const auth=require('../middlewares/auth.middleware');const {body}=require('express-validator');const validate=require('../middlewares/validate.middleware');
/** @swagger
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
/** @swagger
 * /api/health:
 *   get:
 *     tags: [Sistema]
 *     summary: Comprueba el estado de la API
 *     responses:
 *       200: { description: API disponible }
 * /api/auth/register:
 *   post:
 *     tags: [Autenticación]
 *     summary: Registra usuario y crea su personaje inicial
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [email, password, name]
 *             properties:
 *               email: { type: string, example: jugador@example.com }
 *               password: { type: string, format: password, example: ClaveSegura123 }
 *               name: { type: string, example: Player1 }
 *               skin: { type: string, example: hero0 }
 *     responses:
 *       201: { description: Usuario creado y token emitido }
 *       400: { description: Datos inválidos }
 * /api/auth/login:
 *   post:
 *     tags: [Autenticación]
 *     summary: Inicia sesión
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [email, password]
 *             properties:
 *               email: { type: string }
 *               password: { type: string }
 *     responses:
 *       200: { description: Token JWT }
 *       401: { description: Credenciales incorrectas }
 * /api/players/me:
 *   get:
 *     tags: [Jugador]
 *     security: [{ bearerAuth: [] }]
 *     summary: Obtiene estado del jugador, equipo, inventario y mapa actual
 *     responses:
 *       200: { description: Estado del jugador }
 * /api/players/me/move:
 *   post:
 *     tags: [Jugador]
 *     security: [{ bearerAuth: [] }]
 *     summary: Mueve al jugador una casilla; activa portales al pisarlos
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [tileX, tileY]
 *             properties:
 *               tileX: { type: integer, example: 3 }
 *               tileY: { type: integer, example: 5 }
 *     responses:
 *       200: { description: Posición actualizada }
 *       400: { description: Movimiento no permitido }
 * /api/world/maps:
 *   get:
 *     tags: [Mundo]
 *     security: [{ bearerAuth: [] }]
 *     summary: Lista mapas y señala cuáles están desbloqueados
 *     responses:
 *       200: { description: Lista de mapas }
 * /api/maps/{id}:
 *   get:
 *     tags: [Mundo]
 *     security: [{ bearerAuth: [] }]
 *     summary: Obtiene matriz, elementos y portales de un mapa desbloqueado
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200: { description: Datos del mapa }
 *       403: { description: Mapa bloqueado }
 * /api/exploration/explore:
 *   post:
 *     tags: [Exploración]
 *     security: [{ bearerAuth: [] }]
 *     summary: Explora la zona actual y genera un evento en el servidor
 *     responses:
 *       201: { description: Resultado probabilístico de exploración }
 * /api/encounters/{id}/capture:
 *   post:
 *     tags: [Exploración]
 *     security: [{ bearerAuth: [] }]
 *     summary: Intenta capturar una criatura usando un objeto del inventario
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: integer }
 *     requestBody:
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               itemCode: { type: string, example: capture_orb }
 *     responses:
 *       200: { description: Resultado del intento de captura }
 * /api/battles:
 *   post:
 *     tags: [Combate]
 *     security: [{ bearerAuth: [] }]
 *     summary: Inicia un combate con una criatura del equipo
 *     responses:
 *       201: { description: Combate iniciado }
 * /api/battles/{id}/actions:
 *   post:
 *     tags: [Combate]
 *     security: [{ bearerAuth: [] }]
 *     summary: Ejecuta ataque o defensa en el turno del jugador
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: integer }
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [action]
 *             properties:
 *               action: { type: string, enum: [attack, defend] }
 *     responses:
 *       200: { description: Estado actualizado del combate }
 * /api/inventory:
 *   get:
 *     tags: [Inventario]
 *     security: [{ bearerAuth: [] }]
 *     summary: Consulta inventario del jugador
 *     responses:
 *       200: { description: Objetos disponibles }
 * /api/integrations/creatures/{name}:
 *   get:
 *     tags: [Criaturas]
 *     security: [{ bearerAuth: [] }]
 *     summary: Consulta y adapta datos base desde PokeAPI
 *     parameters:
 *       - in: path
 *         name: name
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200: { description: Datos externos adaptados al modelo de la aplicación }
 */
router.get('/health',c.health);
router.post('/auth/register',[body('email').isEmail(),body('password').isLength({min:8}),body('name').isLength({min:3,max:40}),validate],c.register);
router.post('/auth/login',[body('email').isEmail(),body('password').notEmpty(),validate],c.login);
router.use(auth);
router.get('/players/me',c.me);
router.post('/players/me/move',[body('tileX').isInt(),body('tileY').isInt(),validate],c.move);
router.get('/players/me/history',c.history);
router.get('/world/maps',c.maps);
router.get('/maps/:id',c.map);
router.get('/world/portals',c.portals);
router.post('/world/portals/:id/activate',c.activatePortal);
router.post('/exploration/explore',c.explore);
router.get('/encounters/:id',c.encounter);
router.post('/encounters/:id/escape',c.escape);
router.post('/encounters/:id/capture',c.capture);
router.post('/battles',[body('encounterId').isInt(),body('creatureId').isInt(),validate],c.startBattle);
router.get('/battles/active',c.activeBattle);
router.post('/battles/:id/actions',[body('action').isIn(['attack','defend']),validate],c.battleAction);
router.get('/inventory',c.inventory);
router.post('/inventory/use',[body('itemCode').isString().notEmpty(),validate],c.useItem);
router.post('/inventory/buy',[body('itemCode').isString().notEmpty(),body('quantity').optional().isInt({min:1,max:99}),validate],c.shop);
router.patch('/creatures/:id/squad',[body('active').isBoolean(),validate],c.squad);
router.get('/creatures/catalog',c.creatures);
router.get('/integrations/creatures/:name',c.externalCreature);
router.get('/creatures/collection',c.creatureCollection);
router.post('/healing/restore',c.heal);
module.exports=router;
