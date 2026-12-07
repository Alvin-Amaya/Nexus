#!/usr/bin/env python3
"""Genera preview/catalogo_objetos.png (todos los objetos) a partir de los iconos y las definiciones.
(La imagen preview/presentacion_inventario.png se compone con capturas de la propia vista previa.)
Uso:  python3 tools/make_presentation.py     (requiere Pillow y Node)"""
import json, os, subprocess
from PIL import Image, ImageDraw, ImageFont

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
F = lambda s, b=False: ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans%s.ttf' % ('-Bold' if b else ''), s)
RAR = {'common': (184, 188, 200), 'uncommon': (88, 195, 90), 'rare': (79, 158, 224), 'epic': (176, 106, 224), 'legendary': (243, 166, 61)}
CATS = [('healing', 'Curaciones', (232, 64, 79)), ('capsule', 'Cápsulas de captura', (58, 127, 208)), ('special', 'Objetos especiales', (245, 212, 66)),
        ('material', 'Materiales', (232, 147, 47)), ('collectible', 'Coleccionables', (176, 106, 224)), ('quest', 'Objetos de misión', (88, 195, 90))]


def load_items():
    js = """globalThis.Image=class{set src(v){}};const m=await import(process.argv[1]);
    console.log(JSON.stringify(m.createDefaultRegistry().all().map(d=>({id:d.id,name:d.name,cat:d.category,rar:d.rarity,icon:d.icon}))));"""
    out = subprocess.check_output(['node', '--experimental-default-type=module', '-e', js, 'file://' + os.path.join(ROOT, 'src', 'index.js')], text=True)
    return json.loads(out)


def main():
    items = load_items()
    W, COLS, CW, CH, PAD = 1500, 6, 232, 74, 24
    rows_total = sum((len([i for i in items if i['cat'] == c]) + COLS - 1) // COLS for c, _, _ in CATS)
    H = 90 + rows_total * (CH + 8) + len(CATS) * 44 + 20
    img = Image.new('RGB', (W, H), (20, 22, 28)); d = ImageDraw.Draw(img)
    d.text((PAD, 24), 'NEXUS · Catálogo de objetos', font=F(30, True), fill=(243, 198, 77))
    d.text((W - PAD, 34), f'{len(items)} objetos · iconos 16×16 px (se ven ×4)', font=F(14), fill=(150, 150, 165), anchor='ra')
    y = 86
    for cid, label, col in CATS:
        its = [i for i in items if i['cat'] == cid]
        d.text((PAD, y), f'{label}  ({len(its)})', font=F(19, True), fill=col); y += 36
        d.line([(PAD, y - 4), (W - PAD, y - 4)], fill=col, width=2)
        for k, it in enumerate(its):
            r, c = divmod(k, COLS); x = PAD + c * (CW + 6); yy = y + r * (CH + 8)
            d.rectangle([x, yy, x + CW - 1, yy + CH - 1], fill=(29, 32, 41), outline=(50, 55, 70))
            ic = Image.open(os.path.join(ROOT, 'assets', it['icon'])).resize((64, 64), Image.NEAREST)
            d.rectangle([x + 4, yy + 4, x + 69, yy + 69], fill=(25, 28, 39), outline=RAR[it['rar']], width=2)
            img.paste(ic, (x + 5, yy + 5), ic)
            d.text((x + 78, yy + 12), it['name'], font=F(13, True), fill=(240, 237, 226))
            d.text((x + 78, yy + 34), it['rar'].upper(), font=F(10, True), fill=RAR[it['rar']])
            d.text((x + 78, yy + 50), it['id'], font=F(10), fill=(120, 124, 145))
        y += ((len(its) + COLS - 1) // COLS) * (CH + 8) + 10
    img.crop((0, 0, W, y + 10)).save(os.path.join(ROOT, 'preview', 'catalogo_objetos.png'))
    print('OK', len(items), 'objetos')


if __name__ == '__main__':
    main()
