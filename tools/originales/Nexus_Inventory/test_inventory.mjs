// Pruebas del inventario sin navegador.
// Uso:  node --experimental-default-type=module tools/test_inventory.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
globalThis.Image = class { set src(v) { this._s = v; } };
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const M = await import('../src/index.js');
const { createDefaultRegistry, Inventory, InventoryController, PlayerVitals, CreatureRoster, EffectManager, CaptureSystem, LootSystem, DROP_TABLES,
    defaultCatalog, Rng, InventoryUI, ItemRegistry, serialize, restore, Emitter, nearestCreature, removeCapturedCreature, ItemEffects } = M;

let pass = 0, fail = 0;
const t = (name, cond, extra = '') => { if (cond) pass++; else { fail++; console.error('  ✗', name, extra); } };
const section = s => console.log('\n' + s);

function world({ rng = new Rng(7), game = {} } = {}) {
    const registry = createDefaultRegistry(), inventory = new Inventory(registry);
    const vitals = new PlayerVitals({ hp: 100, maxHp: 100 }), roster = new CreatureRoster(), effects = new EffectManager();
    const ctl = new InventoryController({ inventory, vitals, roster, effects, captureSystem: new CaptureSystem(), game, rng });
    return { registry, inventory, vitals, roster, effects, ctl };
}
const wild = (id, hpRatio = 1, state = 'idle') => { const e = defaultCatalog.get(id); return { id, name: e.name, hp: Math.round(e.maxHp * hpRatio), maxHp: e.maxHp, state, dead: false }; };
const pngSize = f => { const b = fs.readFileSync(f); return [b.readUInt32BE(16), b.readUInt32BE(20)]; };

// ---------------------------------------------------------------- 1. registro y recursos
section('1. Registro y recursos');
{
    const r = createDefaultRegistry();
    t('46 objetos', r.all().length === 46, r.all().length);
    t('ids únicos', new Set(r.all().map(d => d.id)).size === 46);
    const per = Object.fromEntries(r.categories().map(c => [c.id, r.byCategory(c.id).length]));
    t('categorías', per.healing === 9 && per.capsule === 11 && per.special === 4 && per.material === 9 && per.collectible === 6 && per.quest === 7, JSON.stringify(per));
    for (const d of r.all()) {
        const f = path.join(ROOT, 'assets', d.icon);
        t(`icono ${d.id}`, fs.existsSync(f) && pngSize(f).join('x') === '16x16', d.icon);
        t(`textos ${d.id}`, d.name.length > 1 && d.description.length > 10);
    }
    t('registrar duplicado falla', (() => { try { r.register({ ...r.get('potion') }); return false; } catch (e) { return true; } })());
    t('definición inválida falla', (() => { try { new ItemRegistry().register({ id: 'X!' }); return false; } catch (e) { return true; } })());
    t('efecto desconocido falla', (() => { try { createDefaultRegistry().register({ id: 'zz', name: 'z', description: 'zzzzzzzzzzz', category: 'special', icon: 'x.png', effect: { type: 'nope' } }); return false; } catch (e) { return /efecto desconocido/.test(e.message); } })());
    t('añadir objeto nuevo', (() => { const rr = createDefaultRegistry(); rr.register({ id: 'mega_potion', name: 'Mega', description: 'Cura mucho más.', category: 'healing', icon: 'healing/potion.png', effect: { type: 'heal', flat: 999 } }); return rr.has('mega_potion'); })());
    t('añadir categoría nueva', (() => { const rr = createDefaultRegistry(); rr.registerCategory({ id: 'tools', label: 'Herramientas' }); rr.register({ id: 'pick', name: 'Pico', description: 'Para picar piedra.', category: 'tools', icon: 'x.png' }); return rr.category('tools') && rr.has('pick'); })());
    let n = 0; for (const e of defaultCatalog.all()) if (fs.existsSync(path.join(ROOT, 'assets', 'creatures', e.id + '.png'))) n++;
    t('25 criaturas en catálogo con sprite', defaultCatalog.all().length === 25 && n === 25, `${defaultCatalog.all().length}/${n}`);
}

