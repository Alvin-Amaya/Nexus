#!/usr/bin/env python3
"""Genera los iconos (16x16, pixel art) de todos los objetos de Nexus_Inventory.

Uso (desde la raíz del paquete):  python3 tools/generate_icons.py      (requiere Pillow)
Escribe assets/<carpeta>/<id>.png y src/items/iconData.js (lista id -> ruta).
Mismo estilo que las criaturas: rejilla de 16 px, contorno oscuro de 1 px, paleta saturada;
el juego los amplía x2 (32 px) y la interfaz x2-x4.
"""
import json, os
from PIL import Image, ImageDraw, ImageColor

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OL = '#2b2230'
rgb = lambda c: ImageColor.getrgb(c) + (255,)


class S:
    def __init__(s):
        s.im = Image.new('RGBA', (16, 16), (0, 0, 0, 0)); s.d = ImageDraw.Draw(s.im)
    def px(s, x, y, c):
        if 0 <= x < 16 and 0 <= y < 16: s.im.putpixel((int(x), int(y)), rgb(c))
    def rect(s, x0, y0, x1, y1, c): s.d.rectangle([x0, y0, x1, y1], fill=rgb(c))
    def ell(s, x0, y0, x1, y1, c): s.d.ellipse([x0, y0, x1, y1], fill=rgb(c))
    def poly(s, pts, c): s.d.polygon(pts, fill=rgb(c))
    def line(s, a, b, c, w=1): s.d.line([a, b], fill=rgb(c), width=w)
    def outline(s, c=OL):
        P = s.im.copy().load(); o = rgb(c)
        for y in range(16):
            for x in range(16):
                if P[x, y][3] == 0:
                    for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                        nx, ny = x + dx, y + dy
                        if 0 <= nx < 16 and 0 <= ny < 16 and P[nx, ny][3] > 0:
                            s.im.putpixel((x, y), o); break


GLASS = '#cfe9f2'
SYM = {  # patrones 3x3 para las cápsulas
    'leaf': ['.##', '##.', '#..'], 'snow': ['#.#', '.#.', '#.#'], 'sun': ['.#.', '###', '.#.'],
    'moon': ['##.', '#..', '##.'], 'rock': ['###', '#.#', '###'], 'eye': ['.#.', '#.#', '.#.'],
    'cross': ['.#.', '###', '.#.'], 'star': ['#.#', '.#.', '#.#'], 'none': ['...', '...', '...']
}


def bottle(s, P):
    sz = P.get('size', 'm')
    body, neck, ck = {'s': ((4, 7, 11, 14), (7, 4, 8, 7), (6, 2, 9, 3)),
                      'm': ((3, 6, 12, 14), (6, 3, 9, 6), (6, 1, 9, 2)),
                      'l': ((2, 5, 13, 14), (6, 2, 9, 5), (5, 1, 10, 1))}[sz]
    s.ell(*body, GLASS); s.rect(*neck, GLASS); s.rect(*ck, P.get('cork', '#b8803f'))
    s.ell(body[0] + 1, body[1] + 2, body[2] - 1, body[3] - 1, P['liq'])
    s.px(body[0] + 2, body[1] + 3, '#ffffff')
    cx, cy = (body[0] + body[2]) // 2, (body[1] + body[3]) // 2 + 1
    m = P.get('mark')
    if m == 'cross':
        for dx, dy in ((0, -1), (0, 0), (0, 1), (-1, 0), (1, 0)): s.px(cx + dx, cy + dy, '#ffffff')
    elif m == 'star':
        for dx, dy in ((0, -1), (0, 1), (-1, 0), (1, 0), (0, 0)): s.px(cx + dx, cy + dy, '#ffe680')
    elif m == 'wing':
        for dx, dy in ((-2, 0), (-1, -1), (-3, -1), (2, 0), (1, -1), (3, -1), (0, 0)): s.px(cx + dx, cy + dy, '#ffffff')
    elif m == 'drop':
        s.px(cx, cy - 1, '#ffffff'); s.px(cx - 1, cy, '#ffffff'); s.px(cx + 1, cy, '#ffffff'); s.px(cx, cy + 1, '#ffffff')


def jar(s, P):
    s.rect(3, 6, 12, 14, GLASS); s.ell(3, 12, 12, 14, GLASS)
    s.rect(3, 3, 12, 5, P['lid']); s.line((3, 4), (12, 4), P.get('lid2', '#8a6a30'))
    s.rect(4, 7, 11, 13, P['liq']); s.px(5, 8, '#ffffff')
    for x, y in ((7, 9), (8, 10), (9, 9), (8, 11)): s.px(x, y, P.get('leaf', '#2f7a28'))


