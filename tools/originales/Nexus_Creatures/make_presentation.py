#!/usr/bin/env python3
"""Genera las imágenes de presentación (preview/*.png) a partir de assets/sprites.
Uso:  python3 tools/make_presentation.py     (requiere Pillow)"""
import json, os, re
from PIL import Image, ImageDraw, ImageFont

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FONT = '/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf'
FONTB = '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'
f = lambda s, b=False: ImageFont.truetype(FONTB if b else FONT, s)

txt = open(os.path.join(ROOT, 'creatures', 'spriteData.js'), encoding='utf-8').read()
SPR = json.loads(txt[txt.index('{'):txt.rindex('}') + 1])

# (id, nombre, rol, variante?)
SPECIAL = [('luminan', 'Luminan', 'JEFE · Santuario'), ('bolso', 'Bolso', 'JEFE · Bosque'), ('ambar', 'Ámbar', 'JEFA · Zona Helada'),
           ('aurelio', 'Aurelio', 'PROTECTOR · Aldea'), ('fenrir', 'Fenrir', 'JEFE · Desierto')]
COMMON = [('bartolomeo', 'Bartolomeo', ''), ('bartolomeo_nevado', 'Bartolomeo Nevado', 'variante'), ('gactus', 'Gactus', ''),
          ('gatongo', 'Gatongo', ''), ('ignis', 'Ignis', ''), ('ignis_violeta', 'Ignis Violeta', 'variante'),
          ('ignis_dorado', 'Ignis Dorado', 'variante'), ('kira', 'Kira', ''), ('kira_escarcha', 'Kira Escarcha', 'variante'),
          ('manuelitos', 'Manuelitos', ''), ('manuelitos_nieve', 'Manuelitos Nieve', 'variante'), ('manuelitos_pilar', 'Manuelitos Pilar', 'variante'),
          ('planta1', 'Planta 1', ''), ('planta2', 'Planta 2', ''), ('planta2_escarchada', 'Planta 2 Escarchada', 'variante'),
          ('producto666', 'Producto 666', ''), ('tizon', 'Tizón', ''), ('vortice', 'Vórtice', ''),
          ('zenits', 'Zenits', ''), ('zenits_arenas', 'Zenits Arenas', 'variante')]
assert len(SPECIAL) + len(COMMON) == 25


def frame(cid, row, col):
    m = SPR[cid]
    im = Image.open(os.path.join(ROOT, 'assets', 'sprites', cid + '.png'))
    return im.crop((col * m['fw'], row * m['fh'], (col + 1) * m['fw'], (row + 1) * m['fh']))


def grass(w, h, c1=(96, 144, 76), c2=(70, 114, 62)):
    g = Image.new('RGB', (w, h))
    d = ImageDraw.Draw(g)
    for y in range(h):
        t = y / h
        d.line([(0, y), (w, y)], fill=tuple(int(c1[i] + (c2[i] - c1[i]) * t) for i in range(3)))
    return g


def cell(canvas, d, x, y, w, h, cid, name, tag, box, accent):
    canvas.paste(grass(w, h), (x, y))
    d.rectangle([x, y, x + w - 1, y + h - 1], outline=accent, width=3 if accent != (50, 55, 70) else 1)
    m = SPR[cid]
    sc = max(1, min(8, box // max(m['fw'], m['fh'])))
    fr = frame(cid, 0, 0).resize((m['fw'] * sc, m['fh'] * sc), Image.NEAREST)
    gy = y + h - 58
    d.ellipse([x + w // 2 - fr.width // 3, gy - 6, x + w // 2 + fr.width // 3, gy + 6], fill=(40, 70, 40))
    canvas.paste(fr, (x + (w - fr.width) // 2, gy - fr.height + 4), fr)
    d.text((x + w // 2, y + h - 40), name, font=f(16, True), fill='white', anchor='mm')
    if tag: d.text((x + w // 2, y + h - 20), tag, font=f(12), fill=(220, 220, 200), anchor='mm')


def presentation():
    W, PAD = 1640, 24
    cw, ch = 300, 330
    ccw, cch = 300, 250
    H = 90 + 40 + ch + 60 + 40 + 4 * cch + 40
    img = Image.new('RGB', (W, H), (20, 22, 28))
    d = ImageDraw.Draw(img)
    d.text((PAD, 28), 'NEXUS · 25 criaturas', font=f(34, True), fill=(243, 198, 77))
    d.text((W - PAD, 38), 'preview a tamaño de arte ampliado (los sprites en juego se dibujan ×2)', font=f(13), fill=(150, 150, 165), anchor='ra')
    y = 90
    d.text((PAD, y), 'JEFES Y PROTECTOR DE LA ALDEA', font=f(20, True), fill=(224, 82, 58)); y += 36
    for i, (cid, name, tag) in enumerate(SPECIAL):
        acc = (88, 195, 90) if cid == 'aurelio' else (224, 82, 58)
        cell(img, d, PAD + i * (cw + 12) - (0 if i < 5 else 0), y, cw - 4, ch, cid, name, tag, 220, acc)
    y += ch + 24
    d.text((PAD, y), 'CRIATURAS COMUNES  ·  12 especies + 8 variantes', font=f(20, True), fill=(232, 230, 223)); y += 36
    for i, (cid, name, tag) in enumerate(COMMON):
        r, c = divmod(i, 5)
        cell(img, d, PAD + c * (ccw + 12), y + r * (cch + 8), ccw - 4, cch, cid, name, 'VARIANTE' if tag else 'especie', 150, (50, 55, 70) if not tag else (120, 100, 190))
    img.save(os.path.join(ROOT, 'preview', 'presentacion_25_criaturas.png'))


def animations():
    rows = SPECIAL + [(c, n, '') for c, n, _ in COMMON]
    sc = 3
    lab, gap = 190, 6
    cellw = max(SPR[c]['fw'] for c, _, _ in rows) * sc
    cols = 8
    cols_px = lab + cols * (cellw + gap) + 20
    rowh = [max(SPR[c]['fh'] * sc, 40) + 14 for c, _, _ in rows]
    H = 70 + sum(rowh) + 10
    img = Image.new('RGB', (cols_px, H), (20, 22, 28))
    d = ImageDraw.Draw(img)
    d.text((16, 20), 'Animaciones: 4 frames de caminata (abajo) + 4 frames de ataque/habilidad', font=f(18, True), fill=(243, 198, 77))
    y = 60
    for (cid, name, _), rh in zip(rows, rowh):
        m = SPR[cid]
        d.rectangle([8, y, cols_px - 8, y + rh - 4], fill=(70, 114, 62))
        d.text((16, y + rh // 2 - 2), name, font=f(15, True), fill='white', anchor='lm')
        for k in range(8):
            fr = frame(cid, 0 if k < 4 else 4, k % 4).resize((m['fw'] * sc, m['fh'] * sc), Image.NEAREST)
            x = lab + k * (cellw + gap) + (cellw - fr.width) // 2
            img.paste(fr, (x, y + rh - 8 - fr.height), fr)
        if True: d.line([(lab + 4 * (cellw + gap) - 3, y + 4), (lab + 4 * (cellw + gap) - 3, y + rh - 8)], fill=(255, 255, 255), width=1)
        y += rh
    img.save(os.path.join(ROOT, 'preview', 'presentacion_animaciones.png'))


presentation(); animations(); print('OK')