// ---------------------------------------------------------------- 2. inventario
section('2. Inventario: cantidades y límites');
{
    const { inventory: inv, registry } = world();
    t('add básico', inv.add('potion', 5).added === 5 && inv.count('potion') === 5);
    t('stackMax recorta', (() => { const r = inv.add('potion', 200); return r.added === 94 && r.overflow === 106 && inv.count('potion') === 99; })());
    t('lleno', inv.add('potion').reason === 'full');
    t('objeto inexistente (add)', inv.add('nope').reason === 'unknown_item');
    t('cantidad inválida', inv.add('potion', 0).reason === 'invalid_quantity' && inv.add('potion', 1.5).reason === 'invalid_quantity' && inv.add('potion', -1).reason === 'invalid_quantity');
    t('remove', inv.remove('potion', 9).removed === 9 && inv.count('potion') === 90);
    t('no se puede quedar negativo', inv.remove('potion', 91).reason === 'not_enough' && inv.count('potion') === 90);
    t('objeto inexistente (remove)', inv.remove('nope').reason === 'unknown_item');
    t('remove hasta 0 libera ranura', (() => { inv.add('elixir', 2); inv.remove('elixir', 2); return inv.count('elixir') === 0 && !inv.counts.has('elixir'); })());
    t('stackMax 1 (objeto único)', (() => { inv.add('sanctuary_seal'); return inv.add('sanctuary_seal').reason === 'full'; })());
    let evs = 0; inv.on('changed', () => evs++); inv.add('balm'); inv.remove('balm');
    t('eventos changed', evs === 2);
    t('capacidad por categoría', (() => { const w = world(); w.inventory.capacityPerCategory = 2; w.inventory.add('potion'); w.inventory.add('elixir'); return w.inventory.add('balm').reason === 'full' && w.inventory.add('potion').ok; })());
    const w2 = world(); for (const id of ['potion', 'elixir', 'balm']) w2.inventory.add(id, id === 'potion' ? 7 : 2);
    t('orden nombre', w2.inventory.list('healing', 'name').map(r => r.def.name).join() === [...w2.inventory.list('healing', 'name')].map(r => r.def.name).sort((a, b) => a.localeCompare(b, 'es')).join());
    t('orden cantidad', w2.inventory.list('healing', 'count')[0].def.id === 'potion');
    t('orden rareza', w2.inventory.list('healing', 'rarity')[0].def.id === 'elixir');
    // guardado
    const w3 = world(); w3.inventory.add('potion', 4); w3.inventory.add('capsule_basic', 6); w3.vitals.setHp(33);
    w3.roster.add({ id: 'ignis', name: 'Ignis', hp: 5, maxHp: 10 });
    const data = JSON.parse(JSON.stringify(serialize(w3)));
    data.items.fantasma = 3; data.items.potion = 5000; data.roster.party.push({ uid: 'x', speciesId: 'dragon', name: 'Dragón', hp: 1, maxHp: 1 });
    const w4 = world(); const rep = restore(data, { ...w4, catalog: defaultCatalog });
    t('carga ignora objetos y especies inexistentes', rep.ok && rep.ignoredItems[0] === 'fantasma' && rep.ignoredCreatures[0] === 'dragon', JSON.stringify(rep));
    t('carga recorta a stackMax', w4.inventory.count('potion') === 99 && w4.inventory.count('capsule_basic') === 6);
    t('carga salud y equipo', w4.vitals.hp === 33 && w4.roster.party.length === 1 && w4.roster.party[0].hp === 5);
    t('versión no soportada', restore({ version: 99 }, w4).ok === false && restore(null, w4).ok === false);
}

