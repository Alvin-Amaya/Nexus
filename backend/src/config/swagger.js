const server = `http://localhost:${process.env.PORT || 3000}/api`;
const bearer = [{ bearerAuth: [] }];
const operation = (summary, tags, method, body, security = true) => ({
  summary, tags, ...(security ? { security: bearer } : {}),
  ...(body ? { requestBody: { required: true, content: { 'application/json': { schema: body } } } } : {}),
  responses: {
    '200': { description: 'Operación realizada correctamente.' },
    '201': { description: 'Recurso creado correctamente.' },
    '400': { description: 'Solicitud o datos inválidos.' },
    '401': { description: 'No autenticado.' },
    '403': { description: 'Acción no permitida o requisito no cumplido.' },
    '404': { description: 'Recurso no encontrado.' },
    '409': { description: 'Conflicto con el estado actual.' },
    '500': { description: 'Error interno del servidor.' }
  }
});
const json = properties => ({ type: 'object', properties, required: Object.keys(properties) });
const paths = {
  '/health': { get: operation('Comprobar estado del servicio', ['Sistema'], 'get', null, false) },
  '/auth/register': { post: operation('Registrar usuario y crear personaje', ['Autenticación'], 'post', { type: 'object', required: ['email', 'password', 'name'], properties: { email: { type: 'string', format: 'email' }, password: { type: 'string', minLength: 8 }, name: { type: 'string', minLength: 3, maxLength: 40 }, skin: { type: 'string', maxLength: 60 } } }, false) },
  '/auth/login': { post: operation('Iniciar sesión y obtener JWT', ['Autenticación'], 'post', json({ email: { type: 'string', format: 'email' }, password: { type: 'string' } }), false) },
  '/players/me': { get: operation('Consultar personaje, equipo, inventario y mapa', ['Jugador']) },
  '/players/me/move': { post: operation('Moverse una casilla o cruzar un portal', ['Jugador'], 'post', json({ tileX: { type: 'integer' }, tileY: { type: 'integer' } })) },
  '/players/me/history': { get: operation('Consultar historial de eventos', ['Jugador']) },
  '/world/maps': { get: operation('Listar mapas y estado de desbloqueo', ['Mundo']) },
  '/maps/{id}': { get: { ...operation('Consultar mapa desbloqueado', ['Mundo']), parameters: [{ in: 'path', name: 'id', required: true, schema: { type: 'string' } }] } },
  '/world/portals': { get: operation('Listar portales de la zona actual', ['Mundo']) },
  '/world/portals/{id}/activate': { post: { ...operation('Activar portal desde su casilla', ['Mundo']), parameters: [{ in: 'path', name: 'id', required: true, schema: { type: 'string' } }] } },
  '/exploration/explore': { post: operation('Explorar y resolver un evento probabilístico', ['Exploración']) },
  '/encounters/{id}': { get: { ...operation('Consultar encuentro propio', ['Encuentros']), parameters: [{ in: 'path', name: 'id', required: true, schema: { type: 'integer' } }] } },
  '/encounters/{id}/capture': { post: { ...operation('Intentar capturar criatura', ['Captura'], 'post', { type: 'object', properties: { itemCode: { type: 'string', example: 'capture_orb' } } }), parameters: [{ in: 'path', name: 'id', required: true, schema: { type: 'integer' } }] } },
  '/encounters/{id}/escape': { post: { ...operation('Escapar de encuentro', ['Encuentros']), parameters: [{ in: 'path', name: 'id', required: true, schema: { type: 'integer' } }] } },
  '/battles': { post: operation('Iniciar combate', ['Combate'], 'post', json({ encounterId: { type: 'integer' }, creatureId: { type: 'integer' } })) },
  '/battles/active': { get: operation('Consultar combate activo', ['Combate']) },
  '/battles/{id}/actions': { post: { ...operation('Ejecutar ataque, defensa o huida', ['Combate'], 'post', json({ action: { type: 'string', enum: ['attack', 'defend', 'flee'] } })), parameters: [{ in: 'path', name: 'id', required: true, schema: { type: 'integer' } }] } },
  '/creatures/catalog': { get: operation('Consultar catálogo de especies', ['Criaturas']) },
  '/creatures/collection': { get: operation('Consultar colección del jugador', ['Criaturas']) },
  '/creatures/{id}/squad': { patch: { ...operation('Agregar o retirar criatura del equipo', ['Criaturas'], 'patch', json({ active: { type: 'boolean' } })), parameters: [{ in: 'path', name: 'id', required: true, schema: { type: 'integer' } }] } },
  '/creatures/{id}/nickname': { patch: { ...operation('Asignar o quitar apodo', ['Criaturas'], 'patch', json({ nickname: { type: 'string', nullable: true, maxLength: 80 } })), parameters: [{ in: 'path', name: 'id', required: true, schema: { type: 'integer' } }] } },
  '/creatures/{id}': { delete: { ...operation('Liberar criatura fuera del equipo', ['Criaturas']), parameters: [{ in: 'path', name: 'id', required: true, schema: { type: 'integer' } }] } },
  '/integrations/creatures/{name}': { get: { ...operation('Consultar datos adaptados de PokeAPI', ['Integración externa']), parameters: [{ in: 'path', name: 'name', required: true, schema: { type: 'string' } }] } },
  '/inventory': { get: operation('Consultar inventario', ['Inventario']) },
  '/inventory/use': { post: operation('Usar objeto (curación, revivir, estados, potenciadores, Piedra de Retorno)', ['Inventario'], 'post', { type: 'object', required: ['itemCode'], properties: { itemCode: { type: 'string' }, creatureId: { type: 'integer' }, statuses: { type: 'array', items: { type: 'string', enum: ['poison', 'burn', 'freeze', 'slow'] } } } }) },
  '/inventory/buy': { post: operation('Comprar objetos en una localidad', ['Inventario'], 'post', { type: 'object', required: ['itemCode'], properties: { itemCode: { type: 'string' }, quantity: { type: 'integer', minimum: 1, maximum: 99 } } }) },
  '/healing/restore': { post: operation('Recuperar salud en una localidad', ['Curación']) },
  '/inventory/discard': { post: operation('Tirar objetos (no admite objetos de misión)', ['Inventario'], 'post', { type: 'object', required: ['itemCode'], properties: { itemCode: { type: 'string' }, quantity: { type: 'integer', minimum: 1, maximum: 99 } } }) },
  '/items/catalog': { get: operation('Catálogo de objetos, categorías y rarezas', ['Inventario']) },
  '/exploration/encounters': { post: operation('Enfrentarse a una criatura visible en el mapa', ['Exploración'], 'post', json({ speciesCode: { type: 'string', example: 'ignis' } })) }
};
module.exports = {
  openapi: '3.0.0',
  info: { title: 'Nexus API', version: '1.1.0', description: 'API REST para exploración, captura, combate por turnos, inventario, progresión y persistencia.' },
  servers: [{ url: server }],
  components: { securitySchemes: { bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' } } },
  paths
};
