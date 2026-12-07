from nexuslib import *

R = RPG
STONE_IN = {'se': (5, 15), 'sw': (6, 15), 'ne': (5, 16), 'nw': (6, 16)}
NOIN = {k: (3, 4) for k in ('se', 'sw', 'ne', 'nw')}

def build():
    m = Map('santuario', 40, 30, [R], seed=11)
    m.fill('ground', R, [(5, 0)] * 6 + [(5, 1)])
    cx = 20

    # --- caminos y plaza de piedra (conectan con W, E, S y dos salidas al N) ---
    plaza = rect(10, 13, 30, 25)
    roads = (rect(cx - 2, 24, cx + 2, 30) | rect(0, 15, 40, 19)
             | rect(7, 0, 10, 16) | rect(30, 0, 33, 16))
    stone = plaza | roads
    m.autotile('terrain', stone, R, (7, 15), STONE_IN)
    m.occupy(stone, 1)

    # --- templo escalonado (variante blanco-azulada, tiles reales de piedra) ---
    def block(x0, y0, w, rows, under=None):
        for i in range(w):
            c = 0 if i == 0 else (2 if i == w - 1 else 1)
            for k, r in enumerate(rows):
                if r == 14:  # el parapeto tiene huecos: se apoya sobre un tile de techo
                    m.put('terrain', x0 + i, y0 + k, R, 32, 22)
                m.put('decor' if under is None else 'decor2', x0 + i, y0 + k, R, 31 + c, r, solid=True)
    # cuerpo inferior: techo, parapeto, muro, pórtico
    block(14, 8, 13, [21, 23, 14, 15, 16, 17])
    # cuerpo superior (más estrecho), apoyado sobre el techo del inferior
    block(17, 3, 7, [21, 23, 14, 15, 16], under=True)
    # puerta central y escalinata de entrada
    m.put('decor3', cx, 12, R, 32, 2, solid=False)
    # columnas del pórtico y estatuas guardianas
    for x in (15, 25):
        m.put('decor3', x, 12, R, 27, 19, solid=True)
        m.put('decor3', x, 13, R, 27, 20, solid=True)
    for x in (13, 27):
        m.stamp(x, 12, R, [[(50, 10)], [(50, 11)]], solid=True, layer='decor3')
    m.occupy(rect(12, 3, 29, 14), 1)

    # --- estanques de piedra (a ambos lados de la plaza, quedan en el lado sur) ---
    for x0 in (12, 25):
        pool = rect(x0, 20, x0 + 4, 24)
        m.autotile('decor', pool, R, (2, 3), NOIN, solid=True)
        m.occupy(pool, 1)
    # --- parterres de flores (bloques 3x3 de flores con borde de piedra) ---
    for (x0, y0, blk) in ((12, 15, (2, 6)), (26, 15, (2, 9)), (3, 21, (2, 12)), (34, 21, (2, 6)),
                          (3, 6, (2, 9)), (34, 6, (2, 12))):
        bed = rect(x0, y0, x0 + 3, y0 + 3)
        if x0 in (12, 26):  # los dos centrales quedan sobre la plaza: 3x3 exacto
            pass
        m.autotile('decor', bed, R, blk, NOIN, solid=True)
        m.occupy(bed, 1)
    # --- faroles (antorchas) a lo largo de los caminos ---
    for (x, y) in ((17, 22), (22, 22), (11, 13), (29, 13), (9, 24), (31, 24), (6, 14), (33, 14)):
        m.put('decor3', x, y, R, 17, 7, solid=True)
        m.occupy([(x, y)], 0)
    # --- estatuas en la plaza ---
    for (x, y) in ((16, 15), (24, 15)):
        m.stamp(x, y, R, [[(50, 10)], [(50, 11)]], solid=True)
        m.occupy([(x, y), (x, y + 1)], 1)

    # --- vegetación alrededor (bosque denso en bordes, claros cerca de caminos) ---
    def tall(c): return (R, [[(c, 10)], [(c, 11)]], True, 3)
    def small(c, r=9): return (R, [[(c, r)]], True, 2)
    trees = [tall(13), tall(15), tall(16), tall(18), small(13), small(15), small(16), small(18),
             (R, [[(19, 9)]], True, 2)]
    edge = lambda x, y: x < 6 or x > 33 or y < 4 or y > 26
    m.scatter(70, trees, ok=lambda x, y: edge(x, y), gap=0)
    m.scatter(34, trees, ok=lambda x, y: True, gap=1)
    # flores sueltas sobre el pasto
    flowers = [(R, [[(28, 9)]], False, 1), (R, [[(29, 9)]], False, 1), (R, [[(30, 9)]], False, 1), (R, [[(31, 9)]], False, 1)]
    m.scatter(40, flowers, gap=0)
    m.set_spawn(cx, 22)
    return m

if __name__ == '__main__':
    m = build(); preview(m, '/tmp/santuario.png', 2)
