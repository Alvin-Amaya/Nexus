# Informe de integración de Nexus RPG

## 1. Resumen

Los cinco paquetes se integraron sobre una copia de seguridad, sin rehacer nada desde cero:

- **Backend**: sigue siendo la fuente de verdad. Se ampliaron sus modelos y servicios existentes, sin duplicarlos.
- **Nexus-ui**: es el frontend oficial. Se conservaron su estructura, sus clases CSS, su HUD, sus menús y su motor Canvas. Los datos estáticos se sustituyeron por llamadas a la API.
- **Mapas de Tiled**: los JSON, capas, colisiones, propiedades, puntos de aparición, tilesets y licencias se copiaron byte a byte, verificado con `diff`. El backend los lee para calcular colisiones y puntos de aparición.
- **Criaturas**: el código del paquete se usa tal cual sobre el motor de Nexus-ui mediante un adaptador. El catálogo de 25 especies se cargó en la base de datos.
- **Inventario**: los 46 objetos se cargaron en la tabla `Item` existente. La interfaz de inventario es la de Nexus-ui, ampliada; no hay una segunda interfaz.

Base de datos resultante (seed ejecutado dos veces, idempotente):

- 14 mapas: 9 heredados y 5 de Tiled.
- 26 portales.
- 45 especies: 20 originales del backend y 25 de Nexus_Creatures.
- 49 objetos: 25 de ellos a la venta.

## 2. Archivos creados

**Backend**

- `database/tiled.js`: lee los mapas de Tiled y genera la matriz de colisión a partir de la propiedad `solid`. También calcula el punto de aparición desde el objeto `player`, comprueba qué casillas son alcanzables y verifica que existan las imágenes de los tilesets.
- `database/data/creatures.data.js` y `database/data/items.data.js`: datos extraídos de los paquetes originales por script, sin inventar valores.
- `src/utils/inventory-rules.js`: capacidad por categoría (40), límite de pila, efectos activos y potenciadores.
- `database/seed-demo.js` (`npm run seed:demo`): cuenta de demostración con todo desbloqueado; no altera el flujo normal.
- `tests/api.integration.js`: 13 pruebas de integración contra la API real.

**Frontend**

- `vite.config.js`: proxy `/api` hacia el backend.
- `src/api/client.js`: cliente REST con token JWT, errores tipados y manejo de sesión caducada (401).
- `src/gameEngine/tiledLoader.js`: adaptación del cargador del proyecto de mapas.
- `src/gameEngine/tileRenderer.js`: copiado sin cambios del proyecto de mapas.
- `src/creatures/*`: copiado de Nexus_Creatures. Solo `engineLink.js` se reescribió como adaptador. Los archivos `stageAdapter.js` y `nexusIntegration.js` son nuevos.
- `src/inventory/labels.js` y `describe.js`: copiados de Nexus_Inventory.
- `src/ui/LoginScreen.jsx`: inicio de sesión y registro, con los estilos de la pantalla de título.
- `src/ui/CreatureSprite.jsx`: miniatura animada de una criatura.
- `src/ui/ItemIcon.jsx`: icono PNG de un objeto, con los glifos originales como alternativa.
- `public/data/maps`, `public/data/tilesets` y `public/assets/tilesets`: los mapas.
- `public/assets/creatures/{sprites,animations}`: las criaturas.
- `public/assets/items/*`: los iconos de los objetos.

**Raíz**

- `README.md`, este informe, `ASSETS_LICENSES.md` (el original del proyecto de mapas), `docs/` (los README originales de cada paquete) y `tools/` (los scripts que generaron los datos y las herramientas originales de cada paquete).

## 3. Archivos modificados

**Backend**

