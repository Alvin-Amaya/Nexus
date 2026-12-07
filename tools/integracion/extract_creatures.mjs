const dir = process.argv[2];
const { CREATURE_REGISTRY } = await import(dir + '/creatures/index.js');
const { SPRITES } = await import(dir + '/creatures/spriteData.js');
const out = CREATURE_REGISTRY.map(e => { const c = { ...e.cls.CONFIG, ...e.config }; return { id: e.id, name: e.name, role: e.role, kind: e.kind, model: e.model, zones: e.zones, maxHp: c.maxHp, speed: c.speed, damage: c.damage, size: c.size ?? 32, sprite: c.sprite ?? e.id, flying: !!c.flying, hostile: c.hostile !== false }; });
console.log(JSON.stringify(out));