def bowl(s, P):
    s.ell(1, 8, 14, 14, '#b5733a'); s.rect(1, 8, 14, 9, '#b5733a'); s.line((3, 13), (12, 13), '#8a5528')
    s.ell(2, 6, 13, 10, P['soup'])
    for x, y, c in ((5, 7, '#d9453a'), (9, 8, '#d9453a'), (7, 8, '#f2dcc0'), (11, 7, '#f2dcc0')): s.px(x, y, c)
    for x, y in ((6, 3), (7, 4), (9, 2), (9, 4)): s.px(x, y, '#ffffff')


def flask(s, P):
    s.ell(3, 6, 12, 14, GLASS); s.rect(6, 3, 9, 6, GLASS)
    s.rect(5, 1, 10, 3, '#5f9a45'); s.px(11, 1, '#7fc060'); s.px(12, 2, '#7fc060'); s.px(4, 1, '#477a35')
    s.ell(4, 8, 11, 13, P['liq']); s.px(5, 9, '#ffffff'); s.px(9, 11, '#ffffff'); s.px(7, 10, '#e8ffd0')


def tear(s, P):
    s.poly([(8, 1), (12, 8), (11, 12), (8, 14), (5, 12), (4, 8)], P['body'])
    s.poly([(8, 3), (10, 8), (9, 12), (7, 12)], P['hi']); s.px(7, 6, '#ffffff'); s.px(6, 8, '#ffffff')
    for x, y, c in ((8, 0, '#f08020'), (7, 1, '#ffd030'), (9, 1, '#d02020')): s.px(x, y, c)


def feather(s, P):
    s.poly([(3, 13), (4, 7), (8, 3), (12, 2), (13, 3), (10, 9), (5, 13)], P['vane'])
    s.poly([(5, 12), (6, 8), (9, 5), (11, 4), (9, 8)], P['hi'])
    s.line((3, 13), (12, 2), P['spine']); s.px(2, 14, P['spine'])


def capsule(s, P):
    """Cápsula alargada en diagonal: mitad de color (arriba a la derecha, con símbolo) + mitad clara."""
    A, B, R = (4.3, 11.7), (11.7, 4.3), 3.6
    ax, ay, bx, by = A[0], A[1], B[0], B[1]
    L2 = (bx - ax) ** 2 + (by - ay) ** 2
    for y in range(16):
        for x in range(16):
            t = max(0.0, min(1.0, ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / L2))
            d = ((x - (ax + t * (bx - ax))) ** 2 + (y - (ay + t * (by - ay))) ** 2) ** .5
            if d > R: continue
            col = P['top'] if t >= .5 else P['bot']
            if abs(t - .5) < .07: col = P.get('ring', '#3a3448')
            elif d > R - 1.0 and x + y > 15: col = '#00000033'[:7] if False else None
            if col: s.px(x, y, col)
    # volumen: sombra en el borde inferior-derecho y brillo en el superior-izquierdo
    for y in range(16):
        for x in range(16):
            t = max(0.0, min(1.0, ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / L2))
            d = ((x - (ax + t * (bx - ax))) ** 2 + (y - (ay + t * (by - ay))) ** 2) ** .5
            if d <= R and abs(t - .5) >= .07:
                px = s.im.getpixel((x, y))
                side = (x - (ax + t * (bx - ax))) + (y - (ay + t * (by - ay)))   # >0: hacia abajo-derecha
                if d > R - 1.1 and side > 0:
                    s.px(x, y, '#%02x%02x%02x' % tuple(int(c * .72) for c in px[:3]))
                elif d > R - 1.6 and side < 0 and d < R - 0.4:
                    s.px(x, y, '#%02x%02x%02x' % tuple(min(255, int(c + (255 - c) * .5)) for c in px[:3]))
    s.px(5, 9, '#ffffff'); s.px(6, 8, '#ffffff'); s.px(9, 5, '#ffffffff'[:7])
    pat = SYM[P.get('sym', 'none')]
    for j, row in enumerate(pat):
        for i, ch in enumerate(row):
            if ch == '#': s.px(10 + i - 1, 6 + j - 1, P.get('symc', '#ffffff'))


