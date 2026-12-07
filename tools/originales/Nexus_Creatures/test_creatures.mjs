// Prueba headless de las 25 criaturas con un Stage simulado (sin navegador).
// Uso:  node --experimental-default-type=module tools/test_creatures.mjs
// Comprueba por criatura: sin excepciones, posiciones finitas y dentro del mapa,
// que ataque (daño al jugador / proyectiles / efectos) y que muera y se retire de la escena.
// Reloj simulado: las invulnerabilidades del jugador usan performance.now().
let simMs = 0;
Object.defineProperty(globalThis.performance, 'now', { value: () => simMs, configurable: true });
globalThis.Image = class { set src(v) { this._s = v; setTimeout(() => { this.onload && this.onload(); }, 0); } };
const { CREATURE_REGISTRY, spawnCreature } = await import('../creatures/index.js');
const { CreatureBase } = await import('../creatures/CreatureBase.js');
CreatureBase.assetBase = 'file:///x/';

class MockStage {
    constructor() {
        this.tileSize = 32; this.entities = [];
        const w = 40, h = 30, solid = new Uint8Array(w * h);
        for (let r = 8; r < 12; r++) for (let c = 8; c < 12; c++) solid[r * w + c] = 1;   // bloque de obstáculos
        this.mapData = { width: w, height: h, pixelWidth: w * 32, pixelHeight: h * 32, solid };
        this.player = { x: 640, y: 480, speed: 100, hits: 0, takeDamage() { this.hits++; } };
    }
    isSolid(x, y) {
        const c = Math.floor(x / 32), r = Math.floor(y / 32), m = this.mapData;
        if (c < 0 || r < 0 || c >= m.width || r >= m.height) return true;
        return m.solid[r * m.width + c] === 1;
    }
}

const tick = () => new Promise(r => queueMicrotask(r));
let failures = 0;
const rows = [];

async function run(entry) {
    const stage = new MockStage();
    const c = spawnCreature(stage, entry.id, 600, 450);
    const dt = 1 / 60, p = stage.player;
    let maxEntities = 0, err = null, anchor = null;
    const events = { projectiles: 0, areas: 0 };
    try {
        for (let f = 0; f < 60 * 40; f++) {
            simMs += 1000 * dt;
            const t = f * dt, hold = (t % 10) > 6;
            // el jugador-robot orbita entrando y saliendo del radio de acción; cada 10 s se queda quieto a 36 px
            if (hold) {
                if (!anchor) anchor = { x: Math.min(1200, Math.max(40, c.cx + 70 - 16)), y: Math.min(900, Math.max(40, c.cy - 16)) };
                p.x = anchor.x; p.y = anchor.y;     // quieto en el mundo: recibe embestidas y pisotones
            } else {
                anchor = null;
                const r = 40 + 90 * (0.5 + 0.5 * Math.sin(t * 0.7));
                p.x = Math.min(1200, Math.max(40, c.cx + Math.cos(t * 0.9) * r - 16));
                p.y = Math.min(900, Math.max(40, c.cy + Math.sin(t * 0.9) * r - 16));
            }
            for (const e of [...stage.entities]) e.update(dt);
            await tick();
            maxEntities = Math.max(maxEntities, stage.entities.length);
            for (const e of stage.entities) { if (e.constructor.name === 'Projectile') events.projectiles++; if (e.constructor.name === 'AreaEffect') events.areas++; }
            if (!Number.isFinite(c.x) || !Number.isFinite(c.y)) throw new Error('posición NaN');
            if (c.x < -1 || c.y < -1 || c.x + c.size > 1281 || c.y + c.size > 961) throw new Error(`fuera del mapa (${c.x | 0},${c.y | 0})`);
        }
        // muerte
        c.invulnerable = false; c.takeDamage(9999, entry.role === 'guardian' ? { isCreature: true, hostile: true, x: 0, y: 0 } : p);
        for (let f = 0; f < 80; f++) { for (const e of [...stage.entities]) e.update(dt); await tick(); }
        if (!c.dead) throw new Error('no murió');
        if (stage.entities.includes(c)) throw new Error('no se retiró de la escena tras morir');
    } catch (e) { err = e; failures++; }
    const attacks = p.hits + events.projectiles + events.areas;
    const noAttackOk = entry.role === 'guardian' || entry.id === 'ignis';   // Ignis solo embiste arrinconado: ver cornerTest()
    if (!err && attacks === 0 && !noAttackOk) { err = new Error('nunca atacó'); failures++; }
    rows.push([entry.id.padEnd(20), String(p.hits).padStart(4), String(events.projectiles).padStart(6), String(events.areas).padStart(6), String(maxEntities).padStart(4), err ? 'FALLO: ' + err.message : 'ok']);
    if (err) console.error(entry.id, err.stack);
}

// Aurelio: debe aplastar a una criatura hostil que entre en la aldea y no dañar nunca al jugador.
async function guardianTest() {
    const stage = new MockStage();
    const a = spawnCreature(stage, 'aurelio', 600, 450);
    const intruder = spawnCreature(stage, 'zenits', 680, 450, { speed: 0 });
    stage.player.x = 560; stage.player.y = 450;
    for (let f = 0; f < 60 * 15; f++) { for (const e of [...stage.entities]) e.update(1 / 60); await tick(); }
    const ok = intruder.hp < intruder.maxHp && stage.player.hits === 0;
    const immune = a.takeDamage(50, stage.player) === false && a.hp === a.maxHp;
    console.log(`Aurelio: intruso herido=${intruder.hp < intruder.maxHp} · daño al jugador=${stage.player.hits} · inmune al jugador=${immune} · interact="${a.interact()}"`);
    if (!ok || !immune) failures++;
}

// Ignis (tímido): arrinconado contra el borde del mapa con el jugador pegado, debe embestir.
async function cornerTest() {
    const stage = new MockStage();
    const ig = spawnCreature(stage, 'ignis', 34, 34);
    stage.player.x = 90; stage.player.y = 34;
    for (let f = 0; f < 60 * 25; f++) {
        simMs += 1000 / 60;
        // el jugador persigue a Ignis hasta acorralarlo
        const dx = ig.cx - 16 - stage.player.x, dy = ig.cy - 16 - stage.player.y, d = Math.hypot(dx, dy);
        if (d > 28) { stage.player.x += dx / d * 80 / 60; stage.player.y += dy / d * 80 / 60; }
        for (const e of [...stage.entities]) e.update(1 / 60);
        await tick();
    }
    console.log(`Ignis arrinconado: embistió al jugador ${stage.player.hits} vez/veces`);
    if (stage.player.hits === 0) failures++;
}

if (CREATURE_REGISTRY.length !== 25) { console.error('El registro NO tiene 25 criaturas:', CREATURE_REGISTRY.length); failures++; }
for (const e of CREATURE_REGISTRY) await run(e);
await guardianTest();
await cornerTest();
console.log('\nid                    hits  proyec  areas  ents  estado');
for (const r of rows) console.log(r.join('  '));
console.log(`\n${CREATURE_REGISTRY.length} criaturas · ${failures} fallos`);
process.exit(failures ? 1 : 0);
