# Licencias y procedencia de los assets gráficos

Todos los gráficos de los mapas son de **Kenney** (https://kenney.nl) y están publicados bajo **Creative Commons CC0 1.0 (dominio público)**: https://creativecommons.org/publicdomain/zero/1.0/ — uso personal y comercial permitido; la atribución **no es obligatoria** (se agradece: "Kenney.nl").

Los PNG se incluyen **sin modificar**. Los mapas (`src/data/maps/*.json`) solo colocan tiles de estos tilesets; no contienen arte propio.

| Pack | Archivo en el proyecto | Uso | Licencia | Página original |
|------|------------------------|-----|----------|-----------------|
| Roguelike/RPG Pack (1700+ tiles, 16×16, espaciado 1 px) | `src/assets/tilesets/kenney-roguelike-rpg/roguelikeSheet_transparent.png` | Santuario, Bosque, Desierto; antorchas-farol del Pueblo | CC0 | https://kenney.nl/assets/roguelike-rpg-pack · https://opengameart.org/content/roguelikerpg-pack-1700-tiles |
| Tiny Town (16×16) | `src/assets/tilesets/kenney-tiny-town/tilemap_packed.png` | Pueblo, Hielo | CC0 | https://kenney.nl/assets/tiny-town · https://opengameart.org/content/tiny-town |
| Tiny Farm (16×16) | `src/assets/tilesets/kenney-tiny-farm/tilemap_packed.png` | Pueblo (huertos, establo, pajares, animales) | CC0 | https://kenney.nl/assets/tiny-farm · https://opengameart.org/content/tiny-farm |
| Tiny Ski (16×16) | `src/assets/tilesets/kenney-tiny-ski/tilemap_packed.png` | Hielo | CC0 | https://kenney.nl/assets/tiny-ski · https://opengameart.org/content/tiny-ski |

## Cómo se obtuvieron (importante)

Desde el entorno donde se preparó esta ampliación **kenney.nl, opengameart.org e itch.io no eran accesibles**, así que los PNG se tomaron de copias (mirrors) en repositorios públicos de GitHub. La licencia CC0 de cada pack se comprobó en su página de OpenGameArt/Kenney; **no se pudo comparar byte a byte** cada PNG con el original de kenney.nl. Si quieres garantía total, descarga el pack oficial y compara el SHA-256.

| Archivo | Obtenido de | Commit | SHA-256 |
|---------|-------------|--------|---------|
| `roguelikeSheet_transparent.png` | https://github.com/DanielSaanu/The-Warehouse — `library/kenney/roguelike-rpg-pack/Spritesheet__roguelikeSheet_transparent.png` | `88abac5c4c95e77f0d10a549b0e9880857ad326a` | `808c8d734480bc949b284f3bcc252e87e1ee53b24178791a6838cce6a319c439` |
| `kenney-tiny-town/tilemap_packed.png` | https://github.com/DanielSaanu/The-Warehouse — `library/kenney/tiny-town/Tilemap__tilemap_packed.png` | `88abac5c4c95e77f0d10a549b0e9880857ad326a` | `3a54d99ecde790d4fdea207a3644cf130fc56fa838f1beb1507c185a95b8e902` |
| `kenney-tiny-farm/tilemap_packed.png` | https://github.com/DanielSaanu/The-Warehouse — `library/kenney/tiny-farm/Tilemap__tilemap_packed.png` | `88abac5c4c95e77f0d10a549b0e9880857ad326a` | `0c4b3b4058cacf6a9bf021666838156d46da9ce27500d4c13e30cd5a92b722f4` |
| `kenney-tiny-ski/tilemap_packed.png` | https://github.com/ufrshubham/ski_master — `assets/images/tilemap_packed.png` | `98a7591c33d2f19e5e3f07a1969b9fc117486319` | `499241481d5c490e7f289477fb4cfb4a5bbf1cf8aec0abfd35f4ec29d2b91ef7` |

(`ski_master` es un juego bajo licencia MIT; esa licencia cubre su código. El tilemap es el de Kenney Tiny Ski, CC0.)

## Evaluados y descartados (no incluidos)

- *Mini World Sprites* (CC0): son bloques planos de color; no cumplen "no mapas de cuadrados de colores".
- *Puny World* (CC0): sin terreno de nieve.
- *Tiny Battle*, *Tiny Dungeon* (CC0): sin material útil para los mapas pedidos.
- *Ninja Adventure* (repo oficial): solo una demo de Godot con unos pocos tilesets, sin el pack completo.

## Limitaciones de cobertura de los assets

Ningún pack gratuito accesible trae tiles dedicados de **montañas**, **formaciones de hielo**, **dunas** ni **faroles** en estilo Tiny. Por eso:
- Las montañas del Reino de hielo son una cordillera de rocas y pinos nevados.
- Los lagos helados usan el contorno de la pista de Tiny Ski (forma de diamante, encadenables en vertical); la nieve compactada de los caminos es un azul plano.
- Las dunas del Desierto son manchas ocres de arena sobre arena clara.
- Tiny Town no tiene faroles: los del Pueblo son la antorcha del Roguelike/RPG Pack, de otro estilo (sin contorno oscuro). Si prefieres coherencia estricta, quita esas tiles del mapa `pueblo`.