| Archivo | Cambio |
|---|---|
| `models/gameMap.model.js` | Añade `format` (matrix/tiled), `tiledUrl`, `tileSize` y `hasServices`. |
| `models/creatureSpecies.model.js` | Añade `code`, `role`, `kind`, `model`, `types`, `captureRate`, `capturable`, `sprite`, `animation`, `realtimeStats`, `lootTable` y `zones`. |
| `models/item.model.js` | Añade `category`, `rarity`, `stackMax`, `icon`, `effect`, `captureProfile`, `usable`, `droppable`, `purchasable` y `sortOrder`. |
| `models/player.model.js` | Añade `activeEffects`. |
| `database/migrate.js` | Añade las columnas nuevas a bases existentes con `addColumn`. Corrige la URL de fondo rota `%/src/assets/background.png`. |
| `database/seed.js` | Carga los 5 mapas de Tiled, 10 portales validados, reglas de exploración, las 25 criaturas y los 46 objetos. Las URL de recursos heredados pasan a ser relativas. |
| `services/inventory.service.js` | Uso de objetos por efecto: curar, curar con el tiempo, curar estados, revivir, potenciar y Piedra de Retorno. Añade `discard` y `catalog`. La tienda comprueba `purchasable`, el límite de pila y la capacidad. |
| `services/capture.service.js` | Ratio por especie, reglas de jefes y criaturas no capturables, y generalización del bono de cápsula. Mantiene el +0,2 de `super_orb`. |
| `services/battle.service.js` | Botín según la tabla de cada especie y potenciador de daño recibido. La respuesta incluye `loot`, `player.maxHealth` y `enemy.code`. |
| `services/exploration.service.js` | Añade `encounterCreature`: un encuentro iniciado al tocar una criatura del mapa. Los objetos encontrados respetan la capacidad. |
| `services/world.service.js` | El mapa incluye portales y las especies que aparecen en él. |
| `services/player.service.js` | `GET /players/me` incluye criaturas con sprite, objetos con metadatos, `experienceToNext`, efectos activos, encuentro y combate activos, y el mapa completo. |
| `services/auth.service.js` | Los jugadores nuevos empiezan en `START_MAP_ID` (santuario por defecto), con `map01` como alternativa. |
| `controllers/creature.controller.js` | El catálogo marca `seen` y `captured` para cada jugador. |
| `controllers/` y `routes/` de inventario y exploración | Rutas nuevas `POST /inventory/discard`, `GET /items/catalog` y `POST /exploration/encounters`, con validación. |
| `app.js` | El movimiento tiene su propio límite de peticiones (600/min), porque el motor envía una petición por casilla. El resto de límites no cambia. |
| `config/swagger.js`, `.env.example`, `package.json` | Documentación de las rutas nuevas, variables nuevas y el script `test:api`. |

No se eliminó ninguna ruta ni funcionalidad existente.

**Frontend**

| Archivo | Cambio |
|---|---|
| `src/gameEngine/gameEngine.js` | Tamaño de casilla por mapa (32 px en Tiled, 40 px en heredados) y capas de Tiled precalculadas. Marcadores de portal y barra de vida de jefe. `Player.snapTo` y un aviso por cada paso para sincronizar con el servidor. |
| `src/gameEngine/loaders.js` | `loadMapRecord` carga un mapa de Tiled o uno heredado a partir del registro del backend. La colisión usada es la matriz del backend. |
| `src/game.js` | Arranque y cambio de mapa sin recrear el motor. Coloca las criaturas en el escenario. |
| `src/ui/GameContainer.jsx` | Conserva el HUD, el menú y la pantalla de salida. Ya no usa `gameState.json`: todo llega de la API. Añade estados de carga y error, cola de movimientos con resincronización y todos los manejadores de acciones. |
| `src/ui/PokemonMenuOverlay.jsx` | Misma estructura y clases. Dex desde la API con sprites, Caja PC, tienda por categorías, inventario con pestañas e iconos, y panel de combate con botones reales. |
| `src/css/style.css` | Solo se añadieron reglas al final, para imágenes, pestañas, filas de acciones, la caja del enemigo y el formulario de acceso. No se cambió ninguna regla existente. |

## 4. Decisiones de diseño

