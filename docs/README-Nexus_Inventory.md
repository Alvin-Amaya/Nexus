# Nexus · Sistema de inventario

Paquete **independiente** con el inventario completo de Nexus: 46 objetos con iconos propios, interfaz gráfica, uso de curaciones, captura de criaturas con cápsulas, botín por criatura, guardado y los módulos que Nexus todavía no tiene (salud del jugador y equipo de criaturas capturadas). **No modifica ni contiene cambios en el proyecto original ni en el paquete de criaturas**; tú decides cuándo integrarlo ([§7](#7-cómo-conectarlo-con-nexus-sin-hacerlo-aún)).

## 1. Cómo ver la vista previa

Abre **`preview/index.html`** con doble clic (no necesita servidor).

- Un escenario simulado con un jugador (cuadrado rojo, como en Nexus) y una criatura salvaje, con el inventario encima. Pulsa **I** sobre el juego o el botón «Abrir / cerrar».
- **▶ Demo guiada** (≈35 s): abre el inventario, usa una poción en el jugador, cura a una criatura del equipo, lanza una Cápsula Natural contra Ignis y recorre el resto de categorías.
- Paneles de prueba: dañar/envenenar/ralentizar al jugador, dañar o debilitar al equipo, hacer aparecer cualquiera de las **25 criaturas** con la vida que quieras, dar objetos, «derrotar» una criatura (botín), guardar/cargar y ver el JSON de guardado. Un registro muestra cada evento.
- Imágenes: `preview/presentacion_inventario.png` (la interfaz paso a paso) y `preview/catalogo_objetos.png` (los 46 objetos).

## 2. Estructura del paquete

```
Nexus_Inventory/
├─ src/
│  ├─ config.js                    ← ASSET_BASE (ruta de assets/)
│  ├─ index.js                     ← reexporta todo lo necesario
│  ├─ starterKit.js                ← objetos iniciales de ejemplo
│  ├─ items/                       ← DEFINICIONES de objetos
│  │   ├─ ItemRegistry.js          ← registro + validación (añadir objetos/categorías)
│  │   ├─ categories.js            ← categorías y rarezas
│  │   ├─ healing.js capsules.js special.js materials.js collectibles.js quest.js
│  │   ├─ describe.js              ← textos de efecto para la interfaz
│  │   ├─ iconData.js              ← id → icono (GENERADO)
│  │   └─ index.js                 ← createDefaultRegistry()
│  ├─ inventory/
│  │   ├─ Inventory.js             ← cantidades, límites, orden
│  │   ├─ InventoryController.js   ← usar / tirar objetos (la única puerta)
│  │   ├─ InventorySave.js         ← serializar, restaurar, localStorage
│  │   └─ ui/ InventoryUI.js theme.js drawUtils.js IconCache.js   ← interfaz en canvas
│  ├─ systems/                     ← módulos independientes de juego
│  │   ├─ HealthEntity.js PlayerVitals.js CreatureRoster.js     ← salud y equipo
│  │   ├─ ItemEffects.js EffectManager.js                       ← efectos de objetos
│  │   ├─ CaptureSystem.js LootSystem.js                        ← captura y botín
│  │   └─ Emitter.js Rng.js
│  ├─ data/creatureCatalog.js      ← las 25 criaturas: tipos, tasa de captura, vida
│  └─ integration/ NexusAdapters.js installInventory.js         ← conexión con Nexus
├─ assets/
│  ├─ healing/ capsules/ special/ materials/ collectibles/ quest/   ← 46 iconos 16×16
│  └─ creatures/                   ← 25 sprites (copia, solo para miniaturas/animación de la interfaz)
├─ preview/                        ← index.html, preview.css, preview.js, inventory.bundle.js, 2 PNG
├─ tools/                          ← generate_icons.py, build_preview_bundle.py, make_presentation.py,
│                                    test_inventory.mjs, integration_check/ (prueba opcional con tu Nexus)
└─ README.md
```

## 3. Objetos desarrollados (46)

Cada objeto tiene **nombre, descripción, icono, cantidad (en el inventario) y efecto funcional**. Los PS son valores de partida (el jugador usa 100 PS por defecto; las criaturas, 10–400).

### A. Curaciones (9)

| Objeto | `id` | Rareza | Máx. | Efecto |
|---|---|---|---|---|
| Poción Menor | `potion_small` | Común | 99 | Restaura 20 PS |
| Poción de Salud | `potion` | Común | 99 | Restaura 50 PS |
| Poción Mayor | `potion_large` | Poco común | 50 | Restaura 120 PS |
| Elixir Nexus | `elixir` | Raro | 20 | Restaura toda la salud; Cura: todos los estados |
| Bálsamo Purificador | `balm` | Poco común | 50 | Cura: Veneno, Quemadura, Congelación, Ralentizado |
| Caldo de Setas | `mushroom_stew` | Común | 30 | Restaura 40 PS; Cura: Veneno |
| Néctar de Musgo | `moss_nectar` | Poco común | 30 | Regenera 4 PS/s durante 10 s |
| Pluma Solar | `solar_feather` | Raro | 20 | Revive a una criatura con 50 % de PS |
| Lágrima de Luminan | `luminan_tear` | Épico | 5 | Revive a una criatura con 100 % de PS; Elimina estados |

### B. Cápsulas de captura (11)

Cada cápsula tiene **efectividad** (multiplicador), y algunas **características particulares**: afinidad por tipos, bonus de sigilo, curación al capturar o captura garantizada. Funcionan con las **25 criaturas** (ver [§6](#6-compatibilidad-con-las-25-criaturas)).

| Objeto | `id` | Rareza | Máx. | Efecto |
|---|---|---|---|---|
| Cápsula Común | `capsule_basic` | Común | 99 | Multiplicador ×1 |
| Supercápsula | `capsule_super` | Poco común | 99 | Multiplicador ×1.5 |
| Ultracápsula | `capsule_ultra` | Raro | 50 | Multiplicador ×2.5 |
| Cápsula Natural | `capsule_natural` | Poco común | 50 | Multiplicador ×1; Afinidad ×2.2: Planta, Hongo, Madera |
| Cápsula Glacial | `capsule_glacial` | Poco común | 50 | Multiplicador ×1; Afinidad ×2.4: Hielo |
| Cápsula Solar | `capsule_solar` | Poco común | 50 | Multiplicador ×1; Afinidad ×2.4: Fuego, Luz |
| Cápsula Umbral | `capsule_umbral` | Poco común | 50 | Multiplicador ×1; Afinidad ×2.2: Espectro, Insecto, Duende |
| Cápsula Terrestre | `capsule_terrestrial` | Poco común | 50 | Multiplicador ×1; Afinidad ×2.2: Roca, Bestia, Anfibio |
| Cápsula Sigilo | `capsule_stealth` | Raro | 30 | Multiplicador ×1; ×3 si la criatura no te ha detectado |
| Cápsula Sanadora | `capsule_healing` | Raro | 30 | Multiplicador ×1.3; Cura por completo al capturar |
| Cápsula Nexus | `capsule_nexus` | Legendario | 5 | Captura garantizada |

### C. Otros objetos

**Especiales** (potenciadores y utilidades):

| Objeto | `id` | Rareza | Máx. | Efecto |
|---|---|---|---|---|
| Tónico de Vigor | `vigor_tonic` | Poco común | 30 | Velocidad ×1.3 durante 30 s |
| Escudo de Corteza | `bark_shield` | Poco común | 30 | Daño recibido ×0.65 durante 30 s |
| Piedra de Retorno | `return_stone` | Raro | 10 | La piedra brilla y el mundo se desvanece… |
| Cebo Dulce | `sweet_bait` | Poco común | 30 | Captura ×1.5 durante 60 s |

**Materiales** (se obtienen de las criaturas):

| Objeto | `id` | Rareza | Máx. | Efecto |
|---|---|---|---|---|
| Resina de Ámbar | `amber_resin` | Común | 99 | _no usable (se guarda)_ |
| Cera Eterna | `eternal_wax` | Poco común | 99 | _no usable (se guarda)_ |
| Esporas Secas | `dry_spores` | Común | 99 | _no usable (se guarda)_ |
| Fibra de Musgo | `moss_fiber` | Común | 99 | _no usable (se guarda)_ |
| Cristal de Escarcha | `frost_crystal` | Poco común | 99 | _no usable (se guarda)_ |
| Espina de Cactus | `cactus_thorn` | Común | 99 | _no usable (se guarda)_ |
| Corteza Viva | `living_bark` | Común | 99 | _no usable (se guarda)_ |
| Placa de Quitina | `chitin_plate` | Poco común | 99 | _no usable (se guarda)_ |
| Púa de Erizo | `hedgehog_quill` | Común | 99 | _no usable (se guarda)_ |

**Coleccionables** (se guardan; espacio para tu colección):

| Objeto | `id` | Rareza | Máx. | Efecto |
|---|---|---|---|---|
| Moneda Antigua | `ancient_coin` | Poco común | 99 | _no usable (se guarda)_ |
| Fósil Espiral | `fossil_spiral` | Raro | 9 | _no usable (se guarda)_ |
| Sello del Santuario | `sanctuary_seal` | Épico | 1 | _no usable (se guarda)_ |
| Flor de Piedra | `stone_flower` | Raro | 9 | _no usable (se guarda)_ |
| Fragmento de Nexus | `nexus_shard` | Épico | 99 | _no usable (se guarda)_ |
| Pluma de la Suerte | `lucky_feather` | Raro | 1 | _no usable (se guarda)_ |

**Misión** (no se pueden usar ni tirar; los 4 núcleos los sueltan los jefes):

| Objeto | `id` | Rareza | Máx. | Efecto |
|---|---|---|---|---|
| Llave del Santuario | `sanctuary_key` | Raro | 1 | _no usable (se guarda)_ · no se puede tirar |
| Carta de Aurelio | `aurelio_letter` | Poco común | 1 | _no usable (se guarda)_ · no se puede tirar |
| Mapa del Desierto | `desert_map` | Poco común | 1 | _no usable (se guarda)_ · no se puede tirar |
| Núcleo de Luminan | `core_luminan` | Épico | 1 | _no usable (se guarda)_ · no se puede tirar |
| Núcleo de Bolso | `core_bolso` | Épico | 1 | _no usable (se guarda)_ · no se puede tirar |
| Núcleo de Ámbar | `core_ambar` | Épico | 1 | _no usable (se guarda)_ · no se puede tirar |
| Núcleo de Fenrir | `core_fenrir` | Épico | 1 | _no usable (se guarda)_ · no se puede tirar |

## 4. Funcionalidades implementadas

- **Inventario** (`Inventory`): añadir/quitar con cantidades, límite por objeto (`stackMax`), capacidad por categoría, sobrante informado (`overflow`), rechazo de objetos inexistentes o cantidades inválidas, ordenación (original / nombre / cantidad / rareza), eventos `changed/added/removed`.
- **Uso de objetos** (`InventoryController.use`): valida que el objeto exista, que quede alguno, que sea usable y que el destino sea válido; **solo se gasta la unidad si el efecto se aplica** (p. ej. una poción con la vida llena o una cápsula sin criatura a tu alcance no se consumen). Tirar objetos (`discard`) respeta los de misión.
- **Efectos**: curar (fijo y/o %), curar estados, regeneración por segundo, revivir, potenciadores temporales (velocidad, daño recibido, bonus de captura), eventos para el juego (p. ej. Piedra de Retorno) y captura. Efectos nuevos con `ItemEffects.register`.
- **Salud y estados**: `PlayerVitals` y los miembros del equipo comparten `HealthEntity` (PS, debilitado, revivir, estados `poison/burn/freeze/slow`).
- **Captura** (`CaptureSystem`): probabilidad = tasa base de la especie × factor de vida × multiplicador (cápsula × afinidad × sigilo × cebo), con 3 «sacudidas»; reglas para jefes (solo con ≤ 25 % de vida) y para Aurelio (nunca). Las criaturas capturadas pasan al **equipo** (6) o a la **caja** (100) con su vida actual.
- **Botín** (`LootSystem`): tablas para las 25 criaturas; se conecta a `CreatureBase.events` y añade los objetos al derrotarlas.
- **Guardado**: `serialize/restore` (inventario + salud + equipo) y `LocalSaveStore`; ignora objetos o especies que ya no existan.
- **Interfaz**: ventana con 6 pestañas, lista con iconos/nombres/cantidades y barra de desplazamiento, panel de detalle (icono grande, rareza, descripción, efectos, efectividad y probabilidad contra la criatura cercana), botones **USAR/LANZAR** y **TIRAR**, tira de equipo con salud y estados, selector de destino, animación de captura, efectos activos, mensajes. Teclado y ratón.

### Controles

| Acción | Teclado | Ratón |
|---|---|---|
| Abrir / cerrar | `I` · `Esc` | botón × · clic fuera |
| Cambiar de categoría | `←` `→` · `Tab` | clic en la pestaña |
| Elegir objeto | `↑` `↓` · `Re Pág` `Av Pág` · `Inicio` `Fin` | clic · rueda |
| Usar / lanzar | `Enter` · `Espacio` · `E` | botón USAR · doble clic |
| Tirar 1 | `Supr` · `Retroceso` · `X` | botón TIRAR 1 |
| Ordenar | `S` | botón «Orden» |
| Selector de destino | `↑` `↓` · `Enter` · `Esc` | clic en el destino |

## 5. Cómo funciona

```
 InventoryUI ──► InventoryController.use(id, destino)
                    │ valida: existe · queda · usable · destino válido
                    ├─► ItemEffects[effect.type].validate()  → ¿se puede?  (sin gastar)
                    ├─► ItemEffects[effect.type].apply()     → efecto sobre:
                    │      · HealthEntity (jugador / miembro del equipo)   heal · cure · regen · revive
                    │      · EffectManager (potenciadores y regeneración)  buff · regen
                    │      · CaptureSystem + CreatureRoster                capture
                    │      · game.* (tus hooks)                            event
                    └─► Inventory.remove(id, 1)  solo si el efecto se aplicó
```

- **Definir un objeto** es solo datos (`items/*.js`); el comportamiento viene de su `effect.type`.
- **Captura**: `chance = tasaBase × (1.5 − 1.15 × vida/vidaMáx) × cápsula × afinidad × sigilo × cebo`, limitada a 2–97 %. Se resuelve con 3 comprobaciones de probabilidad `chance^(1/3)`; la Cápsula Nexus (garantizada) ignora la tirada pero no las reglas. Con la criatura salvaje a tu alcance, la interfaz muestra «Contra X: NN %».
- **Sigilo** usa `creature.state === 'idle'` (el estado por defecto de las criaturas de Nexus) o tu propio `game.isUnaware(creature)`.
- **Criatura capturada**: `removeCapturedCreature` la marca (`captured`, `hostile=false`, `dead=true`, `deathTime=0`) para que use el fundido y la retirada que ya tiene `CreatureBase`. No se llama a `die()`, así que **no hay botín** ni evento de muerte.
- **Estado «Ralentizado»**: los golpes de las criaturas bajan `player.speed` (`Status.apply`). El inventario lo detecta (`player.__nxSlow`) y el Bálsamo/Elixir lo curan restaurando la velocidad.

## 6. Compatibilidad con las 25 criaturas

`src/data/creatureCatalog.js` contiene las 25 (mismos `id` que `Nexus_Creatures/creatures/index.js`), con tipos, tasa de captura base, vida y rol. `LootSystem` tiene tabla para las 25 (Aurelio: ninguna). Una especie nueva se añade con `defaultCatalog.register({...})`.

**Tipos y afinidades:** Planta, Hongo, Madera → Cápsula Natural · Hielo → Glacial · Fuego, Luz → Solar · Espectro, Insecto, Duende → Umbral · Roca, Bestia, Anfibio → Terrestre.

| Criatura | Rol | Tipos | Tasa de captura | ¿Capturable? | Botín al derrotarla |
|---|---|---|---|---|---|
| Luminan (`luminan`) | **Jefe** | Fuego, Luz | 0.10 | sí, con ≤ 25 % de vida | core_luminan 100%, eternal_wax 100% ×2-4, potion_large 60%, capsule_ultra 30%, luminan_tear 15% |
| Bolso (`bolso`) | **Jefe** | Hongo, Anfibio | 0.10 | sí, con ≤ 25 % de vida | core_bolso 100%, dry_spores 100% ×2-4, potion_large 60%, capsule_natural 40%, solar_feather 20% |
| Ámbar (`ambar`) | **Jefe** | Hielo, Bestia | 0.08 | sí, con ≤ 25 % de vida | core_ambar 100%, frost_crystal 100% ×3-5, elixir 30%, capsule_glacial 40%, nexus_shard 25% |
| Aurelio (`aurelio`) | **Protector** | Bestia | 0.00 | **NO** (protector de la Aldea) | — |
| Fenrir (`fenrir`) | **Jefe** | Insecto | 0.08 | sí, con ≤ 25 % de vida | core_fenrir 100%, chitin_plate 100% ×2-4, elixir 30%, capsule_ultra 30%, ancient_coin 50% ×1-3 |
| Bartolomeo (`bartolomeo`) | común | Bestia | 0.50 | sí | hedgehog_quill 60% ×1-2, potion_small 20% |
| Gactus (`gactus`) | común | Planta, Bestia | 0.40 | sí | cactus_thorn 70% ×1-3, capsule_basic 15% |
| Gatongo (`gatongo`) | común | Hongo, Bestia | 0.45 | sí | dry_spores 60% ×1-2, mushroom_stew 12% |
| Ignis (`ignis`) | común | Planta | 0.55 | sí | moss_fiber 60% ×1-2, potion_small 15% |
| Kira (`kira`) | común | Hongo | 0.45 | sí | dry_spores 60% ×1-2, potion_small 15% |
| Manuelitos (`manuelitos`) | común | Roca, Planta | 0.30 | sí | amber_resin 30%, stone_flower 6%, potion 12% |
| Planta 1 (`planta1`) | común | Planta | 0.30 | sí | moss_fiber 50% ×1-2, amber_resin 25%, balm 10% |
| Planta 2 (`planta2`) | común | Planta | 0.35 | sí | dry_spores 40%, moss_fiber 40%, balm 10% |
| Producto 666 (`producto666`) | común | Espectro, Insecto | 0.25 | sí | ancient_coin 15%, capsule_umbral 8%, potion_small 15% |
| Tizón (`tizon`) | común | Roca, Planta | 0.15 | sí | moss_fiber 80% ×2-3, living_bark 50%, amber_resin 30%, potion_large 15% |
| Vórtice (`vortice`) | común | Madera | 0.25 | sí | living_bark 80% ×1-3, amber_resin 25%, potion 15% |
| Zenits (`zenits`) | común | Duende | 0.40 | sí | moss_fiber 30%, potion_small 25%, capsule_basic 20%, lucky_feather 1% |
| Bartolomeo Nevado (`bartolomeo_nevado`) | común | Bestia, Hielo | 0.45 | sí | hedgehog_quill 50% ×1-2, frost_crystal 15%, potion_small 20% |
| Ignis Violeta (`ignis_violeta`) | común | Planta | 0.45 | sí | moss_fiber 50% ×1-2, dry_spores 20%, moss_nectar 8% |
| Ignis Dorado (`ignis_dorado`) | común | Planta, Luz | 0.40 | sí | moss_fiber 50% ×1-2, amber_resin 30%, capsule_super 8% |
| Kira Escarcha (`kira_escarcha`) | común | Hongo, Hielo | 0.38 | sí | dry_spores 40%, frost_crystal 30%, potion_small 15% |
| Manuelitos Nieve (`manuelitos_nieve`) | común | Roca, Hielo | 0.27 | sí | frost_crystal 40%, stone_flower 6%, potion 12% |
| Manuelitos Pilar (`manuelitos_pilar`) | común | Roca | 0.22 | sí | amber_resin 30%, fossil_spiral 8%, potion 10% |
| Planta 2 Escarchada (`planta2_escarchada`) | común | Planta, Hielo | 0.30 | sí | frost_crystal 35%, moss_fiber 30%, balm 10% |
| Zenits Arenas (`zenits_arenas`) | común | Duende | 0.35 | sí | cactus_thorn 40%, potion_small 25%, capsule_basic 20%, ancient_coin 10% |

## 7. Cómo conectarlo con Nexus (sin hacerlo aún)

> Solo documentación: este paquete no ha tocado tu proyecto.

**Camino rápido (recomendado) — 3 pasos:**

1. **Copiar** `src/` → `Nexus-master/src/inventory/src/` y `assets/` → `Nexus-master/src/inventory/assets/`. (Si prefieres otra ubicación: `setAssetBase('./ruta/assets/')` de `src/config.js`. Puedes borrar `assets/creatures/` si ya usas los sprites de las criaturas, pero entonces las miniaturas de la interfaz dejarán de verse.)
2. **Instalar** en `src/game.js`, después de `stage.load(gameState)` y `gameEngine.changeStage(name)`:
   ```js
   import { installInventory } from './inventory/src/integration/installInventory.js';
   import { CreatureBase } from './creatures/index.js';            // solo si ya integraste las criaturas
   // ...
   const inv = installInventory({
       engine: gameEngine, stages: [stage], player: gameState.player,
       creatureEvents: CreatureBase.events,                        // botín al derrotar criaturas
       eventHandlers: { 'return-home': () => { /* teletransportar a la Aldea */ } }
   });
   inv.inventory.add('potion', 3);                                 // dar objetos desde tu lógica
   ```
3. **Listo:** `I` abre/cierra el inventario y el mundo se pausa mientras está abierto.

`installInventory` envuelve **en tiempo de ejecución** `stage.update` y `stage.render` de las escenas que le pases (no edita `gameEngine.js`), añade vida al `Player` **solo si no la tiene** (`player.hp`, `player.maxHp`, `player.takeDamage` y `player.vitals`), conecta el ratón/teclado al canvas y devuelve `{ inventory, vitals, roster, effects, controller, ui, captureSystem, registry, wrapStage, ... }`. Opciones: `starter` (kit inicial), `saveKey` (autoguardado en localStorage), `playerHp`, `captureRange`, `toggleKey`, `registry` propio. Si cargas más mapas, `inv.wrapStage(stage)` para cada uno.

**Archivos del original implicados:** `src/game.js` (donde se instala) y, solo para importar, `src/gameEngine/gameEngine.js`. No se modifican `mapLoader.js`, `tileRenderer.js`, los mapas ni `Player`/`Stage`. La interfaz se dibuja **en el canvas**, así que no depende del `<div class="ui-layer">` ni del CSS (el CSS actual apunta a ids `#game-container`/`#ui-layer`, mientras el HTML usa clases).

**Camino manual** (si quieres controlar cada pieza): crea `Inventory`, `PlayerVitals`, `CreatureRoster`, `EffectManager`, `CaptureSystem`, un `InventoryController` y un `InventoryUI`; llama a `ui.update(dt)` y `ui.draw(ctx)` en tu bucle (después de dibujar el mundo), `ui.bindInput(canvas)` y, en el update del juego, `controller.update(dt)` y `syncPlayerSpeed(player, effects)`. `installInventory.js` es un ejemplo completo de ese cableado.

## 8. Interfaces con criaturas, salud y captura

El inventario no importa nada del motor ni de las criaturas: se comunica con ellos por estos contratos.

| Contrato | Qué debe cumplir | Quién lo cumple hoy |
|---|---|---|
| **Destino de curación** (`HealthTarget`) | `name`, `hp`, `maxHp`, `fainted`, `ratio`, `heal(n)`, `revive(ratio)`, `activeStatuses()`, `cureStatus(lista\|'all')` | `PlayerVitals` y `PartyMember` (heredan `HealthEntity`). Si algún día `Player` tiene su propia vida, impleméntalo y pásalo como `vitals`. |
| **Criatura salvaje** (`CreatureLike`) | `id` (de la especie), `name`, `hp`, `maxHp`; opcionales `state`, `dead`, `captured` | Cualquier `CreatureBase` de Nexus_Creatures, tal cual. |
| **Player** (motor) | `x`, `y`, `speed` | `Player` original. El adaptador añade `hp/maxHp/takeDamage/vitals` y lee `__nxSlow/__nxBaseSpeed` (de `Status`). Las criaturas ya llaman a `player.takeDamage(amount, source)`. |
| **Eventos de criaturas** | `events.addEventListener('creature-died', e => e.detail.creature)` | `CreatureBase.events` → `LootSystem.attach`. |
| **Retirar una criatura capturada** | `game.onCaptured(creature, member, result)` | `removeCapturedCreature` (usa el fundido de `CreatureBase`). |
| **Hooks del juego** (`game`, todos opcionales) | `getCaptureTarget()`, `onCaptured()`, `canHandleEvent(name)`, `emitGameEvent(name, payload)`, `isUnaware(creature)` | `createNexusGame` los implementa para Nexus (`nearestCreature` en un radio de 96 px). |

Eventos que emite el controlador (`controller.on(...)`): `used`, `use-failed`, `discarded`, `captured`, `capture-failed`, `item-event`, `loot`. Para **dar objetos** desde misiones/cofres: `inventory.add(id, qty)`; para **leer** el estado: `inventory.count(id)`, `inventory.has(id)`.

## 9. Ampliar el sistema

```js
// Objeto nuevo (curación)
registry.register({ id: 'mega_potion', name: 'Mega Poción', description: 'Cura muchísimo.', category: 'healing',
                    icon: 'healing/potion_large.png', rarity: 'rare', stackMax: 20, effect: { type: 'heal', flat: 300 } });
// Categoría nueva (aparece como una pestaña más)
registry.registerCategory({ id: 'tools', label: 'Herramientas', short: 'Útiles', color: '#9aa0b8' });
// Efecto nuevo
ItemEffects.register('teleport', { targets: 'none', apply: (def, t, ctx) => { ctx.emit('item-event', { name: 'teleport', itemId: def.id }); return { ok: true, message: '¡Puf!' }; } });
// Especie nueva para capturar
defaultCatalog.register({ id: 'mi_bicho', name: 'Mi Bicho', types: ['bestia'], captureRate: 0.4, maxHp: 30, sprite: { fw: 16, fh: 16 } });
```
Cada definición se **valida al registrarla** (id, textos, categoría, rareza, icono, `stackMax`, efecto conocido, cápsula con `multiplier`); si algo falla, el error es inmediato. Iconos propios: PNG 16×16 con fondo transparente en cualquier carpeta de `assets/` (ruta en `icon`).

## 10. Dependencias

- **Ninguna librería externa.** JavaScript con módulos ES + Canvas 2D, igual que Nexus (necesita servirse por HTTP como el propio juego; la vista previa usa un bundle para abrirse por `file://`).
- Del motor solo se usa, en `installInventory`, `engine.canvas`, `engine.currentStage`/`engine.stages`, `stage.update(dt)` y `stage.render(ctx)`; del jugador, `x`, `y`, `speed`.
- Opcionales: Python 3 + Pillow (regenerar iconos/imágenes), Node ≥ 18 (tests), Playwright (prueba de integración).

## 11. Verificación realizada

- `node --experimental-default-type=module tools/test_inventory.mjs` → **664 comprobaciones OK**: 46 objetos válidos con icono 16×16; cantidades/límites/guardado; cada efecto (curar, estados, regeneración, revivir, potenciadores, eventos); **las 25 criaturas × 11 cápsulas** (reglas de jefes y de Aurelio, afinidades, sigilo, tasa observada ≈ probabilidad predicha, Cápsula Nexus); botín de las 25; interfaz completa con canvas simulado (teclado, ratón, selector, animación de captura, categoría nueva).
- **Vista previa** abierta por `file://` en Chromium (sin errores de consola) y **demo guiada** completa.
- **Integración real** con `tools/integration_check/run.py`: en un sandbox temporal con **tu Nexus original** y **las criaturas reales** (20/20): se abre con `I`, el mundo se pausa, una criatura real daña al jugador (`takeDamage` → `PlayerVitals`), el Bálsamo cura la ralentización real, el Tónico cambia `player.speed`, la Cápsula Nexus captura a un Zenits real y desaparece del mapa sin botín, Fenrir exige ≤ 25 % de vida, Aurelio no se puede capturar, derrotar a Luminan da su Núcleo, y la Piedra de Retorno llega a tu manejador.
  ```
  python3 tools/integration_check/run.py --nexus RUTA/Nexus-master/src --creatures RUTA/Nexus_Creatures
  ```
  (usa copias temporales; no toca tus carpetas). Tras tu integración real puedes adaptar su `test.html`.

## 12. Notas y límites

- **Equilibrio:** los números (curaciones, tasas de captura, botín) son una base razonable, no un balance final.
- **Sin vida en `Player`:** por eso existe `PlayerVitals` (100 PS por defecto). Los estados `poison/burn/freeze` están soportados y se curan, pero **ninguna criatura actual los provoca** (solo `slow`); sirven para futuras mecánicas. Las nubes de esporas de Gatongo/Bolso hacen daño y ralentizan.
- **Miniaturas:** `assets/creatures/` es una **copia** de los sprites del paquete de criaturas, solo para la interfaz; si se mueven, ajusta `ASSET_BASE` o `IconCache`.
- **Equipo capturado:** este paquete guarda y cura al equipo, pero **no incluye combate de criaturas aliadas ni invocarlas al mapa** (eso depende de tu diseño; `CreatureRoster` conserva `speciesId` y vida para hacerlo).
- **Tienda/venta:** cada objeto tiene `value` pero no hay tienda.
- **Pausa:** al estar abierto el inventario se pausa también el tiempo de potenciadores y regeneración.
