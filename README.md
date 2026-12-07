# Nexus RPG (proyecto integrado)

Este proyecto une los cinco paquetes originales en un solo juego que funciona:

| Carpeta | Origen | Papel |
|---|---|---|
| `backend/` | Nexus-backend | API REST (Express, Sequelize, MySQL, JWT). Es la fuente de verdad de jugador, mapas, encuentros, combate, captura, inventario y tienda. |
| `frontend/` | Nexus-ui | Interfaz oficial (React 19, Vite, Canvas). Se mantienen su GUI, su HUD, sus menús y su motor gráfico. |
| `frontend/public/data/` y `frontend/public/assets/tilesets/` | Nexus-master (Mapas) | Los 5 mapas de Tiled y sus tilesets, sin modificar. |
| `frontend/src/creatures/` y `frontend/public/assets/creatures/` | Nexus_Creatures | Las 25 criaturas en tiempo real (IA, sprites y animaciones). |
| `frontend/src/inventory/` y `frontend/public/assets/items/` | Nexus_Inventory | Etiquetas, descripciones e iconos de los 46 objetos. Los datos del catálogo viven en la base de datos. |

Los cambios realizados se detallan en [INTEGRACION.md](INTEGRACION.md). Las licencias de los recursos gráficos están en [ASSETS_LICENSES.md](ASSETS_LICENSES.md), y los README originales de cada paquete en `docs/`.

## Requisitos

- Node.js 18 o superior (probado con Node 22) y npm.
- MySQL 8 (probado con MySQL 8.0.46).

## 1. Base de datos

Crea la base y un usuario (o usa `root`):

```sql
CREATE DATABASE nexus_rpg CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE USER 'nexus'@'localhost' IDENTIFIED BY 'cambia_esta_clave';
GRANT ALL PRIVILEGES ON nexus_rpg.* TO 'nexus'@'localhost';
```

## 2. Backend

```bash
cd backend
cp .env.example .env      # edita DB_USER, DB_PASSWORD y pon un JWT_SECRET propio
npm install
npm run db:setup          # migración + datos (idempotente, se puede repetir)
npm start                 # http://localhost:3004  (Swagger en /api-docs)
```

`npm run db:setup` también actualiza una base creada con el backend original: añade las columnas nuevas sin borrar jugadores.

El backend lee los JSON de Tiled desde `../frontend/public/data` para calcular colisiones y puntos de aparición. Si separas las carpetas, indica la ruta con `GAME_DATA_DIR` en `.env`.

## 3. Frontend

```bash
cd frontend
npm install
npm run dev               # http://localhost:5173
```

En desarrollo, Vite redirige `/api` al backend en `http://localhost:3004`. Para usar otra dirección, define `VITE_BACKEND_URL` (proxy de desarrollo) o `VITE_API_URL` (URL completa de la API, por ejemplo en producción).

Para producción: `npm run build` y sirve `frontend/dist/` con cualquier servidor estático. Configura `VITE_API_URL` y añade el origen del frontend a `FRONTEND_URL` en el `.env` del backend.

## Cuenta de demostración (para presentaciones)

Con la base ya cargada (`npm run db:setup`), ejecuta en `backend/`:

```bash
npm run seed:demo             # todo abierto, jefes SIN derrotar (para mostrar los combates)
npm run seed:demo -- --keys   # además con las 4 llaves (puerta final abierta, para mostrar el jefe final)
```

Crea (o restablece) una cuenta con nivel 20, los 4 mundos abiertos, 99999 de energía, 40 criaturas capturables (nivel 25, 6 en el equipo) y los objetos de todas las categorías:

- Correo: `demo@nexus.com`
- Contraseña: `Demo12345`

Se puede repetir cuando quieras para dejarla como nueva. No afecta a otros jugadores. Se pueden cambiar con `DEMO_EMAIL` y `DEMO_PASSWORD` en `.env`.

## 4. Pruebas

Con el backend en marcha y la base cargada (reinicia el backend antes de cada ejecución: el limitador de peticiones frena las repeticiones seguidas):

```bash
cd backend
npm run test:api          # 14 pruebas de integración que cubren los 23 escenarios, contra la API real
```

La prueba original de las criaturas se puede ejecutar contra el código integrado; las instrucciones están en INTEGRACION.md.

## Cómo se juega (ISC-305 + lore)

Eliges tu avatar y tu primera criatura (Lumino, Bramblet, Cindercub o Aquaff) y despiertas en el **Santuario**, el único centro del juego. En medio está el **manantial**, fuente de vida y energía, que se está muriendo.

- **Energía**: es la moneda del juego. Los enemigos la sueltan. Sirve para abrir portales, subir de nivel criaturas, curar fuera del manantial y comprar objetos.
- **Portales**: todos salen del Santuario y cada mundo tiene un único portal de regreso (los mundos no se conectan entre sí). El primero (Bosque) está abierto; los otros cuestan energía: Pueblo 100, Desierto 250, Reino de hielo 500. Un portal sellado muestra su costo; colócate sobre él y pulsa **E** para abrirlo. El servidor valida y guarda el desbloqueo; una vez abierto es gratis.
- **Combate por turnos** (estilo Final Fantasy): aparece de forma aleatoria mientras caminas o con EXPLORAR (el servidor decide cuántos enemigos, de 1 a 3). El menú de combate muestra aliados, enemigos, orden de turnos, HP, maná, energía y estados. Eliges **primero a la criatura aliada que actúa**, luego la acción (ATACAR, MAGIA, OBJETO, DEFENDER, HUIR) y luego el objetivo. Los turnos enemigos los calcula el servidor.
- **Capturar o matar**: un enemigo común con el 50 % de vida o menos se puede capturar con una cápsula (la probabilidad se calcula en el servidor). Matarlo da energía.
- **Jefes**: hay uno por mundo (Bolso en el Bosque, Aurelio en el Pueblo, Fenrir en el Desierto y Ámbar en el Reino de hielo). Están quietos en una zona del mapa: al acercarte, el servidor valida tu posición y empieza el combate. No se capturan, entregan su **llave una sola vez** y no reaparecen.
- **Puerta final**: con las 4 llaves, el PANEL DE AVENTURA (estando en el Santuario) abre la puerta del jefe final (Luminan). Al vencerlo, el manantial se restaura.
- **Muerte permanente**: una criatura que cae no se recupera y devuelve la mitad de su energía. También puedes sacrificar criaturas desde la Caja PC. El equipo admite hasta 6.
- **Si todo tu equipo cae**, mueres: vuelves al Santuario y el manantial te da otra criatura inicial.
- **Manantial**: junto a él (a 3 casillas) la curación es gratis. Fuera del Santuario curar cuesta energía.

## Controles

- Flechas o WASD: moverse (cada paso se valida en el servidor).
- E: abrir/usar el portal sobre el que estás.
- Escape o M: abrir o cerrar el menú (Dex y Caja PC, Inventario, Tienda, Panel de aventura).
- Acercarte a un jefe inicia su combate. Los encuentros aleatorios aparecen al caminar.
