"""Utilidades para componer mapas Tiled (.json) con tiles REALES de los tilesets del proyecto.
No dibuja ni genera arte: solo decide qué tile de cada tileset va en cada celda."""
import json, os, random
from PIL import Image

SRC = os.path.join(os.path.dirname(__file__), '..', 'src')

class Tileset:
    def __init__(self, name, image, cols, tilecount, margin=0, spacing=0, firstgid=1):
        self.name, self.image, self.cols, self.tilecount = name, image, cols, tilecount
        self.margin, self.spacing, self.firstgid = margin, spacing, firstgid
        self.solid = set()      # ids sólidos (se escriben en el .json)
        self._img = None
    def id(self, c, r): return r * self.cols + c
    def crop(self, i):
        if self._img is None:
            self._img = Image.open(os.path.join(SRC, 'assets', 'tilesets', self.image)).convert('RGBA')
        c, r = i % self.cols, i // self.cols
        x = self.margin + c * (16 + self.spacing); y = self.margin + r * (16 + self.spacing)
        return self._img.crop((x, y, x + 16, y + 16))

RPG = Tileset('kenney-roguelike-rpg', 'kenney-roguelike-rpg/roguelikeSheet_transparent.png', 57, 57 * 31, spacing=1)
TOWN = Tileset('kenney-tiny-town', 'kenney-tiny-town/tilemap_packed.png', 12, 132)
SKI = Tileset('kenney-tiny-ski', 'kenney-tiny-ski/tilemap_packed.png', 12, 132)
FARM = Tileset('kenney-tiny-farm', 'kenney-tiny-farm/tilemap_packed.png', 12, 132)
TSJ_FILE = {RPG: 'rpg.json', TOWN: 'town.json', SKI: 'ski.json', FARM: 'farm.json'}

class Map:
    LAYERS = ['ground', 'terrain', 'decor', 'decor2', 'decor3']
    def __init__(self, name, w=40, h=30, tilesets=(), seed=1):
        self.name, self.w, self.h = name, w, h
        self.tilesets = list(tilesets)
        fg = 1
        for t in self.tilesets:
            t.firstgid = fg; fg += t.tilecount
        self.layers = {n: [0] * (w * h) for n in self.LAYERS}
        self.rng = random.Random(seed)
        self.spawn = None
        self.concave = []  # celdas de tierra junto a esquinas cóncavas sin tile propio
        self.occ = set()   # celdas reservadas (no dispersar objetos encima)
    def inb(self, x, y): return 0 <= x < self.w and 0 <= y < self.h
    def gid(self, ts, c, r): return ts.firstgid + ts.id(c, r)
    def put(self, layer, x, y, ts, c, r, solid=False):
        if not self.inb(x, y): return
        self.layers[layer][y * self.w + x] = self.gid(ts, c, r)
        if solid: ts.solid.add(ts.id(c, r))
    def put_free(self, x, y, ts, c, r, solid=False):
        """Pone la tile en la primera capa de decoración libre en esa celda."""
        for l in ('decor', 'decor2', 'decor3'):
            if self.inb(x, y) and self.layers[l][y * self.w + x] == 0:
                self.put(l, x, y, ts, c, r, solid); return
    def fill(self, layer, ts, choices, rect=None):
        x0, y0, x1, y1 = rect or (0, 0, self.w, self.h)
        for y in range(y0, y1):
            for x in range(x0, x1):
                c, r = self.rng.choice(choices); self.put(layer, x, y, ts, c, r)
    def stamp(self, x, y, ts, grid, solid=False, layer=None):
        """grid: filas de (c, r) o None. Coloca un objeto de varias tiles con esquina sup. izq. en (x, y)."""
        for dy, row in enumerate(grid):
            for dx, t in enumerate(row):
                if t is None: continue
                if layer: self.put(layer, x + dx, y + dy, ts, *t, solid=solid)
                else: self.put_free(x + dx, y + dy, ts, *t, solid=solid)
    def autotile(self, layer, mask, ts, block, inner, solid=False):
        """Bloque 3x3 (esquinas/bordes/centro) + 4 esquinas internas. mask: set de (x, y)."""
        bc, br = block
        has = lambda x, y: (x, y) in mask
        for (x, y) in mask:
            n, e, s, w = has(x, y-1), has(x+1, y), has(x, y+1), has(x-1, y)
            if not n and not w: t = (bc, br)
            elif not n and not e: t = (bc+2, br)
            elif not s and not w: t = (bc, br+2)
            elif not s and not e: t = (bc+2, br+2)
            elif not n: t = (bc+1, br)
            elif not s: t = (bc+1, br+2)
            elif not w: t = (bc, br+1)
            elif not e: t = (bc+2, br+1)
            else:
                t = (bc+1, br+1)
                for key, (dx, dy) in (('se', (1, 1)), ('sw', (-1, 1)), ('ne', (1, -1)), ('nw', (-1, -1))):
                    if not has(x+dx, y+dy):
                        if inner is None: self.concave.append((x+dx, y+dy))  # sin tile de esquina interna
                        else: t = inner[key]
                        break
            self.put(layer, x, y, ts, *t, solid=solid)
    def set_spawn(self, x, y): self.spawn = (x, y)
    def occupy(self, cells, margin=0):
        for (x, y) in cells:
            for dx in range(-margin, margin + 1):
                for dy in range(-margin, margin + 1):
                    self.occ.add((x + dx, y + dy))
    def scatter(self, n, objs, ok=lambda x, y: True, gap=1, tries=4000):
        """Coloca hasta n objetos al azar. objs: lista de (tileset, grid, solid, peso).
        Respeta celdas ocupadas y deja `gap` celdas libres alrededor."""
        placed = 0
        weights = [o[3] for o in objs]
        for _ in range(tries):
            if placed >= n: break
            ts, grid, solid, _w = self.rng.choices(objs, weights)[0]
            gh, gw = len(grid), max(len(r) for r in grid)
            x, y = self.rng.randrange(0, self.w - gw + 1), self.rng.randrange(0, self.h - gh + 1)
            cells = [(x + i, y + j) for j in range(gh) for i in range(gw)]
            if not all(ok(cx, cy) for cx, cy in cells): continue
            if any((cx, cy) in self.occ for cx, cy in cells): continue
            self.stamp(x, y, ts, grid, solid=solid)
            self.occupy(cells, gap)
            placed += 1
        return placed

