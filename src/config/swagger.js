const swaggerJsdoc = require('swagger-jsdoc');
module.exports = swaggerJsdoc({
  definition: { 
    openapi: '3.0.0', info: { title: 'nexus', version: '1.0.0', description: 'API de exploración, criaturas, portales, captura y combate.' },
    servers: [{ url: `http://localhost:${process.env.PORT || 3000}` }],
    components: { securitySchemes: { bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' } },
      schemas: { Error: { type: 'object', 
                          properties: { success: { type: 'boolean' }, message: { type: 'string' } } 
                        } } } },
  apis: ['./src/routes/*.js']
});
