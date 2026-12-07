#!/usr/bin/env python3
"""Genera los spritesheets de las 25 criaturas de Nexus (pixel art procedural).

Uso (desde la raíz del paquete):   python3 tools/generate_sprites.py
Requiere: Pillow.

Cada hoja (assets/sprites/<id>.png) tiene 4 columnas x 5 filas de frames:
  fila 0 = abajo, 1 = izquierda, 2 = derecha, 3 = arriba (4 frames de caminata)
  fila 4 = pose de ataque / habilidad (4 frames, mirando abajo)
Se dibuja a "píxel de arte" (como los tiles de 16 px de Kenney) y el juego la
amplía x2 (scale = 2) para que cada píxel mida lo mismo que en los mapas.
También escribe creatures/spriteData.js y assets/animations/<id>.json.
"""
import json, math, os
from PIL import Image, ImageDraw, ImageColor

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
STEP = [0, 1, 0, -1]
BOB = [0, 1, 0, 1]
COLS, ROWS, SCALE = 4, 5, 2


def rgb(c):
    return ImageColor.getrgb(c) + (255,) if isinstance(c, str) else c


class S:
    def __init__(s, w, h, ox=0, oy=0):
        s.w, s.h, s.ox, s.oy = w, h, ox, oy
        s.im = Image.new('RGBA', (w, h), (0, 0, 0, 0))
        s.d = ImageDraw.Draw(s.im)

    def px(s, x, y, c):
        x, y = int(round(x)) + s.ox, int(round(y)) + s.oy
        if 0 <= x < s.w and 0 <= y < s.h:
            s.im.putpixel((x, y), rgb(c))

    def rect(s, x0, y0, x1, y1, c):
        s.d.rectangle([x0 + s.ox, y0 + s.oy, x1 + s.ox, y1 + s.oy], fill=rgb(c))

    def ell(s, x0, y0, x1, y1, c):
        s.d.ellipse([x0 + s.ox, y0 + s.oy, x1 + s.ox, y1 + s.oy], fill=rgb(c))

    def poly(s, pts, c):
        s.d.polygon([(x + s.ox, y + s.oy) for x, y in pts], fill=rgb(c))

    def line(s, a, b, c, w=1):
        s.d.line([(a[0] + s.ox, a[1] + s.oy), (b[0] + s.ox, b[1] + s.oy)], fill=rgb(c), width=w)

    def outline(s, c):
        src = s.im.copy()
        P = src.load()
        o = rgb(c)
        for y in range(s.h):
            for x in range(s.w):
                if P[x, y][3] == 0:
                    for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                        nx, ny = x + dx, y + dy
                        if 0 <= nx < s.w and 0 <= ny < s.h and P[nx, ny][3] > 0:
                            s.im.putpixel((x, y), o)
                            break


def eyes(s, face, cx, y, gap, c, w=1, h=2):
    if face == 'd':
        s.rect(cx - gap, y, cx - gap + w - 1, y + h - 1, c)
        s.rect(cx + gap - w + 1, y, cx + gap, y + h - 1, c)
    elif face == 's':
        s.rect(cx - gap - 1, y, cx - gap + w - 2, y + h - 1, c)


# ----------------------------------------------------------------- criaturas
def bartolomeo(s, face, f, act, P):
    st, y0 = STEP[f], -BOB[f]
    if act:  # hecho una bola de púas
        s.ell(1, 2, 14, 14, P['quill'])
        s.ell(4, 5, 11, 11, P['quill2'])
        for i in range(12):
            a = (i / 12 + f * 0.06) * 2 * math.pi
            s.px(7.5 + 7.4 * math.cos(a), 8 + 6.9 * math.sin(a), P['quill2'])
            s.px(7.5 + 4.6 * math.cos(a + .3), 8 + 4.2 * math.sin(a + .3), P['ol'])
        return
    s.rect(4 + st, 13, 6 + st, 14, P['paw']); s.rect(9 - st, 13, 11 - st, 14, P['paw'])
    if face == 'd':
        s.ell(2, 2 + y0, 13, 13 + y0, P['quill']); s.ell(3, 5 + y0, 12, 13 + y0, P['body'])
        s.ell(2, 3 + y0, 4, 5 + y0, P['ear']); s.ell(11, 3 + y0, 13, 5 + y0, P['ear'])
        for x in (4, 7, 10): s.px(x, 1 + y0, P['quill2'])
        eyes(s, face, 7, 7 + y0, 3, P['eye']); s.rect(7, 9 + y0, 8, 9 + y0, P['ol'])
    elif face == 's':
        s.ell(3, 2 + y0, 14, 13 + y0, P['quill']); s.ell(1, 6 + y0, 8, 13 + y0, P['body'])
        s.ell(5, 3 + y0, 7, 5 + y0, P['ear']); s.px(3, 8 + y0, P['eye']); s.px(1, 10 + y0, P['ol'])
        for x in (6, 9, 12): s.px(x, 1 + y0, P['quill2'])
    else:
        s.ell(2, 2 + y0, 13, 13 + y0, P['quill'])
        for x in range(4, 12, 2): s.line((x, 3 + y0), (x, 11 + y0), P['quill2'])
        s.ell(2, 3 + y0, 4, 5 + y0, P['ear']); s.ell(11, 3 + y0, 13, 5 + y0, P['ear'])


def gactus(s, face, f, act, P):
    st, y0 = STEP[f], -BOB[f]

    def tail(x0, x1, yt, yb):
        s.rect(x0, yt + 1, x1, yb, P['g']); s.ell(x0, yt, x1, yt + 3, P['g'])
        s.line((x0 + 1, yt + 1), (x0 + 1, yb), P['g2']); s.line((x1 - 1, yt + 2), (x1 - 1, yb), P['g2'])
        for yy in range(yt + 1, yb, 3): s.px(x0 + 2, yy, P['spine'])
    eye = P['eyeA'] if act else P['eye']
    if face == 's':
        tail(11, 15, 1 + y0, 9 + y0)
        s.ell(3, 6 + y0, 15, 13 + y0, P['g'])
        for x in range(5, 14, 3): s.line((x, 7 + y0), (x, 12 + y0), P['g2'])
        s.ell(1, 5 + y0, 8, 11 + y0, P['g'])
        s.poly([(1, 6 + y0), (2, 3 + y0), (4, 5 + y0)], P['g']); s.poly([(5, 5 + y0), (7, 3 + y0), (8, 6 + y0)], P['g'])
        s.rect(3, 3 + y0, 4, 4 + y0, P['flower']); s.px(3, 8 + y0, eye); s.px(2, 7 + y0, P['ol'])
        for x0, sh in ((4, st), (7, -st), (11, st), (13, -st)): s.rect(x0 + sh, 13, x0 + 1 + sh, 14, P['leg'])
    elif face == 'u':
        tail(6, 10, 1 + y0, 10 + y0)
        s.ell(3, 6 + y0, 14, 13 + y0, P['g'])
        s.poly([(3, 7 + y0), (4, 4 + y0), (6, 6 + y0)], P['g']); s.poly([(11, 6 + y0), (13, 4 + y0), (14, 7 + y0)], P['g'])
        for x in range(5, 13, 3): s.line((x, 8 + y0), (x, 12 + y0), P['g2'])
        for x0, sh in ((4, st), (11, -st)): s.rect(x0 + sh, 13, x0 + 1 + sh, 14, P['leg'])
    else:
        tail(11, 15, 1 + y0, 9 + y0)
        s.ell(4, 7 + y0, 13, 14 + y0, P['g']); s.ell(3, 3 + y0, 12, 10 + y0, P['g'])
        s.poly([(3, 5 + y0), (4, 2 + y0), (6, 4 + y0)], P['g']); s.poly([(9, 4 + y0), (11, 2 + y0), (12, 5 + y0)], P['g'])
        s.rect(7, 2 + y0, 8, 3 + y0, P['flower'])
        s.rect(5, 6 + y0, 6, 7 + y0, eye); s.rect(9, 6 + y0, 10, 7 + y0, eye); s.px(4, 5 + y0, P['ol']); s.px(11, 5 + y0, P['ol'])
        s.line((6, 8 + y0), (9, 8 + y0), P['g2'])
        for x0, sh in ((5, st), (10, -st)): s.rect(x0 + sh, 13, x0 + 1 + sh, 14, P['leg'])
    if act:
        for x, y in ((2, 3), (14, 6), (1, 11), (16, 12), (9, 0), (4, 14)): s.px(x, y + y0, P['spine'])


