#!/usr/bin/env python3
"""Empaqueta creatures/*.js en preview/creatures.bundle.js (script clásico).

Los módulos ES (`import`/`export`) no se pueden cargar abriendo un HTML con file://,
así que la vista previa usa este bundle: es el MISMO código de creatures/, solo
concatenado sin import/export. Ejecutar de nuevo si se edita alguna criatura:
    python3 tools/build_preview_bundle.py
"""
import os, re

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ORDER = ['engineLink', 'Effects', 'spriteData', 'CreatureBase', 'BossBase',
         'Luminan', 'Bolso', 'Ambar', 'Aurelio', 'Fenrir', 'Bartolomeo', 'Gactus', 'Gatongo',
         'Ignis', 'Kira', 'Manuelitos', 'Planta1', 'Planta2', 'Producto666', 'Tizon', 'Vortice',
         'Zenits', 'index']
EXPORTS = ['Entity', 'CreatureBase', 'BossBase', 'CREATURE_REGISTRY', 'CREATURE_BY_ID', 'ZONE_CREATURES',
           'spawnCreature', 'spawnAtTile', 'Projectile', 'AreaEffect', 'Spark', 'COMBAT_EVENTS', 'SPRITES']

IMPORT = re.compile(r"^import[\s\S]*?from\s*['\"][^'\"]+['\"];?[ \t]*\n", re.M)
EXPORT_LIST = re.compile(r"^export\s*\{[^}]*\};?[ \t]*\n", re.M)


def main():
    parts = []
    for name in ORDER:
        src = open(os.path.join(ROOT, 'creatures', name + '.js'), encoding='utf-8').read()
        src = IMPORT.sub('', src)
        src = EXPORT_LIST.sub('', src)
        src = re.sub(r'^export\s+(class|const|function|let)\s', r'\1 ', src, flags=re.M)
        src = src.replace('import.meta.url', '__NX_BASE__')
        parts.append(f'// ===== {name}.js =====\n{src}')
    out = ("// GENERADO por tools/build_preview_bundle.py a partir de creatures/*.js — no editar a mano.\n"
           "(function () {\n'use strict';\nconst __NX_BASE__ = document.currentScript.src;\n\n"
           + '\n'.join(parts)
           + "\nwindow.NexusCreatures = { " + ', '.join(EXPORTS) + " };\n})();\n")
    path = os.path.join(ROOT, 'preview', 'creatures.bundle.js')
    open(path, 'w', encoding='utf-8').write(out)
    print('OK', path, len(out), 'bytes')


if __name__ == '__main__':
    main()
