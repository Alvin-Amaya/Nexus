# NEXUS

Videojuego 2D en JavaScript (canvas, sin backend ni base de datos).

## Ejecutarlo

Los módulos ES y `fetch` requieren un servidor HTTP (no funciona abriendo el archivo con `file://`). Desde la raíz del proyecto:

```bash
python3 -m http.server 8080 --directory src      # o: npx http-server src -p 8080
```

Abre `http://localhost:8080/index.html`. Se carga el mapa indicado en `start` de `src/data/maps/maps.json` (el **Santuario**).

Para ver cualquier otro mapa sin tocar código: `index.html?map=bosque`, `?map=pueblo`, `?map=desierto`, `?map=hielo`. `?map=test` carga el mapa heredado (`data/map01.json`, formato `mapMatrix`), que sigue funcionando igual que antes.

Controles: flechas del teclado. El cuadrado rojo es el jugador; la cámara lo sigue y choca con árboles, muros, agua, estatuas, etc.

## Mapas incluidos

| Mapa | Archivo | Tilesets |
|------|---------|----------|
| Santuario (inicial) | `data/maps/santuario.json` | Kenney Roguelike/RPG Pack |
| Bosque encantado | `data/maps/bosque.json` | Kenney Roguelike/RPG Pack |
| Pueblo medieval | `data/maps/pueblo.json` | Kenney Tiny Town + Tiny Farm (+ antorchas del RPG Pack) |
| Desierto de las ruinas | `data/maps/desierto.json` | Kenney Roguelike/RPG Pack |
| Reino de hielo | `data/maps/hielo.json` | Kenney Tiny Ski + Tiny Town |

Todos miden 40×30 tiles de 16 px, dibujados a escala 2 (tiles de 32 px en el mundo, igual que el mapa original). Licencias y procedencia: [`ASSETS_LICENSES.md`](ASSETS_LICENSES.md).

## Cómo funciona

```
src/
├─ index.html, game.js            # game.js carga el mapa del manifiesto (o ?map=)
├─ gameEngine/
│  ├─ gameEngine.js               # GameEngine, Stage (legacy + Tiled con cámara), Entity, Player
│  ├─ mapLoader.js                # carga mapas legacy y mapas Tiled (.json de mapa + .json de tileset + imágenes)
│  └─ tileRenderer.js             # dibuja las capas una sola vez en un canvas offscreen
├─ data/
│  ├─ map01.json                  # mapa heredado (mapMatrix), sin cambios
│  ├─ maps/maps.json              # MANIFIESTO: mapa inicial + lista de mapas
│  ├─ maps/*.json                  # mapas (JSON de Tiled; extensión `.json`)
│  └─ tilesets/*.json              # tilesets (JSON de Tiled, referencian la imagen)
└─ assets/tilesets/<pack>/*.png   # imágenes de los tilesets
```

- `mapLoader` lee el manifiesto, descarga el `.json` del mapa, resuelve los `.json` de tileset y las imágenes **relativos al archivo que los referencia** (igual que Tiled) y cachea las imágenes (un PNG compartido por varios mapas se descarga una vez).
- `Stage` detecta si el mapa es Tiled y, en ese caso, copia en cada frame solo la porción visible del canvas ya dibujado. Si el mapa es menor que la pantalla, lo centra.
- Los errores (mapa inexistente, mapa o imagen que no carga, JSON inválido, formato no soportado) se muestran sobre el canvas y en la consola con la URL afectada.

## Agregar un mapa nuevo con Tiled