// ---------------------------------------------------------------- 3. curaciones y efectos
section('3. Uso de objetos');
{
    const w = world(); const { ctl, inventory: inv, vitals, roster, effects } = w;
    for (const id of ['potion_small', 'potion', 'potion_large', 'elixir', 'balm', 'mushroom_stew', 'moss_nectar', 'solar_feather', 'luminan_tear', 'vigor_tonic', 'bark_shield', 'return_stone', 'sweet_bait', 'amber_resin', 'sanctuary_key']) inv.add(id, 2);
    vitals.setHp(50);
    let r = ctl.use('potion_small', { kind: 'player' });
    t('Poción Menor +20', r.ok && vitals.hp === 70 && inv.count('potion_small') === 1 && r.kind === 'heal');
    r = ctl.use('potion', { kind: 'player' }); t('Poción +50 (tope en max)', r.ok && vitals.hp === 100 && inv.count('potion') === 1);
    r = ctl.use('potion', { kind: 'player' }); t('no se gasta con la vida llena', !r.ok && r.reason === 'already_full' && inv.count('potion') === 1);
    vitals.setHp(1); r = ctl.use('potion_large', { kind: 'player' }); t('Poción Mayor +120', r.ok && vitals.hp === 100);
    vitals.addStatus('poison'); vitals.addStatus('burn'); vitals.setHp(10);
    r = ctl.use('elixir', { kind: 'player' }); t('Elixir cura todo', r.ok && vitals.hp === 100 && vitals.activeStatuses().length === 0);
    r = ctl.use('balm', { kind: 'player' }); t('Bálsamo sin estados no se gasta', !r.ok && r.reason === 'nothing_to_cure' && inv.count('balm') === 2);
    vitals.addStatus('poison'); vitals.addStatus('freeze'); r = ctl.use('balm', { kind: 'player' }); t('Bálsamo cura estados', r.ok && !vitals.hasStatus('poison') && !vitals.hasStatus('freeze') && inv.count('balm') === 1);
    let slowCured = false; vitals.statusProviders.slow = { has: () => !slowCured, cure: () => { slowCured = true; } };
    t('estado externo (slow) detectado', vitals.hasStatus('slow')); r = ctl.use('balm', { kind: 'player' }); t('Bálsamo cura slow externo', r.ok && slowCured);
    vitals.addStatus('poison'); vitals.setHp(40); r = ctl.use('mushroom_stew', { kind: 'player' }); t('Caldo cura PS y veneno', r.ok && vitals.hp === 80 && !vitals.hasStatus('poison'));
    vitals.setHp(10); r = ctl.use('moss_nectar', { kind: 'player' }); t('Néctar activa regeneración', r.ok && effects.hasRegen(vitals));
    for (let i = 0; i < 700; i++) ctl.update(1 / 60); t('Regeneración: +4 PS/s × 10 s', vitals.hp === 50 && !effects.hasRegen(vitals), vitals.hp);
    // revivir
    const a = roster.add({ id: 'kira', name: 'Kira', hp: 8, maxHp: 16 }).member; const b = roster.add({ id: 'tizon', name: 'Tizón', hp: 90, maxHp: 90 }).member;
    a.damage(999); t('miembro debilitado', a.fainted);
    inv.add('potion', 1); const potBefore = inv.count('potion');
    r = ctl.use('potion', { kind: 'party', uid: a.uid }); t('poción no cura a un debilitado', !r.ok && r.reason === 'fainted' && inv.count('potion') === potBefore);
    r = ctl.use('solar_feather', { kind: 'party', uid: b.uid }); t('Pluma no se gasta en un sano', !r.ok && r.reason === 'not_fainted' && inv.count('solar_feather') === 2);
    r = ctl.use('solar_feather', { kind: 'party', uid: a.uid }); t('Pluma Solar revive al 50 %', r.ok && a.hp === 8 && !a.fainted && inv.count('solar_feather') === 1);
    a.damage(999); r = ctl.use('luminan_tear', { kind: 'party', uid: a.uid }); t('Lágrima de Luminan revive al 100 %', r.ok && a.hp === 16);
    b.damage(40); inv.add('potion_small'); r = ctl.use('potion_small', { kind: 'party', uid: b.uid }); t('curar a un miembro del equipo', r.ok && b.hp === 70);
    // potenciadores
    r = ctl.use('vigor_tonic'); t('Tónico de Vigor', r.ok && effects.getMultiplier('speed') === 1.3);
    for (let i = 0; i < 31 * 60; i++) effects.update(1 / 60); t('el potenciador caduca', effects.getMultiplier('speed') === 1);
    ctl.use('bark_shield'); vitals.setHp(100); vitals.damage(100); t('Escudo de Corteza: -35 % daño', vitals.hp === 35, vitals.hp);
    r = ctl.use('sweet_bait'); t('Cebo Dulce', r.ok && effects.getMultiplier('captureBonus') === 1.5);
    // eventos
    let ev = null; ctl.on('item-event', e => { ev = e; });
    r = ctl.use('return_stone'); t('Piedra de Retorno emite evento', r.ok && ev && ev.name === 'return-home' && inv.count('return_stone') === 1);
    let gameGot = null; ctl.game.emitGameEvent = (name, payload) => { gameGot = { name, payload }; };
    ctl.game.canHandleEvent = () => true; inv.add('return_stone', 1); ctl.use('return_stone');
    t('el juego recibe el evento con el nombre del objeto', gameGot && gameGot.name === 'return-home' && gameGot.payload.itemId === 'return_stone', JSON.stringify(gameGot));
    ctl.game.canHandleEvent = () => false; r = ctl.use('return_stone'); t('evento no atendido: no se gasta', !r.ok && r.reason === 'unavailable' && inv.count('return_stone') >= 1);
    // errores
    t('objeto inexistente', ctl.use('nope').reason === 'unknown_item');
    t('no queda', ctl.use('elixir_fantasma').reason === 'unknown_item' && ctl.use('capsule_nexus').reason === 'none_left');
    t('no usable (material)', ctl.use('amber_resin').reason === 'not_usable' && inv.count('amber_resin') === 2);
    t('no usable (misión)', ctl.use('sanctuary_key').reason === 'not_usable');
    t('curación sin destino', ctl.use('potion_small').reason === 'no_target' || ctl.use('potion_small').reason === 'none_left');
    t('no se tira objeto de misión', ctl.discard('sanctuary_key').reason === 'not_droppable' && inv.count('sanctuary_key') === 1);
    t('tirar material', ctl.discard('amber_resin', 1).ok && inv.count('amber_resin') === 1);
    t('tirar más de las que hay', !ctl.discard('amber_resin', 5).ok && inv.count('amber_resin') === 1);
    t('tirar inexistente', ctl.discard('nope').reason === 'unknown_item');
    t('efecto personalizado', (() => { ItemEffects.register('shout', { targets: 'none', apply: () => ({ ok: true, message: '¡Aaah!' }) }); const rr = createDefaultRegistry(); rr.register({ id: 'horn', name: 'Cuerno', description: 'Hace mucho ruido.', category: 'special', icon: 'special/sweet_bait.png', effect: { type: 'shout' } }); return ItemEffects.has('shout') && rr.has('horn'); })());
}

