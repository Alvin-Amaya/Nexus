# Plan de pruebas del backend — Nexus RPG

Este plan sigue el orden lógico del flujo de juego y cubre los requisitos del documento oficial ISC-305. Ejecuta las pruebas contra una base de datos de desarrollo, nunca contra datos que quieras conservar.

## 0. Preparación

- Inicia MySQL y crea la base configurada en `.env`.
- Ejecuta `npm install`, `npm run db:migrate`, `npm run db:seed` y `npm start`.
- Abre Swagger en `http://localhost:3004/api-docs`.
- En Postman crea estas variables:
  - `baseUrl` = `http://localhost:3004/api`
  - `tokenA` = vacío
  - `tokenB` = vacío
  - `playerA` = vacío
  - `creatureA` = vacío
  - `encounterA` = vacío
  - `battleA` = vacío
- Para rutas protegidas usa `Authorization: Bearer {{tokenA}}` y `Content-Type: application/json`.
- Los ejemplos siguientes muestran el cuerpo JSON exacto. Las respuestas exitosas usan normalmente `{ "success": true, "data": ... }`.

## 1. Disponibilidad, registro y autenticación

### 1.1 Salud del servicio

`GET {{baseUrl}}/health`

Sin token y sin body. Esperado: HTTP 200, `data.status = "ok"`.

### 1.2 Registro de jugador A

`POST {{baseUrl}}/auth/register`

```json
{
  "email": "jugador.a@example.com",
  "password": "ClaveSegura123",
  "name": "JugadorA",
  "skin": "hero0"
}
```

Esperado: HTTP 201, token JWT, usuario y personaje. Guarda `data.token` en `tokenA` y `data.player.id` en `playerA`.

Verifica además:
- Repetir el mismo correo devuelve HTTP 409.
- Contraseña menor de 8 caracteres devuelve HTTP 400.
- `skin` con más de 60 caracteres o caracteres no permitidos devuelve HTTP 400.
- Nombre fuera de 3–40 caracteres o con símbolos no permitidos devuelve HTTP 400.
- La respuesta no contiene el hash ni la contraseña.

### 1.3 Inicio de sesión

`POST {{baseUrl}}/auth/login`

```json
{
  "email": "jugador.a@example.com",
  "password": "ClaveSegura123"
}
```

Esperado: HTTP 200 y JWT. Credenciales incorrectas: HTTP 401.

### 1.4 Ruta protegida sin token

`GET {{baseUrl}}/players/me` sin Authorization. Esperado: HTTP 401.

## 2. Personaje inicial, persistencia y catálogo

### 2.1 Consultar estado propio

`GET {{baseUrl}}/players/me`

Esperado: personaje en `map01` (Pueblo Inicial), nivel 1, dinero inicial 100, criatura inicial Lumino en el equipo, cinco `capture_orb` y tres `potion`. Confirma que el registro creó los datos iniciales una sola vez.

### 2.2 Catálogo

`GET {{baseUrl}}/creatures/catalog`

Esperado: entre 20 y 30 especies; el seed entrega 20. Cada especie debe exponer nombre, tipo y estadísticas base.

### 2.3 Colección y equipo

`GET {{baseUrl}}/creatures/collection`

Esperado: Lumino pertenece al jugador autenticado y está en el equipo.

### 2.4 Mundo y progresión persistente

`GET {{baseUrl}}/world/maps`

Esperado: 9 mapas: cuatro localidades principales (Pueblo Inicial, Pueblo Norte, Aldea del Lago y Puerto Bruma) y cinco zonas/rutas explorables (Ruta 01, Bosque Antiguo, Lago Esmeralda, Cueva Rocosa y Ruta 02). Al inicio solo Pueblo Inicial debe aparecer desbloqueado.

`GET {{baseUrl}}/maps/map03`

Esperado antes de desbloquearlo: HTTP 403.

## 3. Movimiento, conexiones y restricciones de acceso

### 3.1 Portales disponibles

`GET {{baseUrl}}/world/portals`

Esperado: portal de salida de Pueblo Inicial.

### 3.2 Avanzar hasta el portal inicial