def rect(x0, y0, x1, y1):
    return {(x, y) for x in range(x0, x1) for y in range(y0, y1)}

def preview(m, path, scale=2):
    img = Image.new('RGBA', (m.w * 16, m.h * 16), (0, 0, 0, 255))
    for ln in m.LAYERS:
        for i, g in enumerate(m.layers[ln]):
            if not g: continue
            ts = [t for t in m.tilesets if t.firstgid <= g][-1]
            tile = ts.crop(g - ts.firstgid)
            img.alpha_composite(tile, ((i % m.w) * 16, (i // m.w) * 16))
    if scale != 1: img = img.resize((img.width * scale, img.height * scale), Image.NEAREST)
    img.convert('RGB').save(path)

def write(m, outdir):
    """Escribe el .json (y actualiza los .json usados)."""
    tsrefs = [{'firstgid': t.firstgid, 'source': '../tilesets/' + TSJ_FILE[t]} for t in m.tilesets]
    layers = []
    for lid, ln in enumerate(m.LAYERS, 1):
        if not any(m.layers[ln]): continue
        layers.append({'id': lid, 'name': ln, 'type': 'tilelayer', 'x': 0, 'y': 0, 'width': m.w, 'height': m.h,
                       'opacity': 1, 'visible': True, 'data': m.layers[ln]})
    sx, sy = m.spawn
    layers.append({'id': 20, 'name': 'spawn', 'type': 'objectgroup', 'x': 0, 'y': 0, 'opacity': 1, 'visible': True,
                   'draworder': 'topdown', 'objects': [{'id': 1, 'name': 'player', 'type': 'spawn', 'point': True,
                   'x': sx * 16 + 8, 'y': sy * 16 + 8, 'width': 0, 'height': 0, 'rotation': 0, 'visible': True}]})
    doc = {'type': 'map', 'version': '1.10', 'tiledversion': '1.10.2', 'orientation': 'orthogonal',
           'renderorder': 'right-down', 'infinite': False, 'compressionlevel': -1,
           'width': m.w, 'height': m.h, 'tilewidth': 16, 'tileheight': 16, 'nextlayerid': 21, 'nextobjectid': 2,
           'tilesets': tsrefs, 'layers': layers,
           'properties': [{'name': 'scale', 'type': 'int', 'value': 2}]}
    with open(os.path.join(outdir, m.name + '.json'), 'w') as f: json.dump(doc, f, separators=(',', ':'))

def write_tilesets(outdir):
    for ts, fn in TSJ_FILE.items():
        d = {'type': 'tileset', 'version': '1.10', 'tiledversion': '1.10.2', 'name': ts.name,
             'image': '../../assets/tilesets/' + ts.image, 'tilewidth': 16, 'tileheight': 16,
             'margin': ts.margin, 'spacing': ts.spacing, 'columns': ts.cols, 'tilecount': ts.tilecount}
        img = Image.open(os.path.join(SRC, 'assets', 'tilesets', ts.image))
        d['imagewidth'], d['imageheight'] = img.size
        d['tiles'] = [{'id': i, 'properties': [{'name': 'solid', 'type': 'bool', 'value': True}]} for i in sorted(ts.solid)]
        with open(os.path.join(outdir, fn), 'w') as f: json.dump(d, f, indent=1)

def clean(mask):
    """Quita celdas de 1 tile de ancho (no existen piezas de autotile para ellas)."""
    mask = set(mask)
    changed = True
    while changed:
        changed = False
        for (x, y) in list(mask):
            n, e, s, w = (x, y-1) in mask, (x+1, y) in mask, (x, y+1) in mask, (x-1, y) in mask
            if (not n and not s) or (not e and not w):
                mask.discard((x, y)); changed = True
    return mask

def blob(cx, cy, rx, ry, w, h):
    return {(x, y) for x in range(w) for y in range(h)
            if ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1}
