from nexuslib import *

R = RPG
OCHRE_IN = {'se': (0, 18), 'sw': (1, 18), 'ne': (0, 19), 'nw': (1, 19)}
DIRT_IN = {'se': (5, 9), 'sw': (6, 9), 'ne': (5, 10), 'nw': (6, 10)}

def temple(m, x0, y0, w, rows, solid=True, skip=()):
    """Bloque de arenisca (mismo patrón que el santuario pero en cols 17-19)."""
    for i in range(w):
        c = 0 if i == 0 else (2 if i == w - 1 else 1)
        for k, r in enumerate(rows):
            if (i, k) in skip: continue
            if r == 14: m.put('terrain', x0 + i, y0 + k, R, 18, 22)
            m.put('decor', x0 + i, y0 + k, R, 17 + c, r, solid=solid)

def column(m, x, y, cracked=False):
    c = 14 if cracked else 13
    m.put('decor2', x, y, R, c, 19, solid=True); m.put('decor2', x, y + 1, R, c, 20, solid=True)

def build():
    m = Map('desierto', 40, 30, [R], seed=53)
    m.fill('ground', R, [(8, 0)] * 8 + [(8, 1)])          # arena de base
    # --- dunas: manchas redondeadas de arena sobre la tierra ---
    dunes = set()
    for (cx, cy, rx, ry) in ((6, 6, 6, 4), (33, 5, 6, 3.5), (8, 24, 7, 4), (32, 24, 7, 4.5), (20, 3, 5, 2.5), (36, 15, 3.5, 3.5), (3, 15, 3, 3)):
        dunes |= blob(cx, cy, rx, ry, 40, 30)
    road = rect(18, 11, 22, 30) | rect(2, 25, 22, 28) | rect(18, 18, 38, 21)
    dunes = clean(dunes - rect(16, 0, 24, 40))
    m.autotile('terrain', dunes, R, (2, 18), OCHRE_IN)               # dunas ocres sobre la arena
    m.autotile('terrain', clean(road), R, (7, 9), DIRT_IN)           # caminos de tierra compactada
    m.occupy(road, 1)

    # --- templo principal en ruinas (arriba al centro) ---
    temple(m, 13, 4, 13, [21, 23, 14, 15, 16, 17], skip={(0, 0), (1, 0), (2, 0), (11, 0), (12, 0), (3, 2), (4, 2), (9, 3), (10, 3), (5, 4), (6, 4)})
    temple(m, 17, 4, 5, [21, 23, 14, 15, 16], skip={(2, 0), (3, 1), (1, 3), (4, 3)})
    m.occupy(rect(12, 3, 27, 11), 1)
    for x in (14, 17, 22, 25):
        column(m, x, 11, cracked=(x in (17, 25)))
    m.stamp(20, 10, R, [[(18, 19)], [(18, 20)]], solid=False)  # losas agrietadas en la entrada
    # --- santuarios menores y círculo de columnas ---
    temple(m, 3, 12, 5, [21, 23, 14, 15, 16], skip={(0, 0), (4, 1), (2, 3)})
    m.occupy(rect(2, 11, 9, 18), 1)
    for (x, y) in ((30, 9), (34, 9), (30, 13), (34, 13), (32, 11)):
        column(m, x, y, cracked=(x + y) % 3 == 0)
    m.occupy(rect(29, 8, 36, 15), 1)
    # suelo agrietado (losas) frente a los templos
    for (x, y) in rect(18, 11, 22, 13):
        m.put('terrain', x, y, R, 17 + (x + y) % 3, 19 + (y % 2))

    # --- vegetación desértica, rocas y huesos ---
    cactus = [(R, [[(22, 9)]], True, 4), (R, [[(26, 9)]], True, 2), (R, [[(26, 10)]], True, 1), (R, [[(22, 10)]], False, 2),
              (R, [[(22, 11)]], False, 2), (R, [[(25, 9)]], False, 1)]
    rocks = [(R, [[(54 + i, 19)]], True, 2) for i in range(3)] + [(R, [[(54 + i, 20)]], True, 1) for i in range(3)]
    dead = [(R, [[(27, 9)], [(27, 10)], [(27, 11)]], True, 1)]
    m.scatter(30, cactus, gap=1)
    m.scatter(20, rocks, gap=1)
    m.scatter(5, dead, gap=2)
    m.scatter(7, [(R, [[(49, 9)]], False, 1)], gap=2)
    m.set_spawn(20, 27)
    return m

if __name__ == '__main__':
    m = build(); preview(m, '/tmp/desierto.png', 2)
