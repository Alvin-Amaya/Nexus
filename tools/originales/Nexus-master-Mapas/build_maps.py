"""Regenera los 5 mapas de NEXUS (src/data/maps/*.json), los tilesets (.json) y el manifiesto.
Uso:  python3 tools/build_maps.py   (requiere Pillow)
Opcional: los mapas se pueden editar después en Tiled; este script no es necesario en tiempo de ejecución."""
import json, os, sys
sys.path.insert(0, os.path.dirname(__file__))
import nexuslib as nl
import santuario, bosque, pueblo, desierto, hielo

OUT = os.path.join(nl.SRC, 'data')
os.makedirs(os.path.join(OUT, 'maps'), exist_ok=True)
os.makedirs(os.path.join(OUT, 'tilesets'), exist_ok=True)
previews = os.environ.get('PREVIEWS')   # ruta opcional para guardar PNG de revisión

names = []
for mod in (santuario, bosque, pueblo, desierto, hielo):
    m = mod.build()
    nl.write(m, os.path.join(OUT, 'maps'))
    if previews: nl.preview(m, os.path.join(previews, m.name + '.png'), 2)
    names.append(m.name)
nl.write_tilesets(os.path.join(OUT, 'tilesets'))
manifest = {'start': 'santuario', 'maps': {n: f'./{n}.json' for n in names}}
with open(os.path.join(OUT, 'maps', 'maps.json'), 'w') as f: json.dump(manifest, f, indent=2)
print('OK:', ', '.join(names))