La posición inicial es `tileX=2`, `tileY=5`. Envía una petición por casilla, incrementando `tileX` de uno en uno hasta 17. Ejemplo para la primera casilla:

`POST {{baseUrl}}/players/me/move`

```json
{ "tileX": 3, "tileY": 5 }
```

Repite con `tileX` 4, 5, 6... hasta 17. Al entrar al portal de `map01`, el servidor debe trasladar al jugador a Ruta 01 (`map02`, posición de destino `1,5`) y registrar el desbloqueo.

### 3.3 Validaciones de movimiento

Prueba individualmente:

`POST {{baseUrl}}/players/me/move`

```json
{ "tileX": 100, "tileY": 100 }
```

Esperado: HTTP 400 por posición fuera del mapa.

```json
{ "tileX": 3, "tileY": 5 }
```

Si no es una casilla adyacente a la posición actual: HTTP 400.

Prueba una casilla marcada como obstáculo en la matriz: HTTP 400.

### 3.4 Nivel insuficiente y posición no persistida

En Ruta 01 (`map02`), intenta avanzar hasta el portal de salida en `tileX=17`, `tileY=5` estando en nivel 1. Esperado: HTTP 403. Después consulta `GET /players/me`: el jugador debe permanecer en la casilla anterior (`tileX=16`), no encima del portal.

Para continuar las pruebas de progresión sin repetir muchos combates, puedes elevar el nivel de este jugador de prueba directamente en MySQL:

```sql
UPDATE Player SET level = 6 WHERE id = PLAYER_ID_DE_LA_PRUEBA;
```

Reintenta el movimiento al portal. Debe entrar a Bosque Antiguo (`map03`). Repite el recorrido de casillas por cada zona para comprobar las conexiones sucesivas. Los destinos son:

- `map03` Bosque Antiguo → `map04` Lago Esmeralda (nivel 3).
- `map04` Lago Esmeralda → `map05` Cueva Rocosa (nivel 4).
- `map05` Cueva Rocosa → `map06` Pueblo Norte (nivel 5).
- `map06` Pueblo Norte → `map07` Aldea del Lago (nivel 5).
- `map07` Aldea del Lago → `map08` Puerto Bruma (nivel 6).
- `map08` Puerto Bruma → `map09` Ruta 02 (nivel 6).

En cada transición comprueba `GET /players/me` y `GET /world/maps`: el mapa de destino debe quedar desbloqueado y persistir después de cerrar e iniciar sesión.

### 3.5 Activación manual de portal

Cuando el jugador esté exactamente en la casilla del portal, usa:

`POST {{baseUrl}}/world/portals/portal01_return/activate`

Sin body. Esperado: transición a Pueblo Inicial. Si no está sobre el portal, HTTP 400.

## 4. Localidades, tienda, curación e inventario

### 4.1 Comprar en localidad

En Pueblo Inicial:

`POST {{baseUrl}}/inventory/buy`

```json
{
  "itemCode": "super_orb",
  "quantity": 1
}
```

Esperado: HTTP 200, resta 60 monedas y suma un orbe superior al inventario.

### 4.2 Prohibir tienda fuera de localidad

Viaja a Ruta 01 e intenta la misma compra. Esperado: HTTP 403 y el dinero no cambia.

### 4.3 Curación en localidad

Regresa a Pueblo Inicial y ejecuta:

`POST {{baseUrl}}/healing/restore`

Sin body. Esperado: personaje y criaturas recuperan su salud máxima.

### 4.4 Prohibir curación fuera de localidad

En Ruta 01 ejecuta la misma ruta. Esperado: HTTP 403.

### 4.5 Usar una poción

`POST {{baseUrl}}/inventory/use`

```json
{
  "itemCode": "potion",
  "creatureId": CREATURE_ID_PROPIO
}
```

Esperado: la salud de la criatura aumenta sin superar `maxHealth` y la cantidad de pociones disminuye en uno. Sin objeto disponible: HTTP 400. Con `creatureId` de otro jugador: HTTP 404.

## 5. Exploración, aparición por zona e historial

### 5.1 Verificar configuración persistida de probabilidades

En MySQL ejecuta:

```sql
SELECT m.id, m.name, r.nothing_weight, r.item_weight, r.creature_weight
FROM GameMap m JOIN MapEventRule r ON r.map_id = m.id
ORDER BY m.id;
```

Esperado: una configuración para cada uno de los nueve mapas y pesos no negativos (las tres columnas deben sumar 100 para el seed entregado).

### 5.2 Verificar tablas de aparición y criaturas raras

```sql
SELECT m.name AS zona, s.name AS criatura, r.weight, r.rare
FROM MapSpawnRule r
JOIN GameMap m ON m.id = r.map_id
JOIN CreatureSpecies s ON s.id = r.species_id
ORDER BY m.id, r.rare DESC, r.weight DESC;
```

Esperado: especies diferentes por zona y filas con `rare = 1`.

### 5.3 Explorar

`POST {{baseUrl}}/exploration/explore`

Sin body. Esperado: `data.event` será `nothing`, `item` o `creature`. Repite hasta obtener un encuentro de criatura. Si aparece un objeto, revisa el inventario; si no ocurre nada, debe agregarse un evento al historial.

### 5.4 Consultar encuentro

`GET {{baseUrl}}/encounters/{{encounterA}}`

Guarda el ID que devolvió la exploración en `encounterA`. Esperado: especie, nivel, salud, estado `active` y fecha de expiración.

### 5.5 Un solo encuentro activo

Mientras haya un encuentro activo, vuelve a explorar. Esperado: HTTP 409.

### 5.6 Escapar de encuentro

`POST {{baseUrl}}/encounters/{{encounterA}}/escape`

Sin body. Esperado: encuentro `escaped`; después debe poder explorarse otra vez. Si se inicia un combate antes de escapar, la misma operación debe cerrar también el combate activo.

## 6. Captura y reglas de servidor

Obtén un nuevo encuentro con exploración y guarda su ID.

### 6.1 Capturar

`POST {{baseUrl}}/encounters/ID_ENCUENTRO/capture`

```json
{
  "itemCode": "super_orb"
}
```

Esperado: el servidor calcula la probabilidad, consume el objeto y responde `captured: true` o `false`. Si se captura, la criatura aparece en `/creatures/collection`; si el equipo tiene menos de seis, puede entrar al equipo, y si ya tiene seis queda en colección.

La captura es probabilística. Para una prueba repetible, reduce temporalmente la salud del encuentro a 1 en la base de datos antes del intento y usa `super_orb`:

```sql
UPDATE Encounter SET health = 1 WHERE id = ID_ENCUENTRO;
```

La probabilidad debe aumentar respecto a un encuentro con salud completa.

### 6.2 No capturar encuentro ajeno o finalizado

Con el token de otro jugador intenta capturar el ID de encuentro de A: HTTP 404. Intenta capturar un encuentro ya escapado/capturado/expirado: HTTP 409. Intenta usar un código inexistente o que no sea objeto de captura: HTTP 400.

### 6.3 Capturar durante un combate activo

Inicia un combate y luego envía la captura exitosa para el mismo encuentro. Esperado: encuentro `captured` y batalla cerrada (`escaped`/`finished`); `GET /battles/active` no debe devolver esa batalla.

### 6.4 No consumir objeto inexistente

Intenta capturar sin tener el objeto requerido. Esperado: HTTP 400 y no se crea criatura.

## 7. Combate por turnos, cierre y recompensas

Obtén otro encuentro activo y usa el ID de tu criatura del equipo.

### 7.1 Iniciar combate

`POST {{baseUrl}}/battles`

```json
{
  "encounterId": ID_ENCUENTRO,
  "creatureId": ID_CRIATURA_PROPIA_EN_EQUIPO
}
```

Esperado: HTTP 201, `status=active`, `turn=player`.

### 7.2 Consultar combate activo

`GET {{baseUrl}}/battles/active`

Esperado: devuelve el combate activo del jugador.

### 7.3 Ejecutar ataque

`POST {{baseUrl}}/battles/ID_COMBATE/actions`

```json
{ "action": "attack" }
```