- **Dos sistemas de combate.** Las criaturas del mapa se mueven con su IA original, pero su golpe no quita vida directamente. Al tocar al jugador se abre un combate por turnos en el backend contra esa especie, con `POST /exploration/encounters`. Así se respetan las reglas de combate del backend, que es la fuente de verdad.
- **Estadísticas por turnos.** Las estadísticas de tiempo real (vida 10–400, daño 1–5, velocidad) se convirtieron a la escala del backend con fórmulas fijas y acotadas, documentadas en `seed.js` (`turnBasedStats`). Las especies comunes quedan a la altura de las del backend; los jefes, más arriba.
- **Captura.** Usa el ratio de captura de cada especie. Las criaturas marcadas como no capturables (el protector Aurelio) se rechazan. Los jefes solo se pueden capturar con la vida por debajo del 25 %, como indica el paquete de criaturas.
- **Objetos que ya existían.** `capture_orb`, `super_orb`, `potion` y `mega_potion` conservan sus valores del backend. La poción del paquete de inventario se fusionó con la del backend y mantiene 30 PS.
- **Tienda.** Solo se venden objetos de curación, cápsulas y especiales de rareza común, poco común o rara. El precio es el valor del objeto en el paquete. Funciona en mapas con servicios (`hasServices`): santuario, pueblo y los heredados que ya tenían tienda.
- **Mundo.** Los 5 mapas nuevos se enlazan con portales cuyas coordenadas se validaron: que sean transitables y alcanzables desde la entrada. Pueblo conecta con `map01` en ambos sentidos, así que los mapas heredados siguen accesibles. Los portales tienen nivel requerido: pueblo 2, desierto 3 y hielo 4.

## 5. Pruebas ejecutadas

Entorno: MySQL 8.0.46 instalado localmente, Node 22 y Chrome headless.

| Prueba | Resultado |
|---|---|
| Compatibilidad: migración y seed del backend original, jugador creado y movido, y después migración y seed integrados dos veces sobre la misma base | ✅ Se añadieron 27 columnas. El jugador antiguo siguió funcionando y el portal `map01` → pueblo funciona. |
| `npm run test:api`: 17 pruebas de integración contra la API real (salud, registro e inicio de sesión, `me`, movimiento y colisión, mundo, catálogos, tienda, uso y descarte de objetos, exploración, combate y captura, encuentro con criatura del mapa, reglas de jefes, botín, núcleo de jefe con pila 1, curar, revivir, potenciadores y Piedra de Retorno, colección) | ✅ 17/17 (tras la adaptación al lore) |
| `tools/test_creatures.mjs` del paquete original, ejecutada contra `frontend/src/creatures` con el adaptador | ✅ 25 criaturas, 0 fallos. Requiere un hook que añade la extensión `.js`, porque el motor de Nexus-ui importa sin extensión, algo que Vite resuelve y Node no. |
| `tools/test_inventory.mjs` del paquete original | ✅ 664 comprobaciones. Se ejecutó sobre el paquete original, que es de donde se extrajeron los datos; su `ItemRegistry` no se usa en el juego. |
| Mapas, tilesets, sprites, animaciones e iconos frente a los originales | ✅ Idénticos (`diff -rq`). |
| `vite build` | ✅ Con un aviso inocuo, explicado en la sección 6. |
| Navegador (Chrome headless con Playwright) | ✅ Ver el detalle debajo. |

Lo probado en el navegador:

- Registro e inicio de sesión.
- Santuario renderizado; el movimiento se sincroniza con el servidor.
- Portales santuario → bosque → santuario.
- Criaturas visibles en bosque, con la barra del jefe Luminan.
- Compra en la tienda.
- Explorar → encuentro → combate → atacar → captura.
- Pantallas de inventario, Dex y Caja PC.
- Tocar una criatura del mapa abre el combate, y huir aplica su enfriamiento.
- Todos los sprites cargan sin errores 404, salvo `favicon.ico`.

**No probado:**

- La tecla E en el navegador. Pisar un portal ya lo activa automáticamente; la tecla E solo llama a la misma ruta.
- La Piedra de Retorno y la curación del equipo en el navegador. Están cubiertas por las pruebas de la API.
- Una compilación de la Nexus-ui original como referencia.
- `tools/test_maps.py` del proyecto de mapas: carga la página independiente de ese proyecto, que ya no existe como tal. En su lugar se verificó que los mapas son idénticos y se cargaron en el juego.

Para repetir la prueba de criaturas: copia `tools/test_creatures.mjs` del paquete original a una carpeta `X/tools/`, enlaza `X/creatures` a `frontend/src/creatures` y `X/assets` a los recursos de criaturas. Después ejecuta `node --import ./reg.mjs --experimental-default-type=module tools/test_creatures.mjs`, donde `reg.mjs` registra un hook de resolución que añade `.js`.

