# Nexus · Sistema de criaturas (25)

Paquete **independiente**: no contiene ni modifica nada del proyecto Nexus. Incluye el código fuente de 25 criaturas (17 especies + 8 variantes), sus spritesheets, animaciones, una vista previa en HTML y esta documentación. Tú decides cuándo y cómo integrarlas (ver [§7](#7-cómo-integrarlas-en-nexus-sin-hacerlo-aún)).

## 1. Cómo ver la vista previa

Abre **`preview/index.html`** con doble clic (no necesita servidor ni modificar el juego).

- **Galería:** las 25 criaturas animadas, con los **5 personajes especiales separados** (jefes en rojo, protector de la Aldea en verde) de las 20 comunes (variantes marcadas). Se puede elegir animación (caminar / reposo / ataque), dirección y tamaño real del juego (×2).
- **Arena de prueba:** un mapa jugable (5 biomas) que ejecuta la **IA real** de las clases. Mueve el cuadrado rojo (flechas/WASD), ataca con Espacio, haz clic para invocar la criatura elegida o pulsa «Poblar mapa». Sirve para ver ataques, fases de jefe, ralentizaciones, que Aurelio no te daña y que defiende la aldea.
- Imágenes de presentación: `preview/presentacion_25_criaturas.png` y `preview/presentacion_animaciones.png`.

## 2. Estructura del paquete

```
Nexus_Creatures/
├─ creatures/                  ← código fuente (módulos ES, mismo estilo que Nexus)
│  ├─ engineLink.js            ← ÚNICO enlace con el motor (exporta Entity)
│  ├─ CreatureBase.js          ← clase base de todas las criaturas
│  ├─ BossBase.js              ← base de jefes (fases + ataques por guion)
│  ├─ Effects.js               ← Projectile, AreaEffect, Spark, Status, hurtPlayer
│  ├─ spriteData.js            ← medidas de los spritesheets (GENERADO)
│  ├─ index.js                 ← registro de las 25, spawnCreature/spawnAtTile, zonas
│  └─ Luminan.js Bolso.js Ambar.js Aurelio.js Fenrir.js Bartolomeo.js Gactus.js Gatongo.js
│     Ignis.js Kira.js Manuelitos.js Planta1.js Planta2.js Producto666.js Tizon.js Vortice.js Zenits.js
├─ assets/
│  ├─ sprites/<id>.png         ← 25 spritesheets (fondo transparente)
│  └─ animations/<id>.json     ← 25 descriptores de animación (filas, fps, escala)
├─ preview/                    ← index.html, preview.css, preview.js, creatures.bundle.js, 2 PNG
├─ tools/                      ← generate_sprites.py, build_preview_bundle.py, make_presentation.py, test_creatures.mjs
└─ README.md
```

## 3. Las 25 criaturas

Resumen: **5 especiales** + **12 comunes (especies)** + **8 variantes** = **25**. Cada una de las 17 imágenes de referencia tiene su modelo propio; las 8 variantes reutilizan el modelo (clase y sprite base) de una especie con otra paleta y/o parámetros de comportamiento, como permite el encargo. Vida/Vel/Daño son valores de partida para equilibrar.

### 3.1 Jefes y protector de la Aldea (nombres y funciones sin cambios)

| Nombre | Función |
|---|---|
| Luminan | Jefe del Santuario |
| Bolso | Jefe del Bosque |
| Ámbar | Jefe de la Zona Helada |
| Aurelio | Protege la Aldea (no es enemigo) |
| Fenrir | Jefe del Desierto |

| Criatura | Rol | Archivo · clase | Zona(s) | Spritesheet (px de arte) | Vida / Vel / Daño | Comportamiento |
|---|---|---|---|---|---|---|
| Luminan | **JEFE** | `creatures/Luminan.js` · `Luminan` | Santuario | `luminan.png` (24×32) | 260 / 42 / 2 | Gato-vela. 3 fases: bolas de fuego/charcos de cera → anillos de fuego + invoca Ignis Dorado → explosión de cera e infierno en espiral. Llama con halo de luz. |
| Bolso | **JEFE** | `creatures/Bolso.js` · `Bolso` | Bosque | `bolso.png` (24×32) | 300 / 48 / 2 | Rana con sombrero de seta. Salto con onda de choque, nubes de esporas, pisotones en línea, invoca Kira/Gatongo, berrinche con doble anillo. |
| Ámbar | **JEFE** | `creatures/Ambar.js` · `Ambar` | Zona helada (`hielo`) | `ambar.png` (40×28) | 400 / 28 / 3 | Tortuga de astas. Aura de escarcha que ralentiza, abanico de esquirlas, nova de hielo, caparazón invulnerable, ventisca. |
| Aurelio | **PROTECTOR** | `creatures/Aurelio.js` · `Aurelio` | Aldea (`pueblo`) | `aurelio.png` (24×28) | 200 / 56 / 6 | Ogro protector. **No daña al jugador ni puede ser herido por él.** Patrulla, saluda (`interact()`), aplasta a criaturas hostiles en su zona de guardia. |
| Fenrir | **JEFE** | `creatures/Fenrir.js` · `Fenrir` | Desierto | `fenrir.png` (28×32) | 340 / 74 / 3 | Hormiga guerrera. Escudo (daño frontal ×0,25), combo de 3 tajos, embestida, torbellino de arena, invoca aliados, reaparece a la espalda. |

Los jefes son más grandes (huella de 48–64 px, sprites de hasta 80×56 px en juego), tienen barra de vida (`drawBossBar`), 3 fases con cambio visible y ataques con **aviso** (círculos de telegrafiado) antes del golpe. Luminan proyecta un halo de luz con su llama; Bolso salta con sombra y arco; Ámbar emite un aura de escarcha permanente; Fenrir se desvanece y reaparece.

### 3.2 Comunes — especies (12)

| Criatura | Rol | Archivo · clase | Zona(s) | Spritesheet (px de arte) | Vida / Vel / Daño | Comportamiento |
|---|---|---|---|---|---|---|
| Bartolomeo | común | `creatures/Bartolomeo.js` · `Bartolomeo` | Aldea (`pueblo`) | `bartolomeo.png` (16×16) | 14 / 38 / 1 | Erizo tímido: se enrosca, rueda (daño por contacto) y queda mareado. |
| Gactus | común | `creatures/Gactus.js` · `Gactus` | Desierto | `gactus.png` (18×16) | 18 / 55 / 2 | Emboscador camuflado: salta al acercarte; suelta espinas al ser herido. |
| Gatongo | común | `creatures/Gatongo.js` · `Gatongo` | Bosque | `gatongo.png` (18×18) | 16 / 28 / 1 | Tímido: se aleja si te acercas y suelta nubes de esporas (daño + ralentiza). |
| Ignis | común | `creatures/Ignis.js` · `Ignis` | Bosque | `ignis.png` (16×16) | 10 / 85 / 1 | Saltitos; huye. Acorralado/agobiado embiste una vez. |
| Kira | común | `creatures/Kira.js` · `Kira` | Bosque, Santuario | `kira.png` (18×20) | 16 / 34 / 1 | Mantiene la distancia y dispara abanico de 3 esporas (ralentizan). |
| Manuelitos | común | `creatures/Manuelitos.js` · `Manuelitos` | Desierto | `manuelitos.png` (20×18) | 40 / 24 / 2 | Lento y resistente; pisotón con aviso y onda de choque. |
| Planta 1 | común | `creatures/Planta1.js` · `Planta1` | Bosque | `planta1.png` (22×18) | 30 / 0 / 3 | Enraizada. Muerde de cerca (ralentiza) y hace brotar zarzas bajo el jugador. |
| Planta 2 | común | `creatures/Planta2.js` · `Planta2` | Bosque | `planta2.png` (18×24) | 16 / 0 / 1 | Enraizada. Torreta: ráfagas de 2 gotas de ácido. |
| Producto 666 | común | `creatures/Producto666.js` · `Producto666` | Desierto, Santuario | `producto666.png` (24×24) | 12 / 75 / 1 | Voladora (ignora obstáculos): merodea, orbita, avisa y pica. |
| Tizón | común | `creatures/Tizon.js` · `Tizon` | Bosque | `tizon.png` (28×26) | 90 / 30 / 3 | Gigante lento: golpe de puños con aviso; regenera con el musgo. |
| Vórtice | común | `creatures/Vortice.js` · `Vortice` | Bosque | `vortice.png` (22×24) | 40 / 45 / 2 | Peonza: gira en espiral persiguiendo; después queda mareado (+50 % daño recibido). |
| Zenits | común | `creatures/Zenits.js` · `Zenits` | Aldea (`pueblo`) | `zenits.png` (18×22) | 20 / 62 / 1 | Pincha y se retira; huye con poca vida. |

### 3.3 Comunes — variantes (8) y qué comparten

| Criatura | Rol | Archivo · clase | Zona(s) | Spritesheet (px de arte) | Vida / Vel / Daño | Comportamiento |
|---|---|---|---|---|---|---|
| Bartolomeo Nevado | común | `creatures/Bartolomeo.js` · `Bartolomeo` | Zona helada (`hielo`) | `bartolomeo_nevado.png` (16×16) | 16 / 38 / 1 | Misma clase y modelo; rueda más lento pero ralentiza al tocar. |
| Ignis Violeta | común | `creatures/Ignis.js` · `Ignis` | Bosque | `ignis_violeta.png` (16×16) | 12 / 70 / 1 | `mode:'sniper'`: mantiene distancia y dispara polen violeta. |
| Ignis Dorado | común | `creatures/Ignis.js` · `Ignis` | Santuario | `ignis_dorado.png` (16×16) | 10 / 115 / 1 | `mode:'darter'`: rodea al jugador y se lanza a mordisquear. |
| Kira Escarcha | común | `creatures/Kira.js` · `Kira` | Zona helada (`hielo`) | `kira_escarcha.png` (18×20) | 18 / 30 / 1 | 5 esquirlas de hielo en abanico (ralentizan más). |
| Manuelitos Nieve | común | `creatures/Manuelitos.js` · `Manuelitos` | Zona helada (`hielo`) | `manuelitos_nieve.png` (20×18) | 36 / 24 / 2 | Pisotón que ralentiza (`freeze:0.5`). |
| Manuelitos Pilar | común | `creatures/Manuelitos.js` · `ManuelitosPilar` | Santuario, Desierto | `manuelitos_pilar.png` (14×24) | 50 / 0 / 2 | Clase propia `ManuelitosPilar`: centinela inmóvil que lanza piedras. |
| Planta 2 Escarchada | común | `creatures/Planta2.js` · `Planta2` | Zona helada (`hielo`) | `planta2_escarchada.png` (18×24) | 18 / 0 / 1 | Ráfaga de 3 esquirlas que ralentizan. |
| Zenits Arenas | común | `creatures/Zenits.js` · `Zenits` | Desierto | `zenits_arenas.png` (18×22) | 22 / 58 / 1 | `thrower:true`: lanza el tenedor como búmeran y mantiene distancia. |

Grupos que comparten modelo: **Bartolomeo** (2), **Ignis** (3), **Kira** (2), **Manuelitos** (3: pardo, nieve y pilar), **Planta 2** (2), **Zenits** (2). El resto son modelos únicos. Las variantes se definen en el mismo archivo que su especie (constantes `BARTOLOMEO_NEVADO`, `IGNIS_VIOLETA`, …) y se registran en `index.js`.

## 4. Recursos gráficos

- **Estilo:** pixel art con contorno oscuro y vista cenital/3-4 como los tiles de Kenney del proyecto. Se dibuja en «píxeles de arte» (rejilla de 16 px de Nexus) y el juego los amplía ×2 (`scale: 2`, `imageSmoothingEnabled = false`), de modo que cada píxel mide lo mismo que en los mapas. Un sprite común de 16×16 ocupa 32×32 en el mundo (como el jugador); los grandes (Tizón, jefes) sobresalen de su huella.
- **Spritesheet** `assets/sprites/<id>.png`: 4 columnas × 5 filas, fondo transparente.

| Fila | Contenido |
|---|---|
| 0 / 1 / 2 / 3 | abajo / izquierda / derecha / arriba — 4 frames de caminata (el frame 0–1 sirve de reposo) |
| 4 | pose de ataque/habilidad (4 frames, mirando abajo) |

- `assets/animations/<id>.json` describe frame, escala, filas y fps (`walk` 7, `idle` 2, `act` 8). El código usa `spriteData.js` (misma información) para no depender de un `fetch`.
- Tamaños (px de arte): ver columna «Spritesheet» de las tablas. Cada hoja mide `fw×4` por `fh×5`.
- Cada criatura necesita **solo su PNG** (`assets/sprites/<id>.png`); los efectos (proyectiles, áreas, partículas) se dibujan por código, sin imágenes.
- Los sprites son **arte propio generado por script** (`tools/generate_sprites.py`) a partir de tus referencias; no se ha copiado ningún pixel de ellas. Para retocarlos edita las paletas/funciones de ese script y vuelve a ejecutarlo (requiere Pillow), o sustituye los PNG respetando la cuadrícula 4×5.

## 5. Cómo funciona una criatura

Todas heredan de `CreatureBase extends Entity`, así que cumplen lo que el motor exige (`x`, `y`, `update(dt)`, `draw(ctx)`). Los jefes heredan de `BossBase extends CreatureBase`.

**Posición:** `(x, y)` es la esquina de la *huella* cuadrada de `size` px (32 por defecto, igual que el jugador); el sprite se centra en ella y se apoya en su borde inferior.

**Propiedades principales:** `id, name, role ('common'|'boss'|'guardian'), zone, size, hp, maxHp, speed, damage, aggroRange, hostile, flying, hitRadius, facing, state, dead, home, params (ajustes de comportamiento), z (elevación visual), stage, player`.

**Ciclo de `update(dt)`:** temporizadores → `think(dt)` (IA de la subclase) → `integrate(dt)` (movimiento, dash, empuje, colisiones con `stage.isSolid`) → animación → `postUpdate` → daño por contacto si `contactActive()`.

**Hooks para subclases:** `think`, `postUpdate`, `onState`, `onHurt`, `onDeath`, `contactActive`, `modifyDamage`, `drawFx` (bajo el sprite), `drawOver`.

**Métodos útiles** (`CreatureBase`):

| Grupo | Métodos |
|---|---|
| Estado | `setState`, `timer/ready`, `pose(seg)` (muestra la fila de ataque) |
| Percepción | `toPlayer()` → `{dx,dy,dist,nx,ny,angle}`, `playerWithin(r)` |
| Movimiento | `walkTo`, `walkAngle`, `halt`, `wander`, `startDash(angle, speed, seg, onEnd)`, `blocked`, `tryMove` |
| Combate | `takeDamage(n, source)`, `heal`, `die`, `shoot`, `shootAtPlayer`, `fan`, `ring`, `blast(x,y,opts)`, `burst`, `spawnMinion` |
| Dibujo | `draw`, `drawBars`, `drawSpeech`, `say(texto)`, `drawBossBar(ctx)` |

**Efectos (`Effects.js`):** `Projectile` (orbe, esquirla, gota, roca, tenedor-búmeran, espora), `AreaEffect` (`blast` con aviso y golpe único; `cloud` con daño por tick/ralentización; puede atacar a criaturas en vez de al jugador), `Spark` (partícula), `Status` (ralentizar al jugador) y `hurtPlayer` (daño + invulnerabilidad de 0,7 s).

**Jefes (`BossBase`):** `phase` (1–3 según vida), `runScript([{t, fn}], duración)` para definir ataques como guiones temporizados, `behave`, `chooseAttack`, `cooldown`, `onPhase`.

**Interacción con el jugador sin tocar `Player`:**
- Daño: si `Player` define `takeDamage(amount, source)` se llama; siempre se emite el evento `hit-player` en `CreatureBase.events`.
- Ralentización: baja `player.speed` temporalmente y la restaura sola.
- Eventos: `hit-player`, `creature-hurt`, `creature-died`, `phase`.
- Atacar criaturas: `creature.takeDamage(cantidad, jugador)`.

## 6. Dependencias

- **Ninguna librería externa.** JavaScript con módulos ES + Canvas 2D, igual que Nexus.
- Del motor solo se necesita `Entity` (aislado en `creatures/engineLink.js`) y, del `Stage`, estas propiedades que **ya existen**: `entities`, `player`, `isSolid(x,y)`, `mapData.pixelWidth/pixelHeight` y `tileSize`.
- Para regenerar recursos (opcional): Python 3 + Pillow. Para el test headless: Node ≥ 18 (`node --experimental-default-type=module tools/test_creatures.mjs`).

## 7. Cómo integrarlas en Nexus (sin hacerlo aún)

> Esto es solo documentación; el paquete no ha tocado el proyecto.

1. **Copiar** `creatures/` a `Nexus-master/src/creatures/` y `assets/sprites/` a `Nexus-master/src/assets/sprites/` (así la ruta por defecto `../assets/sprites/` desde `creatures/` es correcta). Si prefieres otra carpeta, define `CreatureBase.assetBase = './ruta/a/sprites/'` antes de crear criaturas. *(No hace falta copiar `preview/`, `tools/` ni `assets/animations/`.)*
2. **Conectar con el motor — 1 archivo:** sustituye el contenido de `src/creatures/engineLink.js` por
   `export { Entity } from '../gameEngine/gameEngine.js';`
   (`gameEngine.js` ya exporta `Entity`).
3. **Crear criaturas** — en `src/game.js`, **después de `stage.load(gameState)`**:
   ```js
   import { spawnAtTile } from './creatures/index.js';
   // ...
   stage.load(gameState);
   spawnAtTile(stage, 'luminan', 20, 15);   // columna 20, fila 15 del mapa
   ```
   `spawnCreature(stage, id, x, y)` usa píxeles del mundo. Ambas añaden la criatura a `stage.entities`, por lo que el `Stage` existente ya la actualiza y dibuja. Elige posiciones sobre tiles transitables (`stage.isSolid`). `ZONE_CREATURES` de `index.js` indica qué criaturas encajan en cada mapa (`santuario`, `bosque`, `pueblo`, `desierto`, `hielo`).
4. **(Opcional) Daño al jugador:** añade `takeDamage(amount, source)` a `Player`, o escucha `CreatureBase.events.addEventListener('hit-player', ...)`.
5. **(Opcional) Que el jugador pueda herir criaturas:** desde el código de ataque del jugador, `creature.takeDamage(n, player)`.
6. **(Opcional) Barra de jefe:** tras `stage.render(ctx)`, `if (boss && !boss.dead) boss.drawBossBar(ctx)`.

**Archivos del original implicados:** `src/gameEngine/gameEngine.js` (solo se *importa* `Entity`; no se modifica), `src/game.js` (donde se crean), y `src/data/maps/maps.json` (solo para conocer los nombres de mapa). No se necesita cambiar `mapLoader.js`, `tileRenderer.js` ni los mapas.

**Observaciones sobre el proyecto original** (no modificadas):
- `src/index.html` carga `./gameEngine/loaders.js` y `./gameEngine/characters.js`, que **no existen** en el ZIP (error 404 en consola; no afecta al juego).
- `Stage.update` solo resuelve colisiones del jugador, por eso cada criatura resuelve las suyas (con `stage.isSolid`).
- `Stage.render` dibuja las entidades en el orden del array; si quieres que las criaturas se tapen entre sí según su posición vertical, ordena `entities` por `y` antes de dibujar.
- `mapLoader` solo conserva el objeto `player` de las capas de objetos, así que los puntos de aparición de criaturas hay que indicarlos en código (columna/fila).

## 8. Verificación realizada

- 25 entradas en `CREATURE_REGISTRY`, 25 PNG, 25 JSON; nombres y roles de los 5 especiales sin cambios.
- `tools/test_creatures.mjs`: simulación de 40 s por criatura con colisiones reales (sin excepciones, sin NaN, dentro del mapa, ataca, muere y se retira de la escena) y pruebas específicas de Aurelio (aplasta intrusos, inmune al jugador, nunca lo daña) e Ignis arrinconado.
- Vista previa abierta por `file://` en Chromium sin errores de consola.

## 9. Nota sobre las imágenes de referencia

Varias referencias parecen ilustraciones de terceros (algunas llevan firma). Los sprites de este paquete son una reinterpretación en pixel art, no una copia, pero si Nexus se va a publicar o vender, conviene confirmar los derechos de uso de esas referencias.