// ---------------------------------------------------------------- 4. captura con las 25 criaturas
section('4. Captura');
{
    const registry = createDefaultRegistry(), cs = new CaptureSystem(), caps = registry.byCategory('capsule');
    t('11 cápsulas', caps.length === 11);
    let n = 0;
    for (const e of defaultCatalog.all()) {
        for (const cap of caps) {
            const ev = cs.evaluate(wild(e.id, e.role === 'boss' ? 0.2 : 1), cap);
            if (e.id === 'aurelio') { t(`Aurelio no capturable (${cap.id})`, !ev.ok && ev.reason === 'not_capturable'); continue; }
            t(`${e.id} evaluable con ${cap.id}`, ev.ok && ev.chance >= (cap.capture.guaranteed ? 1 : 0.02) && ev.chance <= (cap.capture.guaranteed ? 1 : 0.97), JSON.stringify(ev)); n++;
            if (e.role === 'boss') { const hi = cs.evaluate(wild(e.id, 1), cap); t(`${e.id} jefe sano rechaza ${cap.id}`, !hi.ok && hi.reason === 'boss_too_healthy'); }
        }
        const basic = registry.get('capsule_basic'), full = cs.evaluate(wild(e.id, e.role === 'boss' ? 0.25 : 1), basic), low = cs.evaluate(wild(e.id, 0.05), basic);
        if (e.capturable) t(`${e.id}: menos vida => más probabilidad`, low.chance >= full.chance, `${full.chance} ${low.chance}`);
    }
    t('combinaciones criatura×cápsula probadas', n === 24 * 11, n);
    // afinidades
    for (const cap of caps.filter(c => c.capture.affinity)) for (const e of defaultCatalog.all().filter(x => x.capturable && x.role !== 'boss')) {
        const match = e.types.some(ty => cap.capture.affinity.types.includes(ty));
        const a = cs.evaluate(wild(e.id), cap).multiplier;
        t(`${cap.id} × ${e.id}: afinidad ${match ? 'sí' : 'no'}`, match ? a === cap.capture.multiplier * cap.capture.affinity.multiplier : a === cap.capture.multiplier);
    }
    const stealth = registry.get('capsule_stealth');
    t('Sigilo: ×3 si no te ha detectado', cs.evaluate(wild('zenits', 1, 'idle'), stealth).multiplier === 3 && cs.evaluate(wild('zenits', 1, 'chase'), stealth).multiplier === 1);
    t('Sigilo: isUnaware personalizado', cs.evaluate(wild('zenits', 1, 'chase'), stealth, { isUnaware: () => true }).multiplier === 3);
    const bait = new EffectManager(); bait.addBuff('captureBonus', 1.5, 10);
    t('Cebo multiplica', cs.evaluate(wild('kira'), registry.get('capsule_basic'), { effects: bait }).multiplier === 1.5);
    t('especie desconocida', cs.evaluate({ id: 'dragon', hp: 1, maxHp: 1 }, registry.get('capsule_basic')).reason === 'unknown_species');
    t('objetivo muerto o capturado', cs.evaluate({ ...wild('kira'), dead: true }, registry.get('capsule_basic')).reason === 'invalid_target' && cs.evaluate({ ...wild('kira'), captured: true }, registry.get('capsule_basic')).reason === 'invalid_target');
    t('no es cápsula', cs.evaluate(wild('kira'), registry.get('potion')).reason === 'not_a_capsule');
    // estadística: tasa observada ≈ probabilidad predicha
    for (const [id, ratio, capId] of [['ignis', 1, 'capsule_basic'], ['zenits', 0.5, 'capsule_super'], ['tizon', 0.1, 'capsule_ultra']]) {
        const rng = new Rng(2024), cap = registry.get(capId), c = wild(id, ratio), p = cs.evaluate(c, cap).chance;
        let ok = 0; const N = 8000; for (let i = 0; i < N; i++) if (cs.attempt(c, cap, { rng }).success) ok++;
        t(`tasa observada ≈ predicha (${id}/${capId}: ${(ok / N).toFixed(3)} vs ${p.toFixed(3)})`, Math.abs(ok / N - p) < 0.025);
    }
    { const rng = new Rng(5), nexus = registry.get('capsule_nexus'); let ok = 0; for (const e of defaultCatalog.all().filter(x => x.capturable && x.role !== 'boss')) for (let i = 0; i < 50; i++) if (cs.attempt(wild(e.id), nexus, { rng }).success) ok++;
      t('Cápsula Nexus siempre captura (24 especies capturables comunes... )', ok === 50 * defaultCatalog.all().filter(x => x.capturable && x.role !== 'boss').length); }
    t('Nexus sobre jefe debilitado captura', cs.attempt(wild('luminan', 0.2), registry.get('capsule_nexus'), { rng: new Rng(1) }).success);
    t('Nexus sobre Aurelio rechazada', cs.attempt(wild('aurelio'), registry.get('capsule_nexus')).allowed === false);
    // flujo completo por el controlador
    let removed = null;
    const w = world({ rng: new Rng(11), game: { getCaptureTarget: () => w.target, onCaptured: c => { removed = c; removeCapturedCreature(c); } } });
    w.inventory.add('capsule_nexus', 2); w.inventory.add('capsule_healing', 2); w.inventory.add('capsule_basic', 3);
    w.target = { ...wild('gatongo', 0.3), size: 32, x: 0, y: 0, halt() {} };
    let r = w.ctl.use('capsule_nexus');
    t('captura por controlador', r.ok && r.capture.success && w.roster.party.length === 1 && w.roster.party[0].speciesId === 'gatongo' && w.inventory.count('capsule_nexus') === 1);
    t('onCaptured retira la criatura del mundo', removed === w.target && w.target.dead && w.target.captured && w.target.hostile === false);
    t('el equipo guarda la vida actual', w.roster.party[0].hp === Math.round(16 * 0.3), w.roster.party[0].hp);
    w.target = { ...wild('kira', 0.2), size: 32, x: 0, y: 0, halt() {} }; r = w.ctl.use('capsule_nexus');
    t('Cápsula Sanadora cura al capturar', (() => { w.target = { ...wild('vortice', 0.1), size: 32, x: 0, y: 0, halt() {} }; const q = w.ctl.use('capsule_healing', { creature: w.target }); const m = w.roster.party[w.roster.party.length - 1]; return !q.capture.success || m.hp === m.maxHp; })());
    const w5 = world({ game: { getCaptureTarget: () => null } }); w5.inventory.add('capsule_basic', 2);
    r = w5.ctl.use('capsule_basic'); t('sin criatura a tu alcance no se gasta', !r.ok && r.reason === 'no_wild_target' && w5.inventory.count('capsule_basic') === 2);
    r = w5.ctl.use('capsule_basic', { creature: wild('aurelio') }); t('Aurelio: cápsula no se gasta', !r.ok && r.reason === 'not_capturable' && w5.inventory.count('capsule_basic') === 2);
    r = w5.ctl.use('capsule_basic', { creature: wild('fenrir', 1) }); t('jefe sano: cápsula no se gasta', !r.ok && r.reason === 'boss_too_healthy' && w5.inventory.count('capsule_basic') === 2);
    for (let i = 0; i < 6; i++) w5.roster.add({ id: 'kira', name: 'Kira', hp: 1, maxHp: 1 }); w5.roster.boxMax = 0;
    r = w5.ctl.use('capsule_basic', { creature: wild('ignis') }); t('equipo y caja llenos: no se gasta', !r.ok && r.reason === 'roster_full' && w5.inventory.count('capsule_basic') === 2);
    t('estimación para la interfaz', (() => { const e = w5.ctl.estimateCapture('capsule_basic', wild('ignis')); return e.ok && e.chance > 0; })());
    // caja: el 7º va a la caja
    const w6 = world(); for (let i = 0; i < 7; i++) w6.roster.add({ id: 'kira', name: 'Kira', hp: 1, maxHp: 1 });
    t('el 7º pasa a la caja', w6.roster.party.length === 6 && w6.roster.box.length === 1 && w6.roster.move(w6.roster.box[0].uid, 'party') === false);
    // adaptador con criaturas "tipo Nexus"
    const stage = { entities: [null, { isCreature: true, dead: false, x: 100, y: 100, size: 32 }, { isCreature: true, dead: false, x: 400, y: 100, size: 32 }] };
    t('criatura más cercana', nearestCreature(stage, { x: 90, y: 90 }, 96) === stage.entities[1] && nearestCreature(stage, { x: 700, y: 700 }, 96) === null);
}