## 6. Limitaciones y pendientes

- Los objetos de misión `sanctuary_key`, `aurelio_letter` y `desert_map` existen en el catálogo, pero nada los entrega todavía: los paquetes no incluían misiones. Se pueden ver y no se pueden tirar.
- Los estados alterados (veneno, quemadura, etc.) no existen en el combate del backend. Los objetos que los curan solo actúan sobre los estados que indica el cliente. La curación con el tiempo se aplica de golpe, porque el backend no tiene turnos fuera del combate.
- Los jefes son difíciles a nivel bajo. Su equilibrio sale de la conversión de estadísticas y no se ha ajustado con partidas reales.
- Usar una curación con la vida llena ahora devuelve 400 y no gasta el objeto. Antes se consumía.
- La ruta de PokeAPI del backend sigue existiendo, pero la interfaz no la usa: el Dex muestra las especies del juego.
- `frontend/public/data/gameState.json` (datos de ejemplo de Nexus-ui) ya no se usa. Se conserva por no borrar archivos originales.
- `vite build` avisa de que `new URL("../assets/sprites/")` en `CreatureBase.js` no existe al compilar. Es inocuo: `nexusIntegration.js` cambia esa ruta por `/assets/creatures/sprites/`.
- El `InputHandler` del motor original añade sus listeners de teclado y no los quita. Es un comportamiento previo que no se modificó.
- El `JWT_SECRET` de `.env.example` es el del backend original. Pon uno propio en tu `.env`.

## 7. Adaptación al lore (Nexus_Lore.txt) y al PDF del proyecto integrador

Se modificó lo existente sin cambiar la arquitectura, la GUI de Nexus-ui, el motor Canvas ni los mapas.

| Lore | Implementación |
|---|---|
| Santuario inicial con criatura inicial y manantial que cura | Inicio en el Santuario con Lumino. `POST /healing/restore` es gratis en el Santuario; en otras localidades con servicios cuesta 10 de energía por criatura herida. |
| Portales que requieren energía; el primero se puede abrir al inicio | Columna `Portal.energyCost`. Pisar un portal sellado no cobra; `POST /world/portals/:id/activate` (tecla E) cobra una sola vez y lo abre. Costes: 50, 150, 300 y 500. Energía inicial: 100. |
| Batallas aleatorias en los mundos | Ya existían (`POST /exploration/explore`, probabilidades por zona en `MapEventRule` y `MapSpawnRule`). |
| Comandos atacar, magia y objetos en menús separados | `POST /battles/:id/actions` admite `attack`, `magic`, `item`, `defend` y `flee`. La magia gasta maná del combate (columna `Battle.mana`). Los objetos de curación y potenciadores se usan en combate y gastan turno. El panel tiene botones ATACAR, MAGIA y OBJETOS. |
| Equipo de hasta 6 | Ya se validaba en el servidor. |
| Los enemigos dan energía | La victoria da energía (`Player.money`, mostrada como ENERGÍA); los jefes dan ×5. |
| Las criaturas tienen energía; al morir devuelven una fracción; sacrificio | La energía de una criatura es 10 + 10 × nivel. Al morir o ser sacrificada devuelve el 50 %. `DELETE /creatures/:id` ahora es el sacrificio y también vale para criaturas del equipo. |
| Subir nivel con energía | `POST /creatures/:id/level-up` (coste: 40 × nivel). |
| Una criatura muerta no se recupera | Se elimina al llegar a 0 de salud en combate. Los objetos de revivir quedan sin efecto práctico. |
| Capturar o matar a un enemigo debilitado | Capturar ya existía; matar da energía. |
| Si el equipo cae, el jugador muere | Con ninguna criatura viva en el equipo, el jugador vuelve al Santuario, el manantial lo cura y recibe otro Lumino de nivel 1. Conserva la energía y los objetos. |
| Un jefe por mapa, con llave, no capturable | Bolso (Bosque), Fenrir (Desierto) y Ámbar (Reino de hielo). Su núcleo es la llave. Todos los jefes pasan a `capturable = false`. Un jefe derrotado no reaparece. |
| Puerta del santuario y jefe final | `POST /exploration/final-boss` exige las 3 llaves y estar en el Santuario. El jefe final es Luminan. Al derrotarlo `progress.springRestored = true`. |