def gatongo(s, face, f, act, P):
    st, y0 = STEP[f], -BOB[f]
    sh = 0 if face == 'd' else (-1 if face == 's' else 0)
    for x in (2, 4, 8, 12, 15): s.line((x, 16), (x + 1, 15), P['grass'])
    s.ell(6, 8, 11, 16, P['stem']); s.line((8, 9), (8, 15), P['gill']); s.line((10, 10), (10, 15), P['gill'])
    for (bx, by) in ((0, 10 + (y0 if st >= 0 else 0)), (11, 11 + (y0 if st <= 0 else 0))):
        s.ell(bx, by, bx + 6, by + 5, P['cap'])
        s.poly([(bx, by + 1), (bx, by - 1), (bx + 2, by)], P['cap']); s.poly([(bx + 4, by), (bx + 6, by - 1), (bx + 6, by + 1)], P['cap'])
        if face != 'u':
            s.px(bx + 2 + sh, by + 3, P['eye']); s.px(bx + 4 + sh, by + 3, P['eye'])
    s.ell(2, 2 + y0, 14, 9 + y0, P['cap'])
    s.poly([(2, 4 + y0), (3, 0 + y0), (6, 2 + y0)], P['cap']); s.poly([(10, 2 + y0), (13, 0 + y0), (14, 4 + y0)], P['cap'])
    s.line((4, 3 + y0), (11, 3 + y0), P['cap2'])
    if face != 'u':
        eyes(s, face if face == 'd' else 's', 8, 5 + y0, 3, P['eye'], 2, 2)
        if act: s.rect(7, 8 + y0, 9, 8 + y0, P['ol'])
        else: s.px(8, 7 + y0, P['ol'])
    else:
        s.line((5, 5 + y0), (11, 5 + y0), P['cap2'])


def ignis(s, face, f, act, P):
    st, y0 = STEP[f], -BOB[f]
    lc = P['leg']
    if face == 's':
        s.line((6, 12), (5 + st, 15), lc); s.line((9, 12), (10 - st, 15), lc); s.px(4 + st, 15, lc); s.px(11 - st, 15, lc)
    else:
        s.line((5, 12), (4 + st, 15), lc); s.line((10, 12), (11 - st, 15), lc)
        s.px(3 + st, 15, lc); s.px(12 - st, 15, lc)
        s.line((2, 9), (1, 12), lc); s.line((13, 9), (14, 12), lc)
    s.ell(2, 3 + y0, 13, 13 + y0, P['moss'])
    for x, y in ((3, 5), (11, 4), (5, 11), (10, 11), (12, 8), (3, 9), (8, 3)): s.px(x, y + y0, P['moss2'])
    for x, y in ((2, 6), (13, 6), (7, 13), (2, 11)): s.px(x, y + y0, P['moss'])
    pos = [(8, 1), (4, 2), (11, 2)]
    for i, fc in enumerate(P['flowers']):
        fx, fy = pos[i]
        s.rect(fx - 1, fy + y0, fx + 1, fy + 1 + y0, fc); s.px(fx, fy + y0, P['center'])
        s.px(fx, fy + 2 + y0, P['leg'])
    if face == 'd':
        w = 5 if act else 4
        s.ell(3, 6 + y0, 3 + w - 1, 6 + w - 1 + y0, P['white']); s.ell(8, 6 + y0, 8 + w - 1, 6 + w - 1 + y0, P['white'])
        s.px(5, 8 + y0, P['ol']); s.px(10, 8 + y0, P['ol'])
    elif face == 's':
        s.ell(3, 6 + y0, 7, 10 + y0, P['white']); s.px(4, 8 + y0, P['ol'])


def kira(s, face, f, act, P):
    st, y0 = STEP[f], -BOB[f]
    s.line((15, 18), (15, 12), P['leaf']); s.ell(14, 9, 16, 12, P['leaf']); s.ell(12, 13, 14, 15, P['leaf']); s.ell(13, 16, 15, 17, P['leaf'])
    s.rect(7, 12 + y0, 10, 16, P['body'])
    s.rect(6, 16, 7, 18 - (1 if st > 0 else 0), P['body']); s.rect(10, 16, 11, 18 - (1 if st < 0 else 0), P['body'])
    s.px(6, 19, P['body']); s.px(11, 19, P['body'])
    s.ell(5, 7 + y0, 12, 13 + y0, P['body'])
    s.px(7, 15, P['blush']); s.px(9, 14, P['blush'])
    cy = y0 - (1 if act else 0)
    sx = -1 if face == 's' else 0
    s.ell(1 + sx, 1 + cy, 15 + sx, 9 + cy, P['cap'])
    s.ell(2 + sx, 1 + cy, 12 + sx, 4 + cy, P['cap2'])
    for x in range(2, 15, 2): s.px(x + sx, 9 + cy, P['dots'])
    for x, y in ((4, 3), (7, 2), (10, 3), (12, 5), (6, 5), (9, 6), (3, 6), (13, 7)): s.px(x + sx, y + 1 + cy, P['dots'])
    if face == 'd':
        eyes(s, 'd', 8, 10 + y0, 2, P['eye']); s.px(6, 12 + y0, P['blush']); s.px(11, 12 + y0, P['blush'])
    elif face == 's':
        s.px(6, 10 + y0, P['eye']); s.px(6, 11 + y0, P['eye']); s.px(7, 12 + y0, P['blush'])
    if act:
        for x, y in ((3, 0), (8, 0), (13, 1), (0, 3)): s.px(x, y, P['cap2'])