// ---------------------------------------------------------------- 5. botín
section('5. Botín');
{
    const registry = createDefaultRegistry();
    t('tabla para las 25 especies', defaultCatalog.all().every(e => e.id in DROP_TABLES) && Object.keys(DROP_TABLES).length === 25);
    t('todos los objetos soltados existen', Object.values(DROP_TABLES).flat().every(d => registry.has(d.id) && d.chance > 0 && d.chance <= 1 && d.min >= 1 && d.max >= d.min));
    t('Aurelio no suelta nada', new LootSystem().roll('aurelio').length === 0);
    const loot = new LootSystem({ rng: new Rng(3) });
    for (const b of ['luminan', 'bolso', 'ambar', 'fenrir']) t(`jefe ${b} siempre suelta su núcleo`, loot.roll(b).some(d => d.id === 'core_' + b));
    const w = world(); const events = new EventTarget(); let got = null;
    const detach = loot.attach(w.ctl, events, { onLoot: r => { got = r; } });
    events.dispatchEvent(new CustomEvent('creature-died', { detail: { creature: { id: 'luminan' } } }));
    t('botín entra al inventario', w.inventory.count('core_luminan') === 1 && got && got.given.length >= 2);
    detach(); events.dispatchEvent(new CustomEvent('creature-died', { detail: { creature: { id: 'luminan' } } }));
    t('desconectar el botín', w.inventory.count('core_luminan') === 1);
    t('botín: sobrante cuando no cabe', (() => { const x = world(); x.inventory.add('core_luminan'); const g = loot.grant(x.inventory, [{ id: 'core_luminan', qty: 1 }, { id: 'nope', qty: 1 }]); return g.given.length === 0 && g.lost.length === 2; })());
}

