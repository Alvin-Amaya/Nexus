from nexuslib import *
from nexuslib import FARM, RPG

T = TOWN
BLOCK_NOIN = None

def house(m, x, y, roof, wall):
    """Casa de 4x4 tiles: techo (cols roof..roof+3, filas 4-5) y muro (cols wall..wall+3, filas 6-7)."""
    for r in range(2):
        for c in range(4):
            m.put('decor', x + c, y + r, T, roof + c, 4 + r, solid=True)
            m.put('decor', x + c, y + 2 + r, T, wall + c, 6 + r, solid=True)
    # los huecos de la puerta/arco son transparentes: se apoyan sobre tierra
    m.put('terrain', x + 2, y + 2, T, 1, 2)  # tierra bajo el hueco del arco de la puerta

def build():
    m = Map('pueblo', 40, 30, [T, FARM, RPG], seed=37)
    m.fill('ground', T, [(0, 0)] * 5 + [(1, 0)] * 4 + [(2, 0)])
    # --- calles de tierra: avenida horizontal, avenida vertical y plaza central ---
    streets = rect(0, 13, 40, 17) | rect(18, 0, 22, 30) | rect(14, 10, 26, 20)
    m.autotile('terrain', streets, T, (0, 1), None)
    m.occupy(streets, 0)
    # muescas cóncavas: se tapan con barriles
    for (x, y) in m.concave:
        m.put_free(x, y, T, 10, 10, solid=True)
    # adoquines en la plaza
    for (x, y) in sorted(rect(16, 12, 25, 19)):
        if m.rng.random() < 0.22 and (x, y) not in ((20, 14), (20, 15)): m.put('terrain', x, y, T, 7, 3)
    # --- pozo central (2 tiles de alto) ---
    m.put('decor', 20, 14, T, 8, 7, solid=True); m.put('decor', 20, 15, T, 8, 8, solid=True)
    # --- casas a ambos lados de la avenida (alternando techos y muros) ---
    combos = [(0, 0), (4, 4), (0, 4), (4, 0)]
    xs = [2, 7, 12, 24, 29, 34]
    for i, x in enumerate(xs):
        for y in (4, 22):
            if y == 4 and x in (12, 24): continue  # deja libres las calles que suben a la plaza
            roof, wall = combos[(i + (y > 10)) % 4]
            house(m, x, y, roof, wall)
            m.occupy(rect(x, y, x + 4, y + 4), 1)
    # --- cercas en los jardines del frente ---
    for x in (2,):
        for dx, c in enumerate((8, 9, 10)):
            m.put('decor', x + dx, 9, T, c, 6, solid=True)
    # corral con carreta (3x3) y vallas
    for dy in range(3):
        for dx in range(3):
            m.put('decor', 3 + dx, 26 + dy, T, 8 + dx, 3 + dy, solid=True)
    m.occupy(rect(3, 26, 6, 29), 1)
    # --- carteles, barriles, colmenas ---
    for (x, y, c, r) in ((17, 12, 11, 6), (23, 12, 11, 6), (22, 18, 10, 7), (11, 12, 11, 10), (27, 18, 10, 10),
                         (16, 18, 11, 10)):
        m.put('decor', x, y, T, c, r, solid=True)
    # --- huertos: lechos de cultivo de Tiny Farm con plantas en distintas etapas ---
    crops = [(6, 0), (6, 1), (6, 2), (6, 3), (6, 4), (6, 5)]
    def garden(x0, y0, n):
        for i in range(n):
            x = x0 + 2 * i
            for k in range(4):
                m.put('terrain', x, y0 + k, FARM, i % 2, k)
            for k in (1, 2):
                m.put('decor', x, y0 + k, FARM, *crops[(i * 2 + k + x0) % len(crops)])
        m.occupy(rect(x0, y0, x0 + 2 * n, y0 + 4), 1)
    garden(7, 9, 3)
    garden(30, 9, 3)
    garden(31, 25, 3)
    # establo, pajares, animales y girasoles
    for dy in range(4):
        for dx in range(3):
            m.put('decor', 12 + dx, 3 + dy, FARM, 6 + dx, 7 + dy, solid=True)
    m.occupy(rect(12, 3, 15, 7), 1)
    for (x, y, c, r) in ((16, 6, 0, 8), (16, 7, 1, 8), (9, 27, 0, 10), (10, 28, 2, 10), (8, 28, 1, 10), (34, 21, 11, 6), (1, 20, 11, 6)):
        m.put_free(x, y, FARM, c, r, solid=(r == 8))
    for (x, y) in ((13, 12), (27, 12), (13, 18), (27, 18), (17, 9), (23, 9), (17, 21), (23, 21), (6, 12), (33, 12)):
        m.put_free(x, y, RPG, 17, 7, solid=True)
    # --- bosquecillos al borde (racimos de árboles 3x3 de Tiny Town) ---
    cluster = (T, [[(6 + i, j) for i in range(3)] for j in range(3)], True, 1)
    tall = [(T, [[(4, 0)], [(4, 1)]], True, 3), (T, [[(3, 0)], [(3, 1)]], True, 1),
            (T, [[(4, 2)]], True, 2), (T, [[(5, 0)]], True, 2)]
    edge = lambda x, y: x < 2 or x > 37 or y < 2 or y > 27
    m.scatter(110, tall, ok=edge, gap=0)
    m.scatter(28, tall + [(T, [[(5, 2)]], False, 1)], gap=1)
    m.set_spawn(20, 12)
    return m

if __name__ == '__main__':
    m = build(); preview(m, '/tmp/pueblo.png', 2)