def manuelitos(s, face, f, act, P):
    st, y0 = STEP[f], -BOB[f]
    if act: y0 = -2
    spread = 1 if act else 0
    s.ell(3 - spread, 13 + (-1 if st > 0 else 0), 7 - spread, 16, P['rock2']); s.ell(12 + spread, 13 + (-1 if st < 0 else 0), 16 + spread, 16, P['rock2'])
    s.ell(1, 5 + y0, 18, 15 + y0, P['rock'])
    s.ell(2, 10 + y0, 5, 13 + y0, P['rock2']); s.ell(14, 6 + y0, 17, 9 + y0, P['rock3']); s.ell(8, 12 + y0, 12, 14 + y0, P['rock3'])
    s.line((9, 6 + y0), (10, 8 + y0), P['ol'])
    s.ell(6, 4 + y0, 13, 6 + y0, P['soil']); s.px(7, 4 + y0, P['moss']); s.px(12, 4 + y0, P['moss']); s.px(9, 4 + y0, P['moss'])
    for x, y in ((9, 1), (8, 2), (10, 2), (9, 3)): s.px(x, y + y0 + 1, P['flower'])
    s.px(9, 2 + y0 + 1, P['center'])
    hc = P['glow'] if act else P['hole']
    if face == 'd':
        s.ell(5, 8 + y0, 7, 11 + y0, hc); s.ell(12, 8 + y0, 14, 11 + y0, hc)
    elif face == 's':
        s.ell(3, 8 + y0, 5, 11 + y0, hc)


def pilar(s, face, f, act, P):
    st, y0 = STEP[f], -BOB[f]
    if act: y0 = -2
    s.ell(1, 18 + (-1 if st > 0 else 0), 5, 22, P['rock2']); s.ell(8, 18 + (-1 if st < 0 else 0), 12, 22, P['rock2'])
    for x in (1, 3, 9, 11): s.px(x, 22, P['toe'])
    s.rect(3, 4 + y0, 10, 19 + y0, P['rock']); s.ell(3, 1 + y0, 10, 7 + y0, P['rock'])
    s.ell(8, 9 + y0, 10, 14 + y0, P['rock3']); s.ell(3, 14 + y0, 5, 18 + y0, P['rock3']); s.ell(4, 5 + y0, 6, 7 + y0, P['rock2'])
    s.ell(5, 3 + y0, 8, 6 + y0, P['hole'])
    s.rect(6, 4 + y0, 7, 5 + y0, P['flower']); s.px(6, 6 + y0, P['moss'])
    hc = P['glow'] if act else P['hole']
    if face == 'd':
        s.ell(4, 9 + y0, 5, 12 + y0, hc); s.ell(8, 9 + y0, 9, 12 + y0, hc)
    elif face == 's':
        s.ell(3, 9 + y0, 4, 12 + y0, hc)
    s.line((6, 14 + y0), (7, 17 + y0), P['ol'])


def planta1(s, face, f, act, P):
    sw = STEP[f]
    s.ell(2, 11, 19, 16, P['vine']); s.ell(5, 12, 15, 16, P['vine2'])
    s.poly([(0, 7), (5, 3), (6, 9)], P['vine']); s.poly([(16, 4), (21, 7), (15, 10)], P['vine'])
    s.line((3, 12), (1 - sw, 7), P['vine2'], 2); s.line((18, 12), (20 + sw, 6), P['vine2'], 2)
    s.px(1 - sw, 6, P['vine']); s.px(20 + sw, 5, P['vine'])
    for x in (4, 8, 13, 17): s.px(x, 11, P['teeth'])
    s.ell(4, 1, 17, 13, P['pump'])
    for x in (7, 10, 13): s.line((x, 2), (x, 11), P['pump2'])
    if face != 'u':
        o = 1 if act else 0
        if face == 'd':
            s.poly([(6, 6 - o), (9, 4 - o), (11, 7), (14, 4 - o), (16, 6 - o), (15, 10 + o), (8, 11 + o), (6, 9 + o)], P['in'])
            for x in (8, 10, 13): s.px(x, 6 - o, P['teeth'])
            for x in (9, 12, 14): s.px(x, 10 + o, P['teeth'])
        else:
            s.poly([(4, 5 - o), (8, 4 - o), (10, 7), (12, 5 - o), (15, 7), (14, 10 + o), (6, 11 + o), (4, 9 + o)], P['in'])
            for x in (6, 9, 12): s.px(x, 5 - o, P['teeth'])
            for x in (7, 11): s.px(x, 10 + o, P['teeth'])
    else:
        s.line((10, 1), (10, 12), P['pump2']); s.poly([(9, 0), (11, 0), (10, 2)], P['vine2'])


def planta2(s, face, f, act, P):
    sw = STEP[f]
    s.ell(1, 18, 8, 22, P['leaf']); s.ell(9, 18, 16, 22, P['leaf']); s.ell(6, 19, 11, 23, P['leaf2'])
    s.line((8, 20), (9, 11), P['stem'], 2)
    s.line((5, 17), (3, 11 + sw), P['stem']); s.line((3, 11 + sw), (2, 8 + sw), P['stem']); s.px(3, 7 + sw, P['stem'])
    s.line((13, 17), (15, 10 - sw), P['stem']); s.px(14, 8 - sw, P['stem']); s.px(15, 8 - sw, P['stem'])
    dy = f % 4
    s.px(14, 11 + dy, P['drip']); s.px(3, 14 + (dy + 1) % 4, P['drip'])
    cx = 9 - (2 if face == 's' else 0)
    for k in range(8):
        a = k * math.pi / 4
        px_, py_ = cx + 5.2 * math.cos(a), 7 + 5.2 * math.sin(a)
        s.ell(round(px_) - 2, round(py_) - 2, round(px_) + 2, round(py_) + 2, P['petal'] if k % 2 else P['petal2'])
    s.ell(cx - 4, 3, cx + 4, 11, P['petal'])
    if face != 'u':
        w = 4 if act else 3
        s.ell(cx - w, 3 if act else 4, cx + w, 10 if act else 9, P['in'])
        for x in range(cx - w + 1, cx + w, 2):
            s.px(x, 4 if act else 5, P['teeth']); s.px(x, 9 if act else 8, P['teeth'])
    else:
        s.ell(cx - 2, 5, cx + 2, 9, P['leaf'])


