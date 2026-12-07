#!/usr/bin/env python3
"""Empaqueta src/**/*.js en preview/inventory.bundle.js (script clásico, expone window.NexusInventory).

Los módulos ES no se pueden cargar abriendo un HTML con file://, así que la vista previa usa este
bundle: es EXACTAMENTE el código de src/, solo concatenado sin import/export.
Ejecutar de nuevo si se edita algo en src/:   python3 tools/build_preview_bundle.py
"""
import os, re

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ORDER = ['config', 'systems/Emitter', 'systems/Rng', 'systems/HealthEntity', 'systems/PlayerVitals', 'systems/CreatureRoster',
         'systems/EffectManager', 'systems/ItemEffects', 'data/creatureCatalog', 'systems/CaptureSystem', 'items/categories',
         'items/ItemRegistry', 'items/describe', 'items/iconData', 'items/healing', 'items/capsules', 'items/special',
         'items/materials', 'items/collectibles', 'items/quest', 'items/index', 'starterKit', 'inventory/Inventory',
         'inventory/InventoryController', 'inventory/InventorySave', 'systems/LootSystem', 'inventory/ui/theme',
         'inventory/ui/drawUtils', 'inventory/ui/IconCache', 'inventory/ui/InventoryUI', 'integration/NexusAdapters',
         'integration/installInventory']
EXPORTS = ['setAssetBase', 'ItemRegistry', 'createDefaultRegistry', 'DEFAULT_ITEMS', 'RARITIES', 'describeEffect', 'Inventory', 'InventoryController',
           'serialize', 'restore', 'LocalSaveStore', 'InventoryUI', 'IconCache', 'ItemEffects', 'CaptureSystem', 'CreatureRoster', 'PlayerVitals',
           'EffectManager', 'LootSystem', 'DROP_TABLES', 'Rng', 'defaultCatalog', 'STARTER_KIT', 'SORT_LABELS', 'statusLabel', 'TYPE_LABELS']

IMPORT = re.compile(r"^import\s*(?:\{([^}]*)\}|\*\s+as\s+\w+)?\s*(?:from\s*)?['\"][^'\"]+['\"];?[ \t]*\n", re.M)
REEXPORT = re.compile(r"^export\s*\{[^}]*\}\s*from\s*['\"][^'\"]+['\"];?[ \t]*\n", re.M)
EXPORT_LIST = re.compile(r"^export\s*\{[^}]*\};?[ \t]*\n", re.M)


def main():
    parts, aliases = [], {}
    for name in ORDER:     # 1.ª pasada: recoger los alias (import { A as B })
        for m in IMPORT.finditer(open(os.path.join(ROOT, 'src', name + '.js'), encoding='utf-8').read()):
            for spec in (m.group(1) or '').split(','):
                if ' as ' in spec:
                    orig, alias = [s.strip() for s in spec.split(' as ')]
                    aliases[alias] = orig
    for name in ORDER:
        src = open(os.path.join(ROOT, 'src', name + '.js'), encoding='utf-8').read()
        src = IMPORT.sub('', src)
        src = REEXPORT.sub('', src); src = EXPORT_LIST.sub('', src)
        src = re.sub(r'^export\s+(class|const|function|let)\s', r'\1 ', src, flags=re.M)
        src = src.replace('import.meta.url', '__NX_BASE__')
        chunk = f'// ===== {name}.js =====\n{src}'
        if name == 'inventory/ui/theme':   # los alias (THEME as T) se declaran una sola vez
            chunk += ''.join(f'const {a} = {o};\n' for a, o in aliases.items())
        parts.append(chunk)
    out = ("// GENERADO por tools/build_preview_bundle.py a partir de src/ — no editar a mano.\n"
           "(function () {\n'use strict';\nconst __NX_BASE__ = document.currentScript.src;\n\n"
           + '\n'.join(parts) + "\nwindow.NexusInventory = { " + ', '.join(EXPORTS) + " };\n})();\n")
    path = os.path.join(ROOT, 'preview', 'inventory.bundle.js')
    open(path, 'w', encoding='utf-8').write(out)
    print('OK', path, len(out), 'bytes · alias:', aliases)


if __name__ == '__main__':
    main()
