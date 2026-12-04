
## Autenticación
Registra un usuario con `POST /api/auth/register` y usa el token devuelto como `Authorization: Bearer TOKEN` en las rutas protegidas.

## Flujo inicial
1. `POST /api/auth/register` con `{ "email":"jugador@example.com", "password":"ClaveSegura123", "name":"Player1" }`.
2. `GET /api/players/me` para obtener estado y mapa.
3. `POST /api/exploration/explore` para explorar.
4. Si aparece criatura, usa `POST /api/encounters/{id}/capture` o inicia combate con `POST /api/battles`.
5. Para moverte, `POST /api/players/me/move` con `{ "tileX": 3, "tileY": 5 }`.

## Endpoints
- Auth: `POST /auth/register`, `POST /auth/login`
- Player: `GET /players/me`, `POST /players/me/move`, `GET /players/me/history`
- World: `GET /world/maps`, `GET /maps/:id`, `GET /world/portals`, `POST /world/portals/:id/activate`
- Exploration: `POST /exploration/explore`
- Encounters: `GET /encounters/:id`, `POST /encounters/:id/capture`, `POST /encounters/:id/escape`
- Battles: `POST /battles`, `GET /battles/active`, `POST /battles/:id/actions`
- Creatures: `GET /creatures/catalog`, `GET /creatures/collection`, `PATCH /creatures/:id/squad`
- Inventory: `GET /inventory`, `POST /inventory/use`, `POST /inventory/buy`
- Healing: `POST /healing/restore`
- Integración externa: `GET /integrations/creatures/:name` (consulta PokeAPI y adapta los datos)

## Notas técnicas
- Las tablas se crean con Sequelize `sync()` sin `alter`; no se modifican automáticamente tablas existentes.
- Las acciones y las recompensas se calculan en el backend.
- Las rutas de juego requieren JWT.
- El equipo activo está limitado a seis criaturas.
- Los portales comprueban nivel mínimo y registran el mapa de destino como desbloqueado.
- La matriz utiliza `1` como obstáculo y cualquier otro valor como casilla transitable. Los recursos visuales son URLs entregadas al Front-End.