def producto(s, face, f, act, P):
    y0 = -BOB[f]
    W = 2 if act else [9, 7, 4, 7][f]
    ex = 3 if face == 's' else 0
    L = 8 if act else 0

    def wing(sign, ox_):
        cxw = 12 + ox_
        out = [(cxw, 7), (cxw + sign * (W + 2), 1), (cxw + sign * (W + 3), 9), (cxw + sign * (W - 1), 14), (cxw + sign * (W + 1), 20), (cxw, 15)]
        s.poly([(x, y + y0) for x, y in out], P['wingdark'])
        mx, my = cxw + sign * W / 2, 10
        inn = [(mx + (x - mx) * .62, my + (y - my) * .62 + y0) for x, y in out]
        s.poly(inn, P['wing'])
        s.line((cxw + sign * 1, 12 + y0), (cxw + sign * (W - 1), 7 + y0), P['wingdark'])
        s.px(cxw + sign * (W + 1), 3 + y0, P['wingdark'])
    if face == 's':
        wing(1, 3)
    else:
        wing(-1, 0); wing(1, 0)
    for (x1, y1) in ((5, 22 + L // 4), (9, 23), (15, 23), (19, 22 + L // 4)):
        s.line((12 + (1 if ex else 0), 15 + y0), (x1 + ex, y1), P['leg'])
    for k in range(5):
        s.rect(11 + ex, 7 + y0 + k * 2, 12 + ex, 8 + y0 + k * 2, P['bone'] if k % 2 == 0 else P['bone2'])
    sx = 0
    s.ell(9 + sx, 1 + y0, 14 + sx, 6 + y0, P['bone'])
    if face != 'u':
        sc = P['eyeA'] if act else P['socket']
        s.rect(10 + sx, 3 + y0, 10 + sx, 4 + y0, sc); s.rect(13 + sx, 3 + y0, 13 + sx, 4 + y0, sc)
        s.line((10 + sx, 6 + y0), (13 + sx, 6 + y0), P['bone2'])


def tizon(s, face, f, act, P):
    st, y0 = STEP[f], -BOB[f]
    s.ell(0, 19, 7, 25, P['stone2']); s.ell(21, 18, 27, 25, P['stone2'])
    s.line((2, 22), (4, 20), P['stone3']); s.line((24, 21), (25, 23), P['stone3'])
    s.ell(5, 12 + y0, 22, 25, P['stone'])
    s.ell(9, 2 + y0, 18, 12 + y0, P['stone'])
    s.ell(5, 1 + y0, 22, 11 + y0, P['moss'])
    for x, y in ((8, 2), (13, 1), (18, 2), (6, 7), (21, 7)): s.px(x, y + y0, P['moss2'])
    s.rect(5, 9 + y0, 8, 18 + y0, P['moss']); s.rect(19, 9 + y0, 22, 18 + y0, P['moss'])
    s.rect(6, 17 + y0, 7, 20 + y0, P['moss2']); s.rect(20, 17 + y0, 21, 20 + y0, P['moss2'])
    if face != 'u':
        sh = -3 if face == 's' else 0
        s.ell(10 + sh, 5 + y0, 17 + sh, 12 + y0, P['stone'])
        s.rect(11 + sh, 7 + y0, 12 + sh, 8 + y0, P['eye'])
        if face == 'd': s.rect(15 + sh, 7 + y0, 16 + sh, 8 + y0, P['eye'])
        s.line((12 + sh, 10 + y0), (15 + sh, 10 + y0), P['ol'])
    else:
        s.ell(9, 2 + y0, 18, 9 + y0, P['moss'])
    if act:
        s.line((6, 14), (4, 8), P['stone2'], 3); s.line((21, 14), (23, 8), P['stone2'], 3)
        s.ell(1, 2, 8, 8, P['stone2']); s.ell(19, 2, 26, 8, P['stone2'])
        s.line((3, 5), (6, 5), P['stone3']); s.line((21, 5), (24, 5), P['stone3'])
    else:
        s.ell(3, 13 + y0, 12, 19 + y0, P['stone2']); s.ell(15, 13 + y0, 24, 19 + y0, P['stone2'])
        s.ell(10, 14 + y0, 17, 20 + y0, P['stone2'])
        s.line((12, 15 + y0), (15, 15 + y0), P['ol']); s.line((13, 17 + y0), (13, 19 + y0), P['ol']); s.line((3, 16 + y0), (7, 16 + y0), P['stone3'])


def vortice(s, face, f, act, P):
    st, y0 = STEP[f], -BOB[f]
    s.ell(6, 18, 9, 23, P['bark']); s.ell(12, 18, 15, 23, P['bark'])
    for x in (5, 7, 12, 14): s.px(x + (st if x < 10 else -st), 23, P['bark2'])
    s.ell(5, 8 + y0, 16, 19 + y0, P['bark'])
    s.rect(7, 2 + y0, 14, 9 + y0, P['bark']); s.ell(7, 1 + y0, 14, 4 + y0, P['glow'])
    s.line((9, 3 + y0), (12, 3 + y0), P['glow2'])
    s.ell(3, 4 + y0, 6, 6 + y0, P['bark2']); s.ell(15, 5 + y0, 18, 7 + y0, P['bark2'])
    if face != 'u':
        s.poly([(7, 12 + y0), (8, 10 + y0), (9, 12 + y0), (10, 10 + y0), (11, 12 + y0), (12, 10 + y0), (13, 12 + y0), (14, 10 + y0), (15, 12 + y0), (14, 15 + y0), (7, 15 + y0)], P['glow2'])
        s.line((8, 13 + y0), (14, 13 + y0), P['pupil'])
        sh = -2 if face == 's' else 0
        s.ell(8 + sh, 4 + y0, 10 + sh, 7 + y0, P['eye']); s.px(9 + sh, 6 + y0, P['pupil'])
        if face == 'd':
            s.ell(12, 4 + y0, 13, 6 + y0, P['eye']); s.px(12, 6 + y0, P['pupil'])
    else:
        s.line((10, 9 + y0), (10, 17 + y0), P['bark2'])
    if act:
        s.rect(0, 10, 21, 13, P['bark2']); s.rect(0, 10, 2, 13, P['glow']); s.rect(19, 10, 21, 13, P['glow'])
        for x in (4, 9, 14): s.px(x, 9, P['glow2']); s.px(x + 2, 14, P['glow2'])
    else:
        a, b = (1 if st > 0 else 0), (1 if st < 0 else 0)
        s.ell(0, 10 + y0 + a, 5, 19 + y0 + a, P['bark2']); s.ell(1, 12 + y0 + a, 4, 17 + y0 + a, P['glow'])
        s.ell(16, 10 + y0 + b, 21, 19 + y0 + b, P['bark2']); s.ell(17, 12 + y0 + b, 20, 17 + y0 + b, P['glow'])


def zenits(s, face, f, act, P):
    st, y0 = STEP[f], -BOB[f]
    s.rect(4 + st, 19, 6 + st, 20, P['skin']); s.rect(9 - st, 19, 11 - st, 20, P['skin'])
    s.poly([(4, 12 + y0), (11, 12 + y0), (12, 19), (3, 19)], P['hat'])
    for x in range(3, 13, 2): s.px(x, 19, P['hat2'])
    s.line((5, 14 + y0), (10, 14 + y0), P['hat2'])
    s.poly([(7, 0 + y0), (10, 3 + y0), (12, 8 + y0), (4, 8 + y0), (6, 3 + y0)], P['hat']); s.px(9, 0 + y0, P['hat']); s.px(10, 1 + y0, P['hat'])
    s.line((6, 4 + y0), (7, 6 + y0), P['hat2'])
    s.poly([(0, 9 + y0), (4, 8 + y0), (4, 11 + y0)], P['skin']); s.poly([(15, 9 + y0), (11, 8 + y0), (11, 11 + y0)], P['skin'])
    s.rect(5, 11 + y0, 10, 12 + y0, P['skin'])
    if face != 'u':
        if face == 'd':
            s.ell(2, 7 + y0, 7, 11 + y0, P['rim']); s.ell(8, 7 + y0, 13, 11 + y0, P['rim'])
            s.ell(3, 8 + y0, 6, 10 + y0, P['lens']); s.ell(9, 8 + y0, 12, 10 + y0, P['lens'])
            s.px(5, 9 + y0, P['ol']); s.px(10, 9 + y0, P['ol'])
        else:
            s.ell(1, 7 + y0, 8, 11 + y0, P['rim']); s.ell(2, 8 + y0, 7, 10 + y0, P['lens']); s.px(3, 9 + y0, P['ol'])
        s.poly([(7, 10 + y0), (8, 10 + y0), (8 if face == 'd' else 5, 14 + y0)], P['skin2'])
    s.line((2, 13 + y0), (3, 16 + y0), P['skin'])
    fx = 14 + (1 if act else 0)
    top = 8 if act else 5
    s.line((fx, top + y0), (fx, 19), P['fork'])
    s.px(fx - 1, top - 1 + y0, P['fork']); s.px(fx + 1, top - 1 + y0, P['fork']); s.px(fx, top - 2 + y0, P['fork'])
    s.px(fx - 1, top + y0, P['fork']); s.px(fx + 1, top + y0, P['fork'])
    s.px(13, 14 + y0, P['skin']); s.px(13, 15 + y0, P['skin'])


def aurelio(s, face, f, act, P):
    st, y0 = STEP[f], -BOB[f]
    s.ell(7, 21, 11, 26, P['skin']); s.ell(13, 21, 17, 26, P['skin'])
    for x in (7, 9, 13, 15): s.px(x + (st if x < 12 else -st), 26, P['skin2'])
    s.poly([(6, 10 + y0), (17, 10 + y0), (18, 21), (5, 21)], P['tunic'])
    s.line((7, 11 + y0), (17, 19 + y0), P['tunic2'], 2)
    for x in range(5, 18, 3): s.poly([(x, 21), (x + 2, 21), (x + 1, 23)], P['tunic'])
    s.ell(7, 1 + y0, 16, 10 + y0, P['skin'])
    s.ell(6, 0 + y0, 17, 4 + y0, P['hair']); s.px(8, 5 + y0, P['hair']); s.px(15, 5 + y0, P['hair'])
    s.poly([(3, 5 + y0), (8, 4 + y0), (8, 8 + y0)], P['ear']); s.poly([(20, 5 + y0), (15, 4 + y0), (15, 8 + y0)], P['ear'])
    if face != 'u':
        if face == 'd':
            s.rect(9, 6 + y0, 10, 6 + y0, P['ol']); s.rect(13, 6 + y0, 14, 6 + y0, P['ol'])
            s.ell(10, 7 + y0, 13, 9 + y0, P['nose'])
            s.px(9, 9 + y0, P['spike']); s.px(14, 9 + y0, P['spike'])
        else:
            s.rect(8, 6 + y0, 9, 6 + y0, P['ol']); s.ell(6, 7 + y0, 9, 9 + y0, P['nose']); s.px(8, 9 + y0, P['spike'])
    s.ell(17, 11 + y0, 21, 19 + y0, P['skin'])
    cy = y0
    if act:
        s.line((7, 12), (10, 4), P['skin'], 3); s.line((16, 12), (13, 4), P['skin'], 3)
        s.ell(7, 0, 16, 5, P['club']); s.rect(10, 4, 13, 6, P['club2'])
        for x in (8, 11, 14): s.px(x, 0, P['spike'])
        s.px(6, 2, P['spike']); s.px(17, 2, P['spike'])
    else:
        s.line((7, 12 + cy), (4, 8 + cy), P['skin'], 3)
        s.rect(2, 7 + cy, 5, 13 + cy, P['club2'])
        s.ell(0, 0 + cy, 6, 9 + cy, P['club']); s.line((2, 1 + cy), (2, 7 + cy), P['club2'])
        for x, y in ((0, 2), (6, 2), (0, 5), (6, 5), (3, 0)): s.px(x, y + cy, P['spike'])


def luminan(s, face, f, act, P):
    st, y0 = STEP[f], -BOB[f]
    fl = [0, 1, 0, -1][f]
    big = 1 if act else 0
    hx = -2 if face == 's' else 0
    fx = 12 + hx
    s.poly([(fx + fl, 0), (fx + 3 + big * 2, 3), (fx + 2 + big * 2, 6), (fx - 2 - big * 2, 6), (fx - 3 - big * 2, 3)], P['f1'])
    s.poly([(fx + fl, 2), (fx + 2, 4), (fx + 1, 6), (fx - 1, 6), (fx - 2, 4)], P['f2'])
    s.rect(fx - 1, 4, fx, 6, P['f3'])
    s.line((fx, 6 + y0), (fx, 8 + y0), P['wick'])
    s.ell(1 if face != 's' else 5, 26, 22 if face != 's' else 23, 31, P['wax2'])
    s.ell(6, 18 + y0, 17, 30, P['wax'])
    s.line((11, 22 + y0), (11, 28), P['wax2'], 2)
    s.rect(9, 21 + y0, 9, 23 + y0, P['wax2']); s.rect(14, 24, 14, 26, P['wax2'])
    s.rect(8 + st, 27, 10 + st, 30, P['wax2']); s.rect(13 - st, 27, 15 - st, 30, P['wax2'])
    s.ell(3 + hx, 7 + y0, 20 + hx, 19 + y0, P['wax'])
    if face != 'u': s.ell(2 + hx, 8 + y0, 6 + hx, 15 + y0, P['wax2'])
    s.poly([(14 + hx, 9 + y0), (18 + hx, 3 + y0), (20 + hx, 11 + y0)], P['wax2'])
    s.poly([(15 + hx, 9 + y0), (18 + hx, 5 + y0), (19 + hx, 10 + y0)], P['wax'])
    s.ell(4 + hx, 13 + y0, 6 + hx, 20 + y0, P['wax']); s.ell(18 + hx, 15 + y0, 20 + hx, 20 + y0, P['wax'])
    if face != 'u':
        er = P['f3'] if act else P['eye']
        if face == 'd':
            for ex in (5, 13):
                s.ell(ex, 10 + y0, ex + 5, 16 + y0, P['wick']); s.ell(ex + 1, 11 + y0, ex + 4, 15 + y0, er)
            s.rect(11, 17 + y0, 12, 17 + y0, P['nose']); s.px(11, 19 + y0, P['wick'])
        else:
            s.ell(3, 10 + y0, 8, 16 + y0, P['wick']); s.ell(4, 11 + y0, 7, 15 + y0, er)
            s.px(2, 17 + y0, P['nose'])
    else:
        s.line((8, 12 + y0), (15, 12 + y0), P['wax2'])


def bolso(s, face, f, act, P):
    st, y0 = STEP[f], -BOB[f]
    jy = -3 if act else 0
    hx = -2 if face == 's' else 0
    if act:
        s.rect(8, 22, 9, 24, P['skin']); s.rect(14, 22, 15, 24, P['skin'])
        s.rect(7, 24, 10, 26, P['boot']); s.rect(13, 24, 16, 26, P['boot']); s.px(7, 27, P['heel']); s.px(16, 27, P['heel'])
    else:
        s.rect(9, 24, 10, 26, P['skin']); s.rect(13, 24, 14, 26, P['skin'])
        a, b = (-1 if st > 0 else 0), (-1 if st < 0 else 0)
        s.rect(8, 26 + a, 10, 30 + a, P['boot']); s.rect(13, 26 + b, 15, 30 + b, P['boot'])
        s.rect(7, 30 + a, 10, 30 + a, P['boot2']); s.rect(13, 30 + b, 16, 30 + b, P['boot2'])
        s.px(7, 30 + a, P['heel']); s.px(16, 30 + b, P['heel'])
    s.ell(4, 13 + y0 + jy, 19, 27 + jy, P['skin']); s.ell(7, 16 + y0 + jy, 16, 26 + jy, P['belly'])
    if act:
        s.line((5, 17), (1, 10), P['skin2'], 2); s.line((18, 17), (22, 10), P['skin2'], 2)
    else:
        s.line((5, 17 + y0), (2, 21 + y0), P['skin2'], 2); s.line((2, 21 + y0), (5, 24 + y0), P['skin2'], 2)
        s.line((18, 17 + y0), (21, 21 + y0), P['skin2'], 2); s.line((21, 21 + y0), (18, 24 + y0), P['skin2'], 2)
    s.ell(6 + hx, 9 + y0 + jy, 17 + hx, 17 + y0 + jy, P['skin'])
    if face == 'd':
        s.ell(8, 11 + y0 + jy, 9, 13 + y0 + jy, P['eye']); s.ell(14, 11 + y0 + jy, 15, 13 + y0 + jy, P['eye'])
        s.line((10, 15 + y0 + jy), (13, 15 + y0 + jy), P['skin2']); s.px(7, 14 + y0 + jy, P['cheek']); s.px(16, 14 + y0 + jy, P['cheek'])
    elif face == 's':
        s.ell(7, 11 + y0 + jy, 8, 13 + y0 + jy, P['eye']); s.line((6, 15 + y0 + jy), (9, 15 + y0 + jy), P['skin2']); s.px(8, 14 + y0 + jy, P['cheek'])
    s.ell(0 + hx, 0 + y0 + jy, 23 + hx, 11 + y0 + jy, P['cap'])
    s.rect(1 + hx, 8 + y0 + jy, 22 + hx, 11 + y0 + jy, P['gill'])
    s.ell(0 + hx, 0 + y0 + jy, 23 + hx, 8 + y0 + jy, P['cap'])
    for x in range(2, 22, 3): s.px(x + hx, 11 + y0 + jy, P['capdark'])
    for x, y, r in ((4, 3, 1), (10, 2, 2), (16, 3, 1), (20, 5, 1), (7, 6, 1), (13, 6, 2), (18, 7, 0), (3, 7, 0)):
        s.ell(x + hx, y + y0 + jy, x + r + hx, y + min(r, 1) + y0 + jy, P['spot'])
    if act:
        for x, y in ((2, 0), (21, 1), (11, 0)): s.px(x, y, P['spot'])


def ambar(s, face, f, act, P):
    st, y0 = STEP[f], -BOB[f]
    gl = P['glow2'] if act else P['glow']

    def eyemark(cx, cy):
        s.ell(cx - 2, cy - 3, cx + 2, cy + 3, P['mark']); s.ell(cx - 1, cy - 1, cx + 1, cy + 1, gl)

    def antler(pts):
        for a, b in zip(pts, pts[1:]): s.line(a, b, P['antler'])
        s.px(*pts[-1], P['glow2'] if act else P['antler'])

    def plume(x0, y0_, x1, y1_):
        s.ell(x0, y0_, x1, y1_, P['tail']); s.line((x0 + 2, y0_ + 1), (x1 - 3, y1_ - 2), P['mark'], 2)
        s.px(x0 + 3, y0_ + 4, gl); s.px(x0 + 5, y0_ + 8, gl); s.px(x0 + 2, y0_ + 9, gl)
    la, lb = (-1 if st > 0 else 0), (-1 if st < 0 else 0)
    if face in ('d', 'u'):
        if face == 'd': plume(0, 5 + y0, 9, 17 + y0)
        else: plume(13, 13 + y0, 26, 26)
        s.ell(6, 17 + la, 13, 26, P['shell']); s.ell(27, 17 + lb, 34, 26, P['shell'])
        for x in (7, 9, 11, 28, 30, 32): s.px(x, 26, P['mark'])
        s.px(9, 21, gl); s.px(30, 21, gl)
        s.ell(6, 3 + y0, 33, 20 + y0, P['shell'])
        for x in (9, 14, 26, 31): s.line((x, 6 + y0), (x + (3 if x < 20 else -3), 18 + y0), P['shell2'])
        for x in range(8, 33, 4): s.rect(x, 18 + y0, x + 2, 20 + y0, P['shell2'])
        eyemark(20, 10 + y0)
        s.px(11, 11 + y0, gl); s.px(28, 10 + y0, gl); s.px(16, 7 + y0, P['mark']); s.px(24, 7 + y0, P['mark'])
        if face == 'd':
            s.ell(14, 14, 25, 25, P['shell2']); s.ell(15, 15, 24, 24, P['shell']); s.rect(17, 18, 18, 19, gl); s.rect(21, 18, 22, 19, gl); s.line((18, 22), (21, 22), P['shell2'])
            antler([(16, 16), (13, 11), (11, 5), (12, 2)]); antler([(13, 11), (9, 9)])
            antler([(23, 16), (26, 11), (28, 4), (27, 1)]); antler([(26, 11), (30, 9)])
    else:
        plume(30, 4 + y0, 39, 15 + y0)
        s.ell(9, 17 + la, 15, 26, P['shell']); s.ell(24, 17 + lb, 31, 26, P['shell'])
        s.ell(9, 5 + y0, 34, 21 + y0, P['shell'])
        for x in (13, 18, 28): s.line((x, 7 + y0), (x + 2, 19 + y0), P['shell2'])
        eyemark(21, 12 + y0); s.px(15, 11 + y0, gl); s.px(29, 12 + y0, gl)
        s.ell(0, 10, 11, 21, P['shell2']); s.ell(1, 11, 11, 21, P['shell']); s.rect(3, 14, 4, 15, gl); s.px(1, 18, P['mark'])
        antler([(6, 11), (4, 6), (6, 2)]); antler([(9, 11), (11, 6), (13, 2)]); antler([(4, 6), (1, 4)])
    if act:
        for x, y in ((5, 8), (20, 4), (33, 9), (12, 18), (27, 17)): s.px(x, y + y0, P['glow2'])


def fenrir(s, face, f, act, P):
    st, y0 = STEP[f], -BOB[f]
    a, b = (-1 if st > 0 else 0), (-1 if st < 0 else 0)
    s.rect(9, 25, 11, 28 + a, P['armor2']); s.rect(16, 25, 18, 28 + b, P['armor2'])
    for x in (8, 10, 12): s.px(x - 1, 30 + a, P['claw']); s.px(x - 1, 29 + a, P['claw'])
    for x in (15, 17, 19): s.px(x - 1, 30 + b, P['claw']); s.px(x - 1, 29 + b, P['claw'])
    s.rect(8, 28 + a, 11, 28 + a, P['claw']); s.rect(15, 28 + b, 18, 28 + b, P['claw'])
    hx = -3 if face == 's' else 0
    if face == 's':
        s.ell(3, 10 + y0, 12, 23 + y0, P['shield']); s.ell(4, 11 + y0, 11, 22 + y0, P['shield2']); s.ell(6, 14 + y0, 9, 19 + y0, P['shield'])
    else:
        s.ell(21, 9 + y0, 27, 20 + y0, P['shield']); s.ell(22, 10 + y0, 26, 19 + y0, P['shield2']); s.px(24, 14 + y0, P['shield'])
    if act:
        s.line((5, 20), (16, 6), P['blade'], 2); s.line((22, 20), (11, 6), P['blade'], 2)
        s.px(14, 5, '#ffffff'); s.px(12, 5, '#ffffff'); s.px(6, 19, P['blade2']); s.px(21, 19, P['blade2'])
    else:
        s.line((5, 20 + y0), (0 if face != 's' else 2, 29 + y0), P['blade'], 2)
        if face != 's': s.line((22, 20 + y0), (27, 28 + y0), P['blade'], 2)
    s.poly([(7, 12 + y0), (20, 12 + y0), (19, 25), (8, 25)], P['armor'])
    for y in (15, 21): s.line((9, y + y0), (18, y + y0), P['armor2'])
    s.rect(8, 18 + y0, 19, 19 + y0, P['belt']); s.px(13, 18 + y0, P['blade'])
    s.poly([(8, 22 + y0), (19, 22 + y0), (20, 27), (7, 27)], P['armor2'])
    for x in range(8, 20, 2): s.px(x, 27, P['armor'])
    s.ell(3, 12 + y0, 7, 20 + y0, P['head']); s.px(2, 13 + y0, P['claw']); s.px(2, 16 + y0, P['claw']); s.px(3, 11 + y0, P['claw'])
    if face != 's':
        s.ell(20, 12 + y0, 24, 20 + y0, P['head']); s.px(25, 13 + y0, P['claw']); s.px(25, 16 + y0, P['claw'])
    s.ell(9 + hx, 2 + y0, 18 + hx, 10 + y0, P['head'])
    s.line((11 + hx, 3 + y0), (8 + hx, 1 + y0), P['head2']); s.line((8 + hx, 1 + y0), (5 + hx, 2 + y0), P['head2'])
    s.line((16 + hx, 3 + y0), (19 + hx, 1 + y0), P['head2']); s.line((19 + hx, 1 + y0), (22 + hx, 2 + y0), P['head2'])
    s.ell(7, 8 + y0, 20, 13 + y0, P['scarf'])
    if face != 'u':
        ec = '#ff3030' if act else P['eye']
        s.rect(11 + hx, 5 + y0, 12 + hx, 6 + y0, ec)
        if face == 'd': s.rect(15 + hx, 5 + y0, 16 + hx, 6 + y0, ec)
        if not act: s.px(11 + hx, 5 + y0, '#ffffff')
    else:
        s.line((10, 4 + y0), (17, 4 + y0), P['head2'])


# ---------------------------------------------------------------- paletas
PAL = {
    'bartolomeo': dict(quill='#8a5a2b', quill2='#c79a5a', body='#f0d9a8', ear='#b88a8a', paw='#b57a5a', ol='#3b2616', eye='#1a1a1a'),
    'gactus': dict(g='#7fae3d', g2='#4f8a2e', spine='#f2f0b0', flower='#f4d03f', leg='#3fa7a0', ol='#1f3d1a', eye='#2a2a10', eyeA='#c02020'),
    'gatongo': dict(cap='#f5a623', cap2='#ffc860', stem='#b8612f', gill='#8c3f1e', grass='#3f8f3f', ol='#4a2a10', eye='#6a2d2d'),
    'ignis': dict(moss='#5f9a45', moss2='#477a35', leg='#2f5a2a', white='#ffffff', flowers=['#4f6fe0', '#e04f8a', '#ffffff'], center='#f4d03f', ol='#1f3a1f'),
    'kira': dict(cap='#e87fb0', cap2='#f4b6d2', dots='#ffffff', body='#fdf5fa', blush='#f0a0c0', leaf='#8fb59a', eye='#222222', ol='#4a2a40'),
    'manuelitos': dict(rock='#9a6a3c', rock2='#b98652', rock3='#6f4726', hole='#1a1008', glow='#ffcc33', soil='#4a3018', moss='#6fb03a', flower='#ee6f8a', center='#ffe14a', ol='#2e1c0e'),
    'planta1': {'pump': '#f4a21e', 'pump2': '#ffc93c', 'in': '#4a1e0a', 'vine': '#6fa83a', 'vine2': '#4d8a2a', 'teeth': '#ffd966', 'ol': '#2a1a05'},
    'planta2': {'petal': '#d9453a', 'petal2': '#f08a6a', 'in': '#0a0505', 'teeth': '#f6e0c0', 'stem': '#4d7a2f', 'leaf': '#2f6a2f', 'leaf2': '#4f9a4f', 'drip': '#c8d86a', 'ol': '#2a0f0f'},
    'producto666': dict(wing='#f4f4f4', wingdark='#111111', bone='#e6e6e6', bone2='#8a8a8a', leg='#222222', socket='#000000', eyeA='#ff2020', ol='#000000'),
    'tizon': dict(stone='#9a9a94', stone2='#b9b9b2', stone3='#6c6c68', moss='#7ac43a', moss2='#4f9a22', eye='#ffe14a', ol='#2a2a22'),
    'vortice': dict(bark='#7a4f2a', bark2='#a8743a', glow='#c8e83a', glow2='#8ab81a', eye='#a6ff3a', pupil='#102000', ol='#2a1a08'),
    'zenits': dict(hat='#7a6a35', hat2='#9a8a45', skin='#6fcf3a', skin2='#4fa02a', rim='#d9701a', lens='#fff3d9', fork='#a0a0a0', ol='#2a2410'),
    'aurelio': dict(skin='#5fc23a', skin2='#3f9a28', hair='#2f7a28', ear='#e8a860', nose='#e8873a', tunic='#8a5528', tunic2='#6a3e1a', club='#d9731a', club2='#a8520e', spike='#f0e0b0', ol='#1f3a14'),
    'luminan': dict(wax='#fff7e0', wax2='#f3dc9c', eye='#fde6b0', nose='#f0907a', wick='#2a2418', f1='#d02020', f2='#f08020', f3='#ffd030', ol='#2a2418'),
    'bolso': dict(cap='#d9453a', capdark='#a8322a', spot='#f2dcc0', gill='#b07a5a', skin='#8fb85a', skin2='#6f9a3f', belly='#f0dcb0', boot='#f0a820', boot2='#c88010', heel='#c03020', cheek='#e89a8a', eye='#111111', ol='#2a2010'),
    'ambar': dict(shell='#f2f4f8', shell2='#aeb8cc', mark='#1c2230', glow='#38c8ff', glow2='#c4f2ff', antler='#8a7f62', tail='#e8ecf2', ol='#2a3550'),
    'fenrir': dict(head='#d9702a', head2='#9a4a18', scarf='#9a9080', armor='#2f4a3a', armor2='#1f3226', belt='#6a4a2a', blade='#cfd4da', blade2='#8a9098', shield='#6a4a30', shield2='#9a9aa0', claw='#c05a20', eye='#101010', ol='#1a1410'),
}


def variant(base, **kw):
    d = dict(PAL[base]); d.update(kw); return d


# id, función de dibujo, (ancho, alto) del frame en px de arte, offset x, paleta
SPECS = [
    ('luminan', luminan, (24, 32), 0, PAL['luminan']),
    ('bolso', bolso, (24, 32), 0, PAL['bolso']),
    ('ambar', ambar, (40, 28), 0, PAL['ambar']),
    ('aurelio', aurelio, (24, 28), 0, PAL['aurelio']),
    ('fenrir', fenrir, (28, 32), 0, PAL['fenrir']),
    ('bartolomeo', bartolomeo, (16, 16), 0, PAL['bartolomeo']),
    ('bartolomeo_nevado', bartolomeo, (16, 16), 0, variant('bartolomeo', quill='#9fb6c9', quill2='#e6f0f8', body='#ffffff', ear='#c9a9c0', paw='#b9a0b0', ol='#2d3e55')),
    ('gactus', gactus, (18, 16), 0, PAL['gactus']),
    ('gatongo', gatongo, (18, 18), 0, PAL['gatongo']),
    ('ignis', ignis, (16, 16), 0, PAL['ignis']),
    ('ignis_violeta', ignis, (16, 16), 0, variant('ignis', flowers=['#9b59d6'], moss='#4f8a60', moss2='#3a6a4a', leg='#2a4a3a', ol='#1a3a2a')),
    ('ignis_dorado', ignis, (16, 16), 0, variant('ignis', flowers=['#f4d03f', '#f4b030', '#fff2a0'], center='#d98312', moss='#7aa840', moss2='#5a8a30')),
    ('kira', kira, (18, 20), 0, PAL['kira']),
    ('kira_escarcha', kira, (18, 20), 0, variant('kira', cap='#6fa8e8', cap2='#bfdcf6', body='#f4fbff', blush='#a8d0f0', leaf='#a0c8d0', ol='#2a3a5a')),
    ('manuelitos', manuelitos, (20, 18), 0, PAL['manuelitos']),
    ('manuelitos_nieve', manuelitos, (20, 18), 0, variant('manuelitos', rock='#e4e9ee', rock2='#ffffff', rock3='#b0b8c4', soil='#6a6a70', moss='#a8d8e8', flower='#7ab0f0', glow='#7ae0ff', ol='#4a5260')),
    ('manuelitos_pilar', pilar, (14, 24), 0, dict(PAL['manuelitos'], toe='#e8e0c8')),
    ('planta1', planta1, (22, 18), 0, PAL['planta1']),
    ('planta2', planta2, (18, 24), 0, PAL['planta2']),
    ('planta2_escarchada', planta2, (18, 24), 0, variant('planta2', petal='#4f9ee0', petal2='#b0dcff', stem='#3a8a8a', leaf='#2a6a7a', leaf2='#5aaaa0', drip='#e8faff', ol='#1a2a4a')),
    ('producto666', producto, (24, 24), 0, PAL['producto666']),
    ('tizon', tizon, (28, 26), 0, PAL['tizon']),
    ('vortice', vortice, (22, 24), 0, PAL['vortice']),
    ('zenits', zenits, (18, 22), 1, PAL['zenits']),
    ('zenits_arenas', zenits, (18, 22), 1, variant('zenits', hat='#c9a35a', hat2='#e3c47f', skin='#a8c050', skin2='#7a9a30', rim='#2a7fd0', fork='#d9c070', ol='#3a2e10')),
]
assert len(SPECS) == 25


def render_frame(fn, wh, ox, pal, face, f, act):
    s = S(wh[0], wh[1], ox, 0)
    fn(s, face, f, act, pal)
    s.outline(pal['ol'])
    return s.im


def build_sheet(fn, wh, ox, pal):
    w, h = wh
    sheet = Image.new('RGBA', (w * COLS, h * ROWS), (0, 0, 0, 0))
    for f in range(4):
        d = render_frame(fn, wh, ox, pal, 'd', f, 0)
        l = render_frame(fn, wh, ox, pal, 's', f, 0)
        u = render_frame(fn, wh, ox, pal, 'u', f, 0)
        a = render_frame(fn, wh, ox, pal, 'd', f, 1)
        sheet.paste(d, (f * w, 0)); sheet.paste(l, (f * w, h))
        sheet.paste(l.transpose(Image.FLIP_LEFT_RIGHT), (f * w, 2 * h))
        sheet.paste(u, (f * w, 3 * h)); sheet.paste(a, (f * w, 4 * h))
    return sheet


def main():
    spr = os.path.join(ROOT, 'assets', 'sprites'); ani = os.path.join(ROOT, 'assets', 'animations')
    os.makedirs(spr, exist_ok=True); os.makedirs(ani, exist_ok=True)
    data = {}
    for cid, fn, wh, ox, pal in SPECS:
        sheet = build_sheet(fn, wh, ox, pal)
        sheet.save(os.path.join(spr, cid + '.png'))
        data[cid] = dict(file=cid + '.png', fw=wh[0], fh=wh[1], cols=COLS, rows=ROWS, scale=SCALE)
        anim = dict(id=cid, sheet='../sprites/' + cid + '.png', frameWidth=wh[0], frameHeight=wh[1], scale=SCALE,
                    worldWidth=wh[0] * SCALE, worldHeight=wh[1] * SCALE,
                    directions={'down': 0, 'left': 1, 'right': 2, 'up': 3}, actRow=4,
                    animations={'walk': {'frames': [0, 1, 2, 3], 'fps': 7, 'loop': True},
                                'idle': {'frames': [0, 1], 'fps': 2, 'loop': True},
                                'act': {'row': 4, 'frames': [0, 1, 2, 3], 'fps': 8, 'loop': True}})
        with open(os.path.join(ani, cid + '.json'), 'w', encoding='utf-8') as fh:
            json.dump(anim, fh, indent=2, ensure_ascii=False)
    js = ("// GENERADO por tools/generate_sprites.py — no editar a mano.\n"
          "// Medidas de cada spritesheet (en píxeles de arte; el juego los dibuja x scale).\n"
          "export const SPRITES = " + json.dumps(data, indent=4) + ";\n")
    with open(os.path.join(ROOT, 'creatures', 'spriteData.js'), 'w', encoding='utf-8') as fh:
        fh.write(js)
    print('OK:', len(SPECS), 'spritesheets')


if __name__ == '__main__':
    main()
