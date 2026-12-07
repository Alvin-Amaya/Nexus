from nexuslib import *

R = RPG
DIRT_IN = {'se': (5, 9), 'sw': (6, 9), 'ne': (5, 10), 'nw': (6, 10)}

def build():
    m = Map('bosque', 40, 30, [R], seed=23)
    m.fill('ground', R, [(5, 0)] * 6 + [(5, 1)])

    # --- agua: río desde el borde norte hasta un lago (bloque estanque con orilla) ---
    water = rect(31, 0, 35, 15) | rect(27, 15, 38, 24)
    m.autotile('terrain', water, R, (2, 0), None, solid=True)
    m.occupy(water, 1)
    # las muescas de las esquinas cóncavas se tapan con rocas musgosas
    for (x, y) in m.concave:
        m.put_free(x, y, R, 54 + (x % 3), 22, solid=True)
    # nenúfares
    for i, (x, y) in enumerate(((29, 18), (35, 21), (32, 22), (30, 20), (36, 17), (33, 19), (29, 23))):
        c, r = ((25, 11), (26, 11), (28, 11), (28, 10))[i % 4]
        m.put('decor', x, y, R, c, r)

    # --- camino de tierra natural: entra por el oeste, claro central, baja por el sur ---
    path = (rect(0, 13, 12, 16) | rect(10, 8, 14, 16) | rect(10, 8, 25, 11)
            | rect(22, 8, 25, 28) | rect(22, 25, 40, 28) | rect(4, 16, 7, 30))
    m.autotile('terrain', path, R, (7, 9), DIRT_IN)
    m.occupy(path, 1)

    # --- claro abierto con flores (sector despejado) ---
    clearing = rect(13, 17, 21, 24)
    flowers = [(R, [[(28 + i, 9)]], False, 1) for i in range(4)]
    m.scatter(42, flowers, ok=lambda x, y: (x, y) in clearing, gap=0)
    m.occupy(clearing, 1)

    # --- vegetación: zonas densas (NW, SE) y dispersa en el resto ---
    def tall(c, w=3): return (R, [[(c, 10)], [(c, 11)]], True, w)
    def small(c, r=9, w=2): return (R, [[(c, r)]], True, w)
    apple = (R, [[(23, 9)], [(23, 10)], [(23, 11)]], True, 1)
    berry = [(R, [[(24, r)]], True, 1) for r in (9, 10, 11)]
    dead = (R, [[(27, 9)], [(27, 10)], [(27, 11)]], True, 1)
    forest = [tall(13), tall(14, 1), tall(15), tall(16), tall(17, 1), tall(18), apple, dead, *berry,
              small(13), small(15), small(16), small(18), (R, [[(19, 9)]], True, 2), (R, [[(21, 9)]], True, 1)]
    dense = lambda x, y: (x < 12 and y < 12) or (x > 28 and y > 25) or x < 3 or y < 5 or y > 26 or x > 38
    m.scatter(260, forest, ok=dense, gap=0)
    m.scatter(70, forest, ok=lambda x, y: True, gap=1)
    # rocas, arbustos con flores y hongos
    rocks = [(R, [[(54 + i, 21)]], True, 2) for i in range(3)] + [(R, [[(54 + i, 22)]], True, 3) for i in range(3)]
    m.scatter(14, rocks, gap=1)
    m.scatter(36, flowers, gap=0)
    mush = [(R, [[(48, 3)]], False, 1), (R, [[(48, 4)]], False, 1), (R, [[(48, 5)]], False, 1)]
    m.scatter(10, mush, ok=lambda x, y: x < 14 or x > 25, gap=0)
    m.set_spawn(6, 14)
    return m

if __name__ == '__main__':
    m = build(); preview(m, '/tmp/bosque.png', 2)