// ---------------------------------------------------------------- 6. interfaz (canvas simulado)
section('6. Interfaz');
{
    const store = {};
    const ctx = new Proxy({ canvas: { width: 640, height: 480 } }, {
        get(t0, p) { if (p in t0) return t0[p]; if (p === 'measureText') return s => ({ width: String(s).length * 6 }); if (p === 'createLinearGradient' || p === 'createRadialGradient') return () => ({ addColorStop() {} }); return () => {}; },
        set(t0, p, v) { t0[p] = v; return true; }
    });
    const key = (ui, k) => ui.handleKeyDown({ key: k, preventDefault() {} });
    const frames = (ui, n = 3) => { for (let i = 0; i < n; i++) { ui.update(1 / 60); ui.draw(ctx); } };
    const target = { ...wild('ignis', 0.4), size: 32, x: 0, y: 0, halt() {} };
    const w = world({ rng: new Rng(21), game: { getCaptureTarget: () => target, onCaptured: c => removeCapturedCreature(c) } });
    for (const [id, q] of Object.entries(M.STARTER_KIT)) w.inventory.add(id, q);
    w.roster.add({ id: 'kira', name: 'Kira', hp: 4, maxHp: 16 }); w.roster.add({ id: 'ambar', name: 'Ámbar', hp: 400, maxHp: 400 });
    const ui = new InventoryUI(w.ctl);
    frames(ui, 2); t('cerrado no consume teclas', key(ui, 'ArrowDown') === false);
    ui.toggle(); frames(ui, 12); t('abre', ui.isOpen && ui.anim === 1);
    for (const c of ui.categories) { frames(ui, 2); ui.setTab(ui.categories.indexOf(c)); frames(ui, 2); }
    t('dibuja las 6 categorías sin errores', true);
    ui.setTab(0); frames(ui);
    key(ui, 'ArrowDown'); key(ui, 'ArrowDown'); t('mover selección', ui.selected().def.id === 'potion_large');
    key(ui, 'Home'); t('Home', ui.selected().def.id === 'potion_small');
    key(ui, 'Enter'); t('con equipo pide destino', ui.mode === 'target');
    frames(ui); t('el primer destino válido queda marcado (Kira)', ui.target.entries[ui.target.index].entity.name === 'Kira');
    key(ui, 'Enter');
    t('curar a un miembro desde la interfaz', ui.mode === 'browse' && w.roster.party[0].hp === 16);
    const q1 = w.inventory.count('potion_small'); key(ui, 'Enter'); key(ui, 'Enter');
    t('destino inválido (vida llena) no gasta', ui.mode === 'target' && w.inventory.count('potion_small') === q1 && /máximo/.test(ui.message.text));
    key(ui, 'Escape'); t('Esc cancela destino', ui.mode === 'browse' && ui.isOpen);
    key(ui, 'Delete'); t('Supr tira 1', w.inventory.count('potion_small') === q1 - 1);
    key(ui, 's'); t('S cambia el orden', ui.sort === 'name'); key(ui, 's'); key(ui, 's'); key(ui, 's'); t('ciclo de orden', ui.sort === 'default');
    ui.setTab(1); frames(ui); ui.refreshWild(true); const c0 = w.inventory.count('capsule_basic'); t('estimación de captura visible', ui.wild === target);
    key(ui, 'Enter'); t('lanzar cápsula inicia animación', ui.mode === 'capture' && w.inventory.count('capsule_basic') === c0 - 1);
    for (let i = 0; i < 400; i++) { ui.update(1 / 60); ui.draw(ctx); } t('la animación termina sola', ui.mode === 'browse' && ui.capture === null);
    t('resultado reflejado en el equipo', target.captured ? w.roster.party.length === 3 : w.roster.party.length === 2);
    // si se escapó, probar con Nexus
    if (!target.captured) { ui.setTab(1); const nex = ui.rows().findIndex(r => r.def.id === 'capsule_nexus'); w.inventory.add('capsule_nexus'); ui.setTab(1); ui.cursor.capsule = ui.rows().findIndex(r => r.def.id === 'capsule_nexus'); key(ui, 'Enter'); key(ui, 'Enter'); t('Nexus captura desde la interfaz', target.captured); }
    ui.setTab(2); frames(ui); key(ui, 'Enter'); t('usar potenciador directo', w.effects.active().length >= 1); frames(ui);
    ui.setTab(5); frames(ui); key(ui, 'Enter'); t('misión: no usable', /no se puede usar/.test(ui.message.text));
    const n5 = w.inventory.count('sanctuary_key'); key(ui, 'Delete'); t('misión: no se puede tirar', w.inventory.count('sanctuary_key') === n5);
    // ratón
    ui.setTab(0); frames(ui);
    const clickRow = i => { ui.handlePointer('move', 60, 110 + i * 34); ui.handlePointer('down', 60, 110 + i * 34); };
    clickRow(2); t('clic selecciona fila', ui.cur() === 2);
    ui.handlePointer('down', 32 + 96 + 10, 60); t('clic en pestaña', ui.tab === 1);
    ui.handlePointer('down', 32 + 10, 60); t('clic en pestaña (vuelta)', ui.tab === 0);
    ui.handlePointer('wheel', 100, 150, { dy: 100 }); t('rueda', true);
    const hp0 = w.vitals.hp; w.vitals.setHp(10); ui.setTab(0); clickRow(0); ui.handlePointer('down', 400, 340); t('botón USAR abre destino', ui.mode === 'target');
    const rr0 = ui.targetRowRect(0); ui.handlePointer('move', rr0.x + 20, rr0.y + 10); ui.handlePointer('down', rr0.x + 20, rr0.y + 10); t('clic en destino cura', ui.mode === 'browse' && w.vitals.hp > 10);
    ui.handlePointer('down', 3, 3); t('clic fuera cierra', !ui.isOpen); frames(ui, 12); t('cierra y se oculta', ui.anim === 0);
    ui.open(); frames(ui, 12); key(ui, 'i'); t('I cierra', !ui.isOpen);
    // canvas distinto de 640x480 (centrado)
    const big = new Proxy({ canvas: { width: 800, height: 600 } }, { get: (t0, p) => (p in t0 ? t0[p] : p === 'measureText' ? s => ({ width: String(s).length * 6 }) : (p === 'createLinearGradient' ? () => ({ addColorStop() {} }) : () => {})), set: (t0, p, v) => { t0[p] = v; return true; } });
    ui.open(); for (let i = 0; i < 12; i++) { ui.update(1 / 60); ui.draw(big); } t('canvas mayor: UI centrada', ui.ox === 80 && ui.oy === 60);
    // categoría nueva aparece como pestaña
    w.registry.registerCategory({ id: 'tools', label: 'Herramientas' }); t('categoría nueva => 7 pestañas', ui.categories.length === 7); frames(ui);
}

console.log(`\n${pass} comprobaciones OK · ${fail} fallos`);
process.exit(fail ? 1 : 0);