Cambios técnicos: `database/lore.js` (se ejecuta al final del seed), `src/utils/lore-rules.js`, `src/services/lore.service.js`, columnas `Portal.energy_cost` y `Battle.mana` (las añade `npm run db:migrate`), y 4 pruebas nuevas en `tests/api.integration.js` (ahora 17).

**Decisiones por falta de material en los paquetes**
- El jefe final es Luminan, el jefe del Santuario del paquete de criaturas, porque no existe otra criatura cósmica. No tiene sprite ni arte nuevos.
- El Pueblo no tiene jefe hostil: Aurelio es un protector, no un enemigo. Por eso las llaves son 3 y no 4. Para añadir otro jefe basta con una entrada en `BOSS_KEYS` de `lore-rules.js`.
- Las llaves son los núcleos de jefe que ya existían en el inventario. `sanctuary_key` sigue sin fuente.

**Revisión del PDF**
- Cubierto sin cambios: registro e inicio de sesión, personaje con ubicación, dinero y progreso, mundo con zonas bloqueadas, exploración probabilística configurada como datos, encuentros por zona, combate por turnos, captura calculada en el servidor, equipo máximo de 6, inventario, curación, historial, API externa de criaturas (PokeAPI), reglas validadas en el servidor y catálogo de 25 criaturas.
- Choque no resuelto: el PDF pide una interfaz de texto, tarjetas y botones, "sin motor de videojuegos, sin mapa gráfico ni movimiento por coordenadas". El juego integrado usa el mapa Canvas de Nexus-ui por indicación expresa. No se tocó; conviene avisarlo al profesor en la presentación, porque la rúbrica se basa en el núcleo web y no en los gráficos.
- Los nombres de las rutas difieren del ejemplo del PDF (por ejemplo `/encounters/:id/capture` en lugar de `/api/encuentros/{id}/capturar`). Es solo el ejemplo del documento y no se cambió.

**Límites conocidos de esta fase**
- El equilibrio de la muerte permanente no se ha ajustado con partidas largas. Los jefes y el jefe final son duros para criaturas de nivel bajo.
- El entorno de pruebas no incluye una partida completa jugada a mano hasta restaurar el manantial con una cuenta nueva. El final se probó con la cuenta demo y por la API.

## 8. Ronda 4: adaptación a ISC-305 y mecánicas definitivas

**Esta sección sustituye a lo dicho antes cuando se contradice** (por ejemplo las 3 llaves, los costes de portales 50/150/300/500, `map01` y el combate de una criatura contra una).

### 8.1 Qué cambió