def shield(s, P):
    s.poly([(3, 2), (12, 2), (12, 9), (8, 14), (3, 9)], '#8a5528')
    s.poly([(4, 3), (11, 3), (11, 9), (8, 12), (4, 9)], '#a8743a')
    s.line((7, 3), (7, 11), '#6a3e1a'); s.line((4, 6), (11, 6), '#6a3e1a')
    for x, y in ((9, 5), (10, 4), (9, 4), (8, 5)): s.px(x, y, '#5fc23a')


def rune(s, P):
    s.poly([(4, 2), (11, 2), (13, 7), (11, 14), (4, 14), (2, 7)], '#7a86a8')
    s.poly([(5, 3), (10, 3), (11, 7), (9, 12), (5, 12), (4, 7)], '#9aa6c8')
    for a, b in (((8, 4), (8, 11)), ((6, 6), (10, 6)), ((6, 9), (8, 7)), ((10, 9), (8, 7))): s.line(a, b, '#38c8ff')
    s.px(8, 8, '#c4f2ff')


def bait(s, P):
    s.poly([(0, 5), (4, 8), (0, 11)], '#ff8ab8'); s.poly([(15, 5), (11, 8), (15, 11)], '#ff8ab8')
    s.ell(3, 4, 12, 12, '#f0b030'); s.ell(4, 5, 8, 8, '#ffd870'); s.px(5, 6, '#ffffff')
    s.line((9, 6), (10, 10), '#d98312')


def chunk(s, P):
    s.poly([(3, 6), (6, 3), (11, 4), (13, 8), (11, 12), (6, 13), (3, 10)], P['c1'])
    s.poly([(5, 6), (7, 4), (10, 5), (11, 8), (8, 9)], P['c2']); s.px(6, 5, '#ffffff'); s.px(7, 5, '#ffffffff'[:7])
    if P.get('flame'):
        for x, y, c in ((12, 2, '#f08020'), (12, 1, '#ffd030')): s.px(x, y, c)


def pouch(s, P):
    s.ell(3, 6, 12, 14, '#a8743a'); s.rect(5, 4, 10, 7, '#a8743a'); s.rect(5, 5, 10, 5, '#d8b070')
    s.line((4, 8), (11, 8), '#8a5528'); s.px(6, 10, '#c8e83a'); s.px(9, 11, '#c8e83a')
    for x, y in ((4, 2), (11, 1), (13, 4), (2, 5)): s.px(x, y, '#8ab81a')


def bundle(s, P):
    for x in range(3, 13): s.line((x, 4 + (x % 3)), (x + (1 if x % 2 else -1), 13), '#5f9a45')
    s.ell(2, 7, 13, 11, '#7fc060'); s.rect(2, 8, 13, 9, '#8a5528'); s.px(5, 6, '#a8e080'); s.px(10, 5, '#a8e080')


def crystal(s, P):
    s.poly([(8, 1), (12, 6), (10, 14), (6, 14), (4, 6)], P['c1'])
    s.poly([(8, 1), (12, 6), (8, 8)], P['c2']); s.poly([(8, 1), (4, 6), (8, 8)], P['c3'])
    s.px(7, 4, '#ffffff'); s.px(6, 6, '#ffffff')


def thorn(s, P):
    s.poly([(2, 13), (4, 11), (13, 2), (11, 9), (5, 13)], '#f2f0b0'); s.line((3, 12), (12, 3), '#c8c080')
    s.poly([(2, 13), (4, 11), (6, 13), (4, 14)], '#7fae3d')


def logslice(s, P):
    s.ell(2, 3, 13, 13, '#7a4f2a'); s.ell(4, 5, 11, 11, '#c8a060'); s.ell(6, 7, 9, 9, '#a8743a'); s.px(7, 8, '#7a4f2a')
    for x, y in ((12, 2), (13, 3), (3, 2)): s.px(x, y, '#c8e83a')


def plate(s, P):
    s.poly([(3, 4), (12, 3), (14, 9), (9, 13), (3, 11)], '#d9702a'); s.poly([(4, 5), (11, 4), (12, 8), (8, 11), (4, 10)], '#e8903a')
    s.line((4, 7), (11, 7), '#a8501a'); s.line((6, 5), (6, 10), '#a8501a'); s.px(10, 5, '#ffffff')


def quill(s, P):
    s.poly([(8, 1), (10, 12), (8, 14), (6, 12)], '#f0d9a8'); s.line((8, 2), (8, 13), '#8a5a2b')
    for y in (5, 8, 11): s.line((7, y), (9, y), '#8a5a2b')


