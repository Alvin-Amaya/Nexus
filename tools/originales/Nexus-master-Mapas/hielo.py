from nexuslib import *

S, T = SKI, TOWN
ICE = [(2, 2), (3, 2), (2, 3), (3, 3)]

def ice_patch(m, mask):
    for (x, y) in sorted(mask):
        m.put('terrain', x, y, S, *ICE[(x * 7 + y * 3) % 4])

def chamfer(x0, y0, x1, y1, cut=2):
    """Rectángulo con esquinas recortadas (forma de estanque)."""
    out = set()
    for x in range(x0, x1):
        for y in range(y0, y1):
            dx = min(x - x0, x1 - 1 - x); dy = min(y - y0, y1 - 1 - y)
            if dx + dy >= cut - 0 and not (dx == 0 and dy == 0): out.add((x, y))
    return out

def cabin(m, x, y, roof, wall):
    for r in range(2):
        for c in range(4):
            m.put('decor', x + c, y + r, T, roof + c, 4 + r, solid=True)
            m.put('decor', x + c, y + 2 + r, T, wall + c, 6 + r, solid=True)
    m.put('terrain', x + 2, y + 2, S, 3, 2)   # hueco del arco de la puerta: hielo/nieve compactada
    m.occupy(rect(x, y, x + 4, y + 4), 1)

def build():
    m = Map('hielo', 40, 30, [S, T], seed=71)
    m.fill('ground', S, [(0, 0)] * 12 + [(1, 1), (4, 1), (5, 0), (1, 4), (4, 4)])
    # --- caminos de nieve compactada ---
    paths = rect(19, 17, 23, 30) | rect(3, 17, 37, 21) | rect(19, 8, 23, 17)
    ice_patch(m, paths)             # nieve compactada (azul claro)
    m.occupy(paths, 1)
    # --- lagos helados: sello de pista de Tiny Ski (diamante con contorno), encadenados en vertical ---
    def lake_chain(x, y, n):
        for i in range(n):
            for r in range(4):
                for c in range(4):
                    m.put('terrain', x + c, y + 3 * i + r, S, c + 1, r + 1)
        m.occupy(rect(x - 1, y - 1, x + 5, y + 3 * n + 2), 0)
        for (bx, by) in ((x + 1, y - 1), (x + 2, y - 1), (x + 1, y + 3 * n + 1), (x + 2, y + 3 * n + 1)):
            m.put('decor', bx, by, S, 9, 6, solid=True)   # rocas que cierran los extremos del canal
        return rect(x, y, x + 4, y + 3 * n + 1)
    lakes = set()
    for (x, y, n) in ((4, 9, 2), (31, 8, 2), (5, 22, 2), (30, 22, 2), (14, 9, 1), (24, 22, 1)):
        lakes |= lake_chain(x, y, n)
    # --- cordillera de rocas al norte (montañas) ---
    for x in range(40):
        depth = 3 + int(m.rng.random() * 3)          # el borde de la cordillera es irregular
        for y in range(0, depth):
            if (x, y) in m.occ: continue
            roll = m.rng.random()
            if roll < 0.12 and y + 1 < depth and (x, y + 1) not in m.occ:
                m.put('decor', x, y, S, 6, 0, solid=True); m.put('decor', x, y + 1, S, 6, 1, solid=True)
                m.occ.add((x, y)); m.occ.add((x, y + 1))
            elif roll < 0.8 or y < 2:
                m.put('decor', x, y, S, 9, 6, solid=True); m.occ.add((x, y))
    # --- aldea congelada: cabañas de pizarra y piedra azul-gris ---
    for (x, y, roof, wall) in ((6, 12, 0, 4), (13, 12, 4, 4), (25, 12, 0, 4)):
        pass
    cabins = ((10, 13, 0, 4), (25, 12, 0, 4))
    for (x, y, roof, wall) in cabins:
        cabin(m, x, y, roof, wall)
    # pozo helado, carteles, barriles y muñecos de nieve junto al camino
    m.put('decor', 17, 15, T, 8, 7, solid=True); m.put('decor', 17, 16, T, 8, 8, solid=True)
    m.put('decor', 24, 16, T, 11, 6, solid=True)
    for (x, y) in ((16, 22), (24, 16), (18, 22), (21, 14)):
        m.put_free(x, y, S, 9, 5, solid=True) if (x, y) != (24, 16) else None
    for (x, y) in ((26, 17), (9, 17), (14, 17)):
        m.put_free(x, y, T, 10, 10, solid=True)
    # banderas azules de pista a la entrada sur
    for x in (18, 23):
        m.stamp(x, 26, S, [[(9, 0)], [(9, 1)]], solid=True)
    # --- árboles nevados, ramas secas ---
    pine = (S, [[(6, 0)], [(6, 1)]], True, 4)
    small = (S, [[(6, 2)]], True, 3)
    branch = (S, [[(7, 0)], [(7, 1)]], True, 1)
    sbranch = (S, [[(7, 2)]], False, 1)
    boulder = (S, [[(9, 6)]], True, 1)
    m.scatter(150, [pine, small, branch, sbranch, boulder], ok=lambda x, y: y > 6 and (x < 3 or x > 36 or y > 27 or 5 < y < 22), gap=0)
    m.scatter(30, [pine, small, sbranch], gap=1)
    m.set_spawn(21, 27)
    return m

if __name__ == '__main__':
    m = build(); preview(m, '/tmp/hielo.png', 2)