| Requisito | Implementación |
|---|---|
| Eliminar el mundo blanco de prueba | `map01` se borra por completo (mapa, portales, reglas, encuentros y combates; los jugadores que estaban allí pasan al Santuario). Se hace en `database/lore.js` (`retireMaps`), así que `npm run db:setup` lo aplica también a una base antigua. Los mapas heredados `map02`–`map09` **no se borraron** (pedido: no eliminar otros mapas), pero quedan inactivos (`active = false`) y sin conexión: no aparecen en el juego. |
| Santuario como único centro, con manantial central | El Santuario (mapa Tiled existente) es el inicio. El manantial ocupa 2×2 casillas sólidas en el centro (`SPRING` en `lore-rules.js`) y se dibuja en el motor con `SpringMarker` (apagado hasta restaurarlo). |
| Portales: todos salen del Santuario, un solo regreso por mundo | `HUB_PORTALS` (4) y `RETURN_PORTALS` (4) en `lore-rules.js`. El seed borra cualquier otro portal entre estos 5 mapas. Costes: Bosque 0 (abierto al inicio), Pueblo 100, Desierto 250, Hielo 500. El backend valida posición, coste y estado, descuenta una sola vez y guarda `PlayerMap`. Pisar un portal sellado no cobra ni teletransporta; el mapa devuelve `locked` y `energyCost` y el portal lo muestra. |
| Combate por turnos tipo Final Fantasy, varios enemigos | `battle.service.js` reescrito: estado en `Battle.state` (JSON), orden por velocidad, acciones `attack`, `magic`, `item`, `defend`, `flee`, turnos enemigos calculados en el servidor, fin por derrota/victoria/huida/captura, recompensas en el servidor, transacciones con bloqueo de filas. Los grupos de 1–3 enemigos los crea el servidor (`createRandomEncounter`). |
| Menú de combate propio | `frontend/src/ui/CombatOverlay.jsx`: aliados, enemigos, orden de turno, HP, maná, energía, estado, y flujo aliado → acción → objetivo. Solo presenta y envía; el Canvas no decide ninguna regla. |
| Encuentros aleatorios | Al caminar (`POST /players/me/move` devuelve `encounter` con la probabilidad por casilla de `STEP_ENCOUNTER_RATE`) y con EXPLORAR. Las criaturas comunes del mapa son solo ambiente: ya no hacen daño ni inician combates. |
| Jefes estáticos por zona | `BOSSES` en `lore-rules.js` (posición y radio). El motor los coloca quietos; al acercarse, el cliente pide `POST /exploration/encounters` y **el servidor valida mapa, distancia, que no esté derrotado y que no haya otro encuentro**. Progreso por jugador en la tabla nueva `PlayerBossProgress`; la llave se entrega una vez (`recordBossDefeat`). Los jefes no se capturan. |
| Llaves y puerta final | 4 jefes → 4 llaves (Bolso, Aurelio, Fenrir, Ámbar). `story` en `GET /players/me` da llaves, progreso, restantes, mundos y estado del jefe final. `POST /exploration/final-boss` exige las 4 llaves y estar en el Santuario; al vencer a Luminan se restaura el manantial. |
| Energía | Ya existente como `Player.money`; ahora cubre portales, nivel de criaturas (40 × nivel), curación fuera del manantial (por criatura) y compras. Las criaturas tienen energía (10 + 10 × nivel). |
| Muerte permanente | `PlayerCreature.isDead`: una criatura muerta se queda en la colección, no se puede curar, subir, equipar ni usar, y devuelve el 50 % de su energía una sola vez. Si todo el equipo cae, el jugador vuelve al Santuario y recibe otro inicial. |
| Captura | Enemigo debilitado (≤ 50 % de vida), objeto de captura válido, probabilidad en el servidor, límite de 6 en el equipo (el resto va a la Caja). Dentro del combate con la acción OBJETO. |
| Avatares y criatura inicial | `register` valida `skin` contra `AVATARS` (hero0–hero3, los de `gameEngine/characters.js`) y `starter` contra `STARTERS`. `PATCH /players/me/avatar` cambia el avatar con la misma validación. La pantalla de registro muestra las miniaturas. |
| Quitar imágenes Pokémon | Se eliminaron `dex_image.jpg` y `store_image.jpg` y sus usos. |
| Estado JSON tras cada acción | `withState` añade `state` (lo mismo que `GET /players/me`) a las respuestas de exploración, combate, captura, inventario, criaturas y portales. |
| Menús | Combate (nuevo), Caja PC con estado viva/débil/muerta y acciones, Inventario con costo y descripción, Panel Aventura con mundos (abiertos o con costo), jefes, llaves, faltantes, energía, manantial y botón de la puerta final. |

### 8.2 Archivos creados
- `backend/src/models/playerBossProgress.model.js`, `backend/src/utils/with-state.js`
- `frontend/src/ui/CombatOverlay.jsx`

### 8.3 Archivos modificados
- Backend, base de datos: `.env.example`, `database/lore.js` (reescrito), `database/migrate.js`, `database/seed.js`, `database/seed-demo.js`, `database/tiled.js`.
- Backend, código: `controllers/` (battle, capture, creature, exploration, inventory, player), `models/` (battle, encounter, index, player, playerCreature), `routes/` (auth, battle, creature, player), `services/` (auth, battle (reescrito), capture, creature-management, exploration, inventory, lore (reescrito), player, world), `utils/lore-rules.js` (reescrito), `tests/api.integration.js` (reescrito).
- Frontend: `index.html` (favicon vacío), `src/api/client.js`, `src/creatures/nexusIntegration.js`, `src/game.js`, `src/gameEngine/gameEngine.js` (solo añade `SpringMarker` y el campo `spring`), `src/gameEngine/loaders.js` (la clave de caché incluye portales abiertos y jefes), `src/ui/GameContainer.jsx`, `src/ui/LoginScreen.jsx`, `src/ui/PokemonMenuOverlay.jsx`.
- Eliminados: `frontend/src/assets/dex_image.jpg`, `store_image.jpg`.
- Docs: `README.md` y esta sección.

