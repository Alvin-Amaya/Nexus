# Nexus RPG — Backend

API REST para un RPG web de exploración, captura y combate por turnos. Este entregable contiene únicamente el backend: Node.js, Express, Sequelize y MySQL.

## Requisitos

- Node.js 18 o superior (se utiliza `fetch` nativo para PokeAPI).
- MySQL 8 o compatible con JSON.
- npm.

## Instalación

1. Crea una base de datos vacía, por ejemplo:

```sql
CREATE DATABASE nexus_rpg CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

2. Copia `.env.example` a `.env` y configura la conexión. Genera un secreto JWT propio; en PowerShell puedes usar:

```powershell
[Convert]::ToBase64String((1..48 | ForEach-Object { Get-Random -Maximum 256 }))
```

En Git Bash/Linux/macOS:

```bash
openssl rand -base64 48
```

No compartas ni entregues el `.env` real.

3. Instala dependencias y crea tablas/datos:

```bash
npm install
npm run db:migrate
npm run db:seed
```

También puedes ejecutar `npm run db:setup` para ejecutar ambos pasos.

4. Inicia el servidor:

```bash
npm start
```

- API: `http://localhost:3004/api`
- Swagger: `http://localhost:3004/api-docs`
- Health: `http://localhost:3004/api/health`

## Migración desde una base anterior

`npm run db:migrate` crea las tablas nuevas `MapEventRule` y `MapSpawnRule` y agrega `Player.progress` si todavía no existe. El seed es idempotente: agrega mapas, portales, probabilidades y apariciones que falten sin borrar los datos de jugadores.

## Autenticación

Registra o inicia sesión y envía el token en cada ruta protegida:

```http
Authorization: Bearer TU_TOKEN
Content-Type: application/json
```

El identificador del jugador se obtiene del JWT; no se acepta `playerId` o `userId` del cliente para seleccionar propietario.

## Mundo y reglas

El seed incluye cuatro localidades principales (Pueblo Inicial, Pueblo Norte, Aldea del Lago y Puerto Bruma) y cinco zonas/rutas explorables (Ruta 01, Bosque Antiguo, Lago Esmeralda, Cueva Rocosa y Ruta 02). El catálogo contiene 20 especies. Las probabilidades de evento se guardan en `MapEventRule` y las apariciones ponderadas por zona, incluyendo especies raras, en `MapSpawnRule`.

La tienda y la curación están disponibles únicamente en localidades principales. Los portales y los mapas validan nivel mínimo; `requiredFlag` se contrasta con el objeto JSON `Player.progress`.

## Rutas

Todas las rutas están bajo `/api`.

| Método | Ruta | Autenticación | Uso |
|---|---|---:|---|
| GET | `/health` | No | Estado del servicio |
| POST | `/auth/register` | No | Registro y creación inicial |
| POST | `/auth/login` | No | Inicio de sesión |
| GET | `/players/me` | Sí | Estado del jugador |
| POST | `/players/me/move` | Sí | Movimiento/portal |
| GET | `/players/me/history` | Sí | Historial |
| GET | `/world/maps` | Sí | Mapas y desbloqueos |
| GET | `/maps/:id` | Sí | Datos de un mapa desbloqueado |
| GET | `/world/portals` | Sí | Portales de la zona actual |
| POST | `/world/portals/:id/activate` | Sí | Activar portal estando sobre él |
| POST | `/exploration/explore` | Sí | Explorar |
| GET | `/encounters/:id` | Sí | Consultar encuentro propio |
| POST | `/encounters/:id/capture` | Sí | Intentar captura |
| POST | `/encounters/:id/escape` | Sí | Escapar de encuentro |
| POST | `/battles` | Sí | Iniciar combate |
| GET | `/battles/active` | Sí | Consultar combate activo |
| POST | `/battles/:id/actions` | Sí | `attack`, `defend` o `flee` |
| GET | `/creatures/catalog` | Sí | Catálogo de especies |
| GET | `/creatures/collection` | Sí | Colección propia |
| PATCH | `/creatures/:id/squad` | Sí | Activar/desactivar en equipo |
| PATCH | `/creatures/:id/nickname` | Sí | Renombrar criatura |
| DELETE | `/creatures/:id` | Sí | Liberar criatura fuera del equipo |
| GET | `/integrations/creatures/:name` | Sí | Consulta adaptada de PokeAPI |
| GET | `/inventory` | Sí | Inventario propio |
| POST | `/inventory/use` | Sí | Usar objeto de curación |
| POST | `/inventory/buy` | Sí | Comprar en localidad |
| POST | `/healing/restore` | Sí | Curar equipo en localidad |

## Consideraciones

- El combate resuelve la respuesta enemiga dentro de la misma petición del jugador; cada petición representa un turno completo. El backend comprueba que el combate siga activo, el encuentro no haya expirado y el turno sea `player`.
- Las recompensas de victoria incluyen experiencia y monedas. La captura también entrega una pequeña recompensa monetaria.
- El máximo de equipo es seis criaturas.
- Los endpoints de CRUD de criaturas operan únicamente sobre criaturas del jugador autenticado.
- El backend no contiene endpoints para que el cliente asigne directamente dinero, experiencia, nivel o progreso.
- Los registros de peticiones y errores se emiten como JSON estructurado a stdout/stderr.

## Pruebas

Consulta `PRUEBAS_BACKEND.md` para la secuencia de verificación requisito por requisito, con rutas, cuerpos JSON y pruebas negativas de seguridad.