def key(s, P):
    s.ell(2, 2, 7, 7, '#f3c64d'); s.ell(4, 4, 5, 5, '#2b2230'); s.px(3, 3, '#ffffff')
    s.line((6, 6), (13, 13), '#f3c64d', 2); s.px(11, 12, '#f3c64d'); s.px(13, 10, '#f3c64d'); s.px(12, 13, '#c9a030')


def letter(s, P):
    s.rect(2, 4, 13, 12, '#f2e8c8'); s.line((2, 4), (7, 8), '#c9b890'); s.line((13, 4), (8, 8), '#c9b890')
    s.line((2, 12), (6, 8), '#e0d4b0'); s.line((13, 12), (9, 8), '#e0d4b0'); s.ell(6, 7, 9, 10, '#d9453a'); s.px(7, 8, '#ff8a7a')


def scroll(s, P):
    s.rect(3, 3, 12, 13, '#e8d4a0'); s.ell(2, 1, 13, 4, '#c9a868'); s.ell(2, 12, 13, 15, '#c9a868')
    for x, y in ((5, 6), (6, 7), (8, 7), (9, 8), (10, 10)): s.px(x, y, '#a8501a')
    s.px(10, 5, '#d9453a'); s.px(11, 6, '#d9453a'); s.px(11, 5, '#d9453a'); s.px(10, 6, '#d9453a')


def orb(s, P):
    s.ell(1, 1, 14, 14, '#4a4458'); s.ell(3, 3, 12, 12, P['c1']); s.ell(5, 5, 10, 10, P['c2'])
    s.px(6, 5, '#ffffff'); s.px(5, 6, '#ffffff')
    for x, y in ((7, 0), (0, 7), (15, 7), (7, 15)): s.px(x, y, P['c2'])


def coin(s, P):
    s.ell(2, 2, 13, 13, '#c9a030'); s.ell(4, 4, 11, 11, '#f3c64d'); s.rect(7, 5, 8, 10, '#a88020'); s.px(5, 4, '#ffffff')


def fossil(s, P):
    s.ell(2, 2, 13, 13, '#a89878'); s.ell(4, 4, 11, 11, '#8a7a5c'); s.ell(5, 5, 10, 10, '#a89878'); s.ell(7, 7, 8, 8, '#8a7a5c')
    s.px(11, 3, '#c8b898'); s.px(3, 10, '#c8b898')


def flower(s, P):
    s.line((8, 8), (8, 14), '#4d8a2a'); s.ell(4, 10, 7, 12, '#6fb03a'); s.ell(9, 11, 12, 13, '#6fb03a')
    for x, y in ((8, 1), (5, 3), (11, 3), (5, 6), (11, 6)): s.ell(x - 1, y - 1, x + 1, y + 1, '#ee6f8a')
    s.ell(7, 3, 9, 6, '#ffe14a')


def seal(s, P):
    s.ell(1, 1, 14, 14, '#a8322a'); s.ell(3, 3, 12, 12, '#d9453a'); s.ell(5, 5, 10, 10, '#a8322a')
    for x, y in ((8, 4), (8, 11), (4, 8), (11, 8), (8, 8)): s.px(x, y, '#f3c64d')
    s.px(5, 4, '#ff8a7a')


