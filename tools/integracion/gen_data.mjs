import fs from 'fs';
const B = '/tmp/nexus_backup';
const C = B + '/criaturas/inner/Nexus_Creatures', I = B + '/inventario/Nexus_Inventory/src';
const extracted = JSON.parse(fs.readFileSync('/tmp/scripts/creatures_extracted.json'));
const { SPRITES } = await import(C + '/creatures/spriteData.js');
const { defaultCatalog } = await import(I + '/data/creatureCatalog.js');
const { DROP_TABLES } = await import(I + '/systems/LootSystem.js');
// Descripción de comportamiento: columna "Comportamiento" de las tablas del README de Nexus_Creatures
const readme = fs.readFileSync(C + '/README.md', 'utf8');
const behavior = {};
for (const line of readme.split('\n')) {
  const m = line.match(/^\| (.+?) \| .*?`creatures\/\w+\.js` · `\w+` \|.*\| ([^|]+) \|$/);
  if (m) behavior[m[1].replace(/\*/g,'').trim()] = m[2].trim();
}
const creatures = extracted.map(c => {
  const cat = defaultCatalog.get(c.id); const sp = SPRITES[c.sprite];
  if (!cat || !sp) throw new Error('missing ' + c.id);
  const desc = behavior[c.name]; if (!desc) throw new Error('no desc ' + c.name);
  return { code: c.id, name: c.name, role: c.role, kind: c.kind, model: c.model, zones: c.zones,
    types: cat.types, captureRate: cat.captureRate, capturable: cat.capturable,
    realtime: { maxHp: c.maxHp, speed: c.speed, damage: c.damage, size: c.size, flying: c.flying, hostile: c.hostile },
    sprite: { file: sp.file, fw: sp.fw, fh: sp.fh, cols: sp.cols, rows: sp.rows, scale: sp.scale },
    loot: DROP_TABLES[c.id] || [], description: desc };
});
const hdr = (src) => `// GENERADO a partir de ${src}.\n// Datos originales sin modificar (nombres, roles, variantes, tipos, tasas de captura,\n// estadísticas de tiempo real, sprites y tablas de botín). No editar a mano salvo para\n// corregir datos de origen.\n`;
fs.writeFileSync(process.argv[2] + '/creatures.data.js', hdr('Nexus_Creatures (creatures/index.js, spriteData.js, README) y Nexus_Inventory (data/creatureCatalog.js, systems/LootSystem.js)') + 'module.exports = ' + JSON.stringify(creatures, null, 2) + ';\n');
const mods = ['healing','capsules','special','materials','collectibles','quest'];
const { ICON_PATHS } = await import(I + '/items/iconData.js');
const { DEFAULT_CATEGORIES, RARITIES } = await import(I + '/items/categories.js');
const items = [];
for (const m of mods) { const mod = await import(I + '/items/' + m + '.js'); for (const k of Object.keys(mod)) for (const it of mod[k]) items.push({ ...it, icon: ICON_PATHS[it.id] }); }
for (const it of items) if (!it.icon) throw new Error('no icon ' + it.id);
fs.writeFileSync(process.argv[2] + '/items.data.js', hdr('Nexus_Inventory (src/items/*.js, iconData.js, categories.js)') + 'module.exports = ' + JSON.stringify({ categories: DEFAULT_CATEGORIES, rarities: RARITIES, items }, null, 2) + ';\n');
console.log(creatures.length, 'creatures', items.length, 'items');