### 8.4 Actualizar una base existente
Hay que repetir **`npm run db:setup`** (crea la tabla y las columnas nuevas, borra `map01`, recablea los portales y migra el progreso de jefes anterior) y **`npm run seed:demo`** (restablece la cuenta de demostración al modelo nuevo). Las cuentas existentes se conservan; las que estaban en mapas heredados pasan al Santuario.

### 8.5 Pruebas ejecutadas (entorno: MySQL 8, Node 22, Chrome headless)

| Prueba | Resultado |
|---|---|
| `npm run test:api` (14 pruebas, ejecutadas contra el servidor y la base reales) | ✅ 14/14. Cubren los 23 escenarios: avatar y criatura inicial, inicio en el Santuario, primer portal, explorar, encuentro con varios enemigos, inicio de combate, turnos (validaciones de aliado, orden y objetivo; otro jugador no puede actuar), ataque, objetos, huida, captura (endpoint y dentro del combate), energía (nivel, curación, manantial gratis), jefe (rechazo lejos o en otro mapa, derrota, llave única, no reaparece, persiste tras volver a entrar), desbloqueo de portales con coste y protección del portal sellado, gestión de criaturas (equipo de 6, apodo, sacrificio con reembolso), muerte permanente, regreso al Santuario con otro inicial, puerta final con las 4 llaves, jefe final y manantial restaurado, persistencia tras cerrar sesión, tienda. |
| Navegador (Playwright + Chrome), flujo 1 | ✅ Registro con avatar `hero3` y criatura Bramblet elegidos en pantalla; inicio en el Santuario; Panel Aventura (Pueblo sellado, faltan 4 llaves); portal pagado con la tecla **E** (300 → 200 de energía); acercarse al jefe Bolso abre el menú de combate; elegir aliado → ATACAR → objetivo; victoria con llave; la llave persiste y el jefe no reaparece; Caja PC con estado. |
| Navegador, flujo 2 | ✅ EXPLORAR abre combate; la captura de un enemigo sano la rechaza el servidor y se muestra; huida; el jefe de Pueblo se activa por proximidad; derrota → resultado → reaparición en el Santuario con otro inicial; la criatura muerta aparece como MUERTA; curación gratis junto al manantial. |
| `vite build` | ✅ |

**No probado en navegador** (sí por la API): la puerta final y el combate del jefe final desde la interfaz, y el éxito de una captura desde el menú de combate. No se jugó una partida completa a mano.

### 8.6 Decisiones y conflictos con ISC-305
- **Motor gráfico vs. PDF.** El PDF pide una interfaz de texto sin motor ni mapa gráfico; el proyecto conserva el mapa Canvas por indicación de Javier. Para acercarse al PDF, **toda la lógica está en el servidor**: el Canvas solo dibuja, mueve y avisa; el combate, los jefes, las llaves, la energía y la muerte se resuelven y validan en la API. El menú de combate es de texto/tarjetas. Avisar al profesor en la presentación.
- **Cuatro jefes.** Aurelio (antes "protector" sin combate) ahora es el jefe del Pueblo, con `sanctuary_key` como llave. Luminan queda como jefe final.
- **Mapas heredados.** `map01` se elimina; `map02`–`map09` quedan en la base, inactivos y sin acceso.
- **Rutas.** Los nombres de rutas siguen siendo los del proyecto, no los del ejemplo del PDF.

### 8.7 Límites conocidos
- El equilibrio (daño, probabilidad de encuentro, costes) no se afinó con partidas largas; los jefes son duros para criaturas de nivel bajo.
- Los estados alterados del motor en tiempo real siguen sin existir en el combate por turnos.
- Las 4 criaturas iniciales no tienen sprite animado (son especies del backend original): en el combate se muestran con su nombre y barras.
- Las criaturas comunes del mapa son decorativas y no coinciden con los enemigos del combate, que elige el servidor.
- Si recargas la página con un combate abierto, se reanuda desde el servidor (probado en el navegador).