Cada petición resuelve la acción del jugador y la respuesta del enemigo; si el combate continúa, vuelve a `turn=player`. Repite hasta que termine.

### 7.4 Defender

En otro combate:

```json
{ "action": "defend" }
```

Esperado: el daño recibido se reduce.

### 7.5 Huir del combate

En otro combate:

```json
{ "action": "flee" }
```

Esperado: combate `escaped`, turno `finished`, encuentro `escaped` y `GET /battles/active` devuelve `data: null`. Debe poder iniciarse otra exploración.

### 7.6 Una sola batalla activa

Con una batalla activa intenta iniciar otra: HTTP 409.

### 7.7 Validación de turno (prueba controlada de base de datos)

El flujo normal resuelve ambos movimientos en una petición, por lo que no deja el turno en `enemy`. Para probar explícitamente la protección, con una batalla activa cambia temporalmente el campo:

```sql
UPDATE Battle SET turn = 'enemy' WHERE id = ID_COMBATE_ACTIVO;
```

Envía `attack`. Esperado: HTTP 409 `No es el turno del jugador`. Restaura `turn='player'` para continuar.

### 7.8 Encuentro expirado durante combate

Con un combate activo, ejecuta:

```sql
UPDATE Encounter SET expires_at = DATE_SUB(NOW(), INTERVAL 1 MINUTE) WHERE id = ID_ENCUENTRO;
```

Envía una acción. Esperado: HTTP 409, encuentro `expired` y combate cerrado. No debe poder continuar el combate.

### 7.9 Recompensa de victoria

Para una prueba determinista, ajusta el encuentro y criatura de prueba:

```sql
UPDATE Encounter SET health = 1 WHERE id = ID_ENCUENTRO;
UPDATE PlayerCreature SET attack = 100, health = max_health WHERE id = ID_CRIATURA;
```

Ejecuta `attack`. Esperado: combate `won`, encuentro `defeated`, experiencia aumentada y monedas incrementadas (recompensa `20 + nivel_del_encuentro * 5`). Verifica `GET /players/me`.

## 8. Equipo y CRUD de criaturas

### 8.1 Activar/desactivar criatura

`PATCH {{baseUrl}}/creatures/ID_CRIATURA/squad`

```json
{ "active": false }
```

Después prueba `{ "active": true }`. Esperado: cambia `inSquad`.

### 8.2 Máximo de seis

Para preparar siete criaturas sin depender de capturas aleatorias, ejecuta en la base de pruebas (sustituye el ID del jugador):

```sql
SET @pid = PLAYER_ID_DE_LA_PRUEBA;
INSERT INTO PlayerCreature (player_id, species_id, level, experience, health, max_health, attack, defense, in_squad)
SELECT @pid, s.id, 1, 0, s.base_health, s.base_health, s.base_attack, s.base_defense, 0
FROM CreatureSpecies s
WHERE s.name IN ('Bramblet','Cindercub','Aquaff','Voltkit','Mossback','Pebblit','Frostfin')
AND NOT EXISTS (SELECT 1 FROM PlayerCreature pc WHERE pc.player_id=@pid AND pc.species_id=s.id);
UPDATE PlayerCreature SET in_squad = 0 WHERE player_id = @pid;
UPDATE PlayerCreature SET in_squad = 1 WHERE player_id = @pid ORDER BY id LIMIT 6;
```

Con seis criaturas activas, intenta activar una séptima:

`PATCH {{baseUrl}}/creatures/ID_CRIATURA_SEPTIMA/squad`

```json
{ "active": true }
```

Esperado: HTTP 400. Para preparar este caso sin depender de capturas aleatorias, crea/ajusta registros de prueba en `PlayerCreature` y deja seis con `in_squad=1`.

### 8.3 Renombrar

`PATCH {{baseUrl}}/creatures/ID_CRIATURA/nickname`

```json
{ "nickname": "Chispa" }
```

Esperado: apodo actualizado. Para quitarlo:

```json
{ "nickname": null }
```

Apodo mayor de 80 caracteres: HTTP 400.

### 8.4 Liberar

Primero desactiva una criatura para que no esté en el equipo. Después:

`DELETE {{baseUrl}}/creatures/ID_CRIATURA`

Sin body. Esperado: criatura eliminada de la colección y evento registrado. Intentar liberar una criatura activa del equipo: HTTP 409.

## 9. Integración externa e historial

### 9.1 PokeAPI

`GET {{baseUrl}}/integrations/creatures/pikachu`

Esperado: datos externos adaptados (nombre, tipos, estadísticas base e imagen). Nombre no válido: HTTP 400; especie inexistente: HTTP 404; si PokeAPI no responde: HTTP 503/502.

### 9.2 Historial

`GET {{baseUrl}}/players/me/history?limit=50`

Esperado: eventos de registro, exploración, objetos, encuentros, captura, combate, curación y portales según las acciones realizadas.

## 10. Autorización, integridad y datos manipulados

### 10.1 Crear jugador B

`POST {{baseUrl}}/auth/register`

```json
{
  "email": "jugador.b@example.com",
  "password": "ClaveSegura456",
  "name": "JugadorB"
}
```

Guarda su token como `tokenB`.

### 10.2 A no puede leer/modificar recursos de B y viceversa

Usa `tokenB` para consultar el encuentro, criatura o combate de A. Esperado: HTTP 404 o 400 según el recurso. Repite a la inversa. Ningún endpoint debe aceptar `userId` o `playerId` en el body para cambiar el propietario.

### 10.3 Manipular dinero, experiencia y progreso desde el cliente

Consulta el dinero/experiencia actuales. Envía una petición de movimiento con campos extra:

`POST {{baseUrl}}/players/me/move`

```json
{
  "tileX": 3,
  "tileY": 5,
  "money": 999999,
  "experience": 999999,
  "level": 99,
  "progress": { "story_gate": true }
}
```

Esperado: solo se procesa el movimiento; dinero, experiencia, nivel y progreso permanecen iguales. Las recompensas solo se modifican mediante las reglas del backend.

### 10.4 Requisito `requiredFlag` (prueba controlada)

Para verificar la regla aunque los portales iniciales no requieren bandera, configura temporalmente un portal:

```sql
UPDATE Portal SET required_flag = 'story_gate' WHERE id = 'portal01';
UPDATE Player SET progress = JSON_OBJECT() WHERE id = PLAYER_ID_DE_LA_PRUEBA;
```

Intenta cruzarlo: HTTP 403. Luego configura la bandera mediante SQL de prueba:

```sql
UPDATE Player SET progress = JSON_OBJECT('story_gate', true) WHERE id = PLAYER_ID_DE_LA_PRUEBA;
```

La condición de bandera debe dejar de bloquear el acceso (si el nivel y los demás requisitos también se cumplen). Restaura `required_flag = NULL` al terminar.

## 11. Seguridad, errores y documentación

- `GET /api/players/me` sin token: HTTP 401.
- Token mal formado o expirado: HTTP 401.
- JSON inválido o campos incorrectos: HTTP 400.
- Ruta inexistente: HTTP 404 con respuesta JSON.
- Repetir una acción incompatible con el estado actual (capturar dos veces, explorar con encuentro activo, iniciar dos combates): HTTP 409.
- Comprueba que la respuesta no exponga stack traces, contraseñas, hashes ni secretos.
- Comprueba que el header `X-Request-Id` aparece en las respuestas y que el servidor imprime logs JSON por petición y errores.
- Abre `http://localhost:3004/api-docs`; verifica que se listan las operaciones de autenticación, jugador, mundo, exploración, encuentros, combate, criaturas, inventario y PokeAPI, con parámetros, cuerpos y seguridad JWT.
- Revisa que `helmet`, CORS y rate limit estén activos. Para comprobar rate limit, supera 300 solicitudes en 15 minutos y espera HTTP 429.

## 12. Criterio de aprobación

Marca cada sección como aprobada solo después de comprobar tanto el caso válido como el caso negativo indicado. Las pruebas que requieren `UPDATE` SQL son fixtures controlados para reproducir estados (nivel alto, turno enemigo, encuentro expirado, salud baja o bandera); no son operaciones disponibles para el cliente ni deben hacerse en producción.