Necesitas [Tiled](https://www.mapeditor.org/) (≥ 1.8). No hay que tocar ningún `.js`.

1. **Nuevo mapa** (`Archivo → Nuevo → Nuevo mapa`):
   - Orientación **Ortogonal**, formato de capa de tiles **CSV**, orden de dibujado *Derecha-Abajo*.
   - Tamaño de tile **16 × 16** (si usas otro tamaño, ver *Escala* más abajo).
   - Tamaño del mapa **fijo** (p. ej. 40 × 30). **No** marques "Infinito".
   - Guárdalo en `src/data/maps/` como `nombre.json`.
2. **Tileset**:
   - Para reutilizar uno existente: `Mapa → Añadir tileset externo…` y elige `src/data/tilesets/rpg.json`, `town.json` o `ski.json`.
   - Para uno nuevo: copia el PNG a `src/assets/tilesets/<pack>/`, `Nuevo tileset → Basado en imagen de tileset`, **desmarca "Incrustar en el mapa"**, formato **JSON (.json)** y guárdalo en `src/data/tilesets/`. Indica el *margen* y el *espaciado* correctos del pack (el RPG Pack usa espaciado 1). Solo se admiten tilesets de **una imagen**.
   - El tamaño de tile del tileset debe coincidir con el del mapa.
3. **Capas de tiles**: crea las que quieras; se dibujan de abajo arriba en el orden del panel. Usadas aquí: `ground` (relleno base), `terrain` (superposiciones: caminos, agua, arena), `decor`, `decor2`, `decor3` (objetos). Las capas ocultas no se dibujan.
4. **Punto de aparición del jugador**: crea una **capa de objetos** y añade un **Punto** (`Insertar punto`) llamado `player` colocado en el **centro** de la tile donde debe aparecer. Si falta, el motor avisa en consola y usa la tile transitable más cercana al centro.
5. **Tiles sólidas** (opcional pero recomendado): en el editor del tileset selecciona las tiles que bloquean (árboles, muros, agua) y añade la propiedad personalizada **`solid` (bool) = true**. Se guarda en el `.json`, así que vale para todos los mapas que usen ese tileset.
   > Las tiles sólidas **bloquean al jugador** (y el borde del mapa también). Las colisiones las resuelve `Stage` con una caja un poco menor que el sprite (6 px de margen por lado, constante `COLLISION_INSET`), eje por eje (el jugador se desliza por las paredes) y en subpasos para no atravesar paredes aunque un frame tarde mucho. Si un tileset no define ninguna tile `solid`, el mapa es totalmente transitable. Los mapas heredados (`mapMatrix`) no tienen colisiones, como antes. Consulta puntual: `stage.isSolid(x, y)`.
6. **Registrar el mapa**: añade una línea a `src/data/maps/maps.json`:
   ```json
   { "start": "santuario", "maps": { "...": "...", "cueva": "./cueva.json" } }
   ```
   Cambiar `start` cambia el mapa inicial.
7. **Probar**: `http://localhost:8080/index.html?map=cueva`.

### Escala
Un mapa de tiles de 16 px se dibuja ×2 (32 px por tile en el mundo). Para otro factor, añade a las propiedades del mapa `scale` (int). Si no existe, se calcula `round(32 / tamaño_de_tile)`.

### Límites conocidos
- Solo mapas ortogonales y finitos, tiles cuadradas, tilesets de una imagen y capas de tiles en CSV (no Base64/comprimido). Otros casos fallan con un mensaje claro.
- Se leen capas de tiles y el objeto `player`. Otras capas de objetos se ignoran.
- Se recomienda no pasar de ~100×100 tiles: cada mapa se dibuja entero en un canvas (≈ 3200×3200 px).
- No hay animación de tiles ni transiciones entre mapas.

## Herramientas (opcionales, fuera de `src/`)

- `python3 tools/build_maps.py` regenera los cinco mapas, los `.json` y `maps.json` desde `tools/*.py`. Los mapas incluidos se **compusieron con ese script** (que solo decide qué tile real va en cada celda); no se abrieron en la interfaz de Tiled. Una vez generados se pueden editar libremente en Tiled; si regeneras, se sobrescriben. Requiere Pillow.
- `python3 tools/test_maps.py [carpeta]` (requiere `playwright` + Chromium) levanta un servidor, carga cada mapa **dentro del juego**, y comprueba: carga sin errores, spawn transitable y alcanzable, jugador dibujado donde corresponde, cámara que sigue al jugador, colisiones (simulación de 60 000 pasos por mapa, con `dt` normal y enorme, más una prueba pulsando ↑ 10 s), mapa heredado intacto y mensajes de error (mapa inexistente, imagen o `.json` que falla). Guarda capturas.