ICONS = [
    # ---- curaciones
    ('potion_small', 'healing', bottle, dict(size='s', liq='#e86a7a', mark='cross')),
    ('potion', 'healing', bottle, dict(size='m', liq='#e8404f', mark='cross')),
    ('potion_large', 'healing', bottle, dict(size='l', liq='#c02a8a', mark='cross', cork='#f3c64d')),
    ('elixir', 'healing', bottle, dict(size='l', liq='#4fa0f0', mark='star', cork='#f3c64d')),
    ('balm', 'healing', jar, dict(lid='#5f9a45', lid2='#477a35', liq='#9ad86a')),
    ('mushroom_stew', 'healing', bowl, dict(soup='#e8932f')),
    ('moss_nectar', 'healing', flask, dict(liq='#8ee06a')),
    ('solar_feather', 'healing', feather, dict(vane='#f5a623', hi='#ffd870', spine='#c9701a')),
    ('luminan_tear', 'healing', tear, dict(body='#f3dc9c', hi='#fff7e0')),
    # ---- cápsulas
    ('capsule_basic', 'capsules', capsule, dict(top='#d9453a', bot='#f4f4f4')),
    ('capsule_super', 'capsules', capsule, dict(top='#3a7fd0', bot='#f4f4f4', ring='#8ab8f0')),
    ('capsule_ultra', 'capsules', capsule, dict(top='#2a2a34', bot='#f3c64d', ring='#f3c64d')),
    ('capsule_natural', 'capsules', capsule, dict(top='#4f9a3a', bot='#e8f4d0', sym='leaf', symc='#2f6a22')),
    ('capsule_glacial', 'capsules', capsule, dict(top='#6fc8f0', bot='#f0fbff', sym='snow', symc='#3a7fb0')),
    ('capsule_solar', 'capsules', capsule, dict(top='#f5a623', bot='#fff2c8', sym='sun', symc='#c9701a')),
    ('capsule_umbral', 'capsules', capsule, dict(top='#5a3a8a', bot='#d8d0e8', sym='moon', symc='#3a2260')),
    ('capsule_terrestrial', 'capsules', capsule, dict(top='#9a6a3c', bot='#f0e0c8', sym='rock', symc='#6f4726')),
    ('capsule_stealth', 'capsules', capsule, dict(top='#3a4a5a', bot='#c8d4e0', sym='eye', symc='#1a2430')),
    ('capsule_healing', 'capsules', capsule, dict(top='#ee6f9a', bot='#fff0f5', sym='cross', symc='#c02a60')),
    ('capsule_nexus', 'capsules', capsule, dict(top='#f3c64d', bot='#ffffff', sym='star', symc='#c02a60', ring='#d9453a')),
    # ---- especiales
    ('vigor_tonic', 'special', bottle, dict(size='m', liq='#f5d442', mark='wing')),
    ('bark_shield', 'special', shield, {}),
    ('return_stone', 'special', rune, {}),
    ('sweet_bait', 'special', bait, {}),
    # ---- materiales
    ('amber_resin', 'materials', chunk, dict(c1='#e8932f', c2='#ffc860')),
    ('eternal_wax', 'materials', chunk, dict(c1='#f3dc9c', c2='#fff7e0', flame=True)),
    ('dry_spores', 'materials', pouch, {}),
    ('moss_fiber', 'materials', bundle, {}),
    ('frost_crystal', 'materials', crystal, dict(c1='#6fc8f0', c2='#bfe9ff', c3='#3a9ad0')),
    ('cactus_thorn', 'materials', thorn, {}),
    ('living_bark', 'materials', logslice, {}),
    ('chitin_plate', 'materials', plate, {}),
    ('hedgehog_quill', 'materials', quill, {}),
    # ---- coleccionables
    ('ancient_coin', 'collectibles', coin, {}),
    ('fossil_spiral', 'collectibles', fossil, {}),
    ('sanctuary_seal', 'collectibles', seal, {}),
    ('stone_flower', 'collectibles', flower, {}),
    ('nexus_shard', 'collectibles', crystal, dict(c1='#9a6ae0', c2='#d8b8ff', c3='#5a3aa0')),
    ('lucky_feather', 'collectibles', feather, dict(vane='#5fc23a', hi='#a8e880', spine='#2f7a28')),
    # ---- misión
    ('sanctuary_key', 'quest', key, {}),
    ('aurelio_letter', 'quest', letter, {}),
    ('desert_map', 'quest', scroll, {}),
    ('core_luminan', 'quest', orb, dict(c1='#d02020', c2='#ffd030')),
    ('core_bolso', 'quest', orb, dict(c1='#2f7a28', c2='#a8e880')),
    ('core_ambar', 'quest', orb, dict(c1='#2a70c0', c2='#bff0ff')),
    ('core_fenrir', 'quest', orb, dict(c1='#c05a20', c2='#ffd070')),
]


def main():
    data = {}
    for cid, folder, fn, P in ICONS:
        s = S(); fn(s, P); s.outline()
        os.makedirs(os.path.join(ROOT, 'assets', folder), exist_ok=True)
        s.im.save(os.path.join(ROOT, 'assets', folder, cid + '.png'))
        data[cid] = f'{folder}/{cid}.png'
    js = ("// GENERADO por tools/generate_icons.py — no editar a mano.\n"
          "// id de objeto -> ruta del icono relativa a assets/\n"
          "export const ICON_PATHS = " + json.dumps(data, indent=4) + ";\n")
    open(os.path.join(ROOT, 'src', 'items', 'iconData.js'), 'w', encoding='utf-8').write(js)
    print('OK', len(ICONS), 'iconos')


if __name__ == '__main__':
    main()
