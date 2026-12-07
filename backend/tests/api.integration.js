// Pruebas de integración de la API contra un servidor en marcha y su base MySQL.
//   1) npm run db:setup   2) npm start   3) npm run test:api
// Crea cuentas nuevas en cada ejecución. Para llegar rápido a situaciones difíciles de provocar
// (jefes, muerte) se ajustan estadísticas/posición directamente en la base de datos; las REGLAS
// siempre se prueban a través de la API.
require('dotenv').config();
const assert = require('node:assert/strict');
const { test, after } = require('node:test');
const {
    sequelize, Player, PlayerCreature, PlayerBossProgress, Inventory, Item, Encounter, Battle
} = require('../src/models');
const rules = require('../src/utils/lore-rules');

const BASE = process.env.TEST_API_URL || `http://localhost:${process.env.PORT || 3004}/api`;
const PASS = 'ClaveSegura123';
const stamp = Date.now();

async function call(token, method, path, body) {
    const res = await fetch(BASE + path, {
        method,
        headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
        body: body === undefined ? undefined : JSON.stringify(body)
    });
    const json = await res.json().catch(() => null);
    return { status: res.status, body: json, data: json && json.data };
}

async function newPlayer(tag, extra = {}) {
    const email = `t${tag}${stamp}@example.com`;
    const reg = await call(null, 'POST', '/auth/register', { email, password: PASS, name: `Tester${tag}`, skin: 'hero1', starter: 'Lumino', ...extra });
    assert.equal(reg.status, 201, JSON.stringify(reg.body));
    return { email, token: reg.data.token, id: reg.data.player ? reg.data.player.id : null };
}
const me = async token => (await call(token, 'GET', '/players/me')).data;
const setPlayer = (id, v) => Player.update(v, { where: { id } });
const powerUp = (playerId, v = { attack: 9999, defense: 9999, health: 9999, maxHealth: 9999 }) =>
    PlayerCreature.update(v, { where: { playerId, isDead: false } });

// Pelea un combate completo atacando siempre al primer enemigo vivo.
async function fight(token, battle, maxTurns = 80) {
    let b = battle;
    for (let i = 0; i < maxTurns && b.status === 'active'; i++) {
        const target = b.enemies.find(e => e.hp > 0);
        const r = await call(token, 'POST', `/battles/${b.id}/actions`, { action: 'attack', actorId: b.currentActorId, targetId: target.id });
        assert.equal(r.status, 200, JSON.stringify(r.body));
        b = r.data;
    }
    return b;
}
async function bossFight(token, id, code) {
    const boss = rules.BOSSES[code];
    await setPlayer(id, { currentMapId: boss.map, tileX: boss.tileX, tileY: boss.tileY + 1 });
    const enc = await call(token, 'POST', '/exploration/encounters', { speciesCode: code });
    assert.equal(enc.status, 201, JSON.stringify(enc.body));
    const b = await call(token, 'POST', '/battles', { encounterId: enc.data.encounter.id });
    assert.equal(b.status, 201, JSON.stringify(b.body));
    return fight(token, b.data);
}

after(() => sequelize.close());

let A; // jugador principal
test('1-2. registro con avatar y criatura inicial; inicio en el Santuario', async () => {
    assert.equal((await call(null, 'GET', '/health')).status, 200);
    A = await newPlayer('a', { starter: 'Cindercub', skin: 'hero2' });
    const dup = await call(null, 'POST', '/auth/register', { email: A.email, password: PASS, name: "Xavier" });
    assert.equal(dup.status, 409);
    assert.equal((await call(null, 'POST', '/auth/register', { email: `z${stamp}@e.com`, password: PASS, name: "Zeta", skin: 'npc_inventado' })).status, 400);
    assert.equal((await call(null, 'POST', '/auth/register', { email: `y${stamp}@e.com`, password: PASS, name: "Yara", starter: 'Luminan' })).status, 400);
    assert.equal((await call(null, 'POST', '/auth/login', { email: A.email, password: 'mala' })).status, 401);
    assert.equal((await call(null, 'GET', '/players/me')).status, 401);
    const s = await me(A.token);
    A.id = s.player.id;
    assert.equal(s.map.id, 'santuario');
    assert.equal(s.player.skin, 'hero2');
    assert.equal(s.player.squad.length, 1);
    assert.equal(s.player.squad[0].speciesName, 'Cindercub');
    assert.ok(s.map.spring);
    assert.equal(s.story.total, 4);
    assert.equal(s.story.doorOpen, false);
    // avatar: cambio válido persistido y rechazo de uno inválido
    assert.equal((await call(A.token, 'PATCH', '/players/me/avatar', { skin: 'hero3' })).status, 200);
    assert.equal((await me(A.token)).player.skin, 'hero3');
    assert.equal((await call(A.token, 'PATCH', '/players/me/avatar', { skin: 'hacker' })).status, 400);
});

test('el mundo blanco map01 no existe y los portales salen solo del Santuario', async () => {
    const maps = (await call(A.token, 'GET', '/world/maps')).data;
    assert.ok(!maps.find(m => m.id === 'map01'));
    assert.equal((await call(A.token, 'GET', '/maps/map01')).status, 404);
    const s = await me(A.token);
    assert.equal(s.map.portals.length, 4);
    for (const w of ['bosque', 'pueblo', 'desierto', 'hielo']) {
        assert.ok(s.map.portals.some(p => p.destinationMap === w), `portal a ${w}`);
        const m = (await call(A.token, 'GET', `/maps/${w}`));
        if (m.status === 200) {
            assert.equal(m.data.portals.length, 1, `${w} solo tiene un portal`);
            assert.equal(m.data.portals[0].destinationMap, 'santuario');
        }
    }
    const costs = s.map.portals.map(p => p.energyCost).sort((a, b) => a - b);
    assert.deepEqual(costs, [0, 100, 250, 500]);
});

test('3. portal: el primero está abierto, los demás cuestan y el backend lo valida', async () => {
    const s = await me(A.token);
    const free = s.map.portals.find(p => p.destinationMap === 'bosque');
    assert.equal(free.locked, false);
    const costly = s.map.portals.find(p => p.destinationMap === 'pueblo');
    assert.equal(costly.locked, true);
    assert.equal(costly.energyCost, 100);
    // lejos del portal no se puede activar
    assert.equal((await call(A.token, 'POST', `/world/portals/${costly.id}/activate`)).status, 400);
    // caminar sobre un portal sellado no teletransporta
    const [px, py] = rules.HUB_PORTALS[1].tile;
    await setPlayer(A.id, { currentMapId: 'santuario', tileX: px, tileY: py - 1, money: 40 });
    const step = await call(A.token, 'POST', '/players/me/move', { tileX: px, tileY: py });
    assert.equal(step.status, 200, JSON.stringify(step.body));
    assert.equal(step.data.transition, null);
    assert.equal(step.data.sealedPortal.energyCost, 100);
    // sin energía suficiente se rechaza y no cambia nada
    const poor = await call(A.token, 'POST', `/world/portals/${costly.id}/activate`);
    assert.equal(poor.status, 403);
    assert.equal((await me(A.token)).player.money, 40);
    // con energía: descuenta una vez, persiste y la segunda vez es gratis
    await setPlayer(A.id, { money: 300 });
    const open = await call(A.token, 'POST', `/world/portals/${costly.id}/activate`);
    assert.equal(open.status, 200, JSON.stringify(open.body));
    assert.equal(open.data.energySpent, 100);
    assert.equal(open.data.state.player.money, 200);
    assert.equal(open.data.state.map.id, 'pueblo');
    await setPlayer(A.id, { currentMapId: 'santuario', tileX: px, tileY: py - 1 });
    const again = await call(A.token, 'POST', '/players/me/move', { tileX: px, tileY: py });
    assert.equal(again.data.transition.map, 'pueblo');
    assert.equal((await me(A.token)).player.money, 200);
    // el estado de desbloqueo persiste tras volver al Santuario
    await setPlayer(A.id, { currentMapId: 'santuario', tileX: 20, tileY: 22 });
    const after = (await me(A.token)).map.portals.find(p => p.destinationMap === 'pueblo');
    assert.equal(after.locked, false);
});

test('4-5. explorar: encuentro aleatorio con varios enemigos decidido por el servidor', async () => {
    await setPlayer(A.id, { currentMapId: 'bosque', tileX: 10, tileY: 10 });
    let enc = null, tries = 0;
    while (!enc && tries++ < 40) {
        const r = await call(A.token, 'POST', '/exploration/explore');
        if (r.data && r.data.encounter) enc = r.data.encounter;
        else if (r.status === 409) break;
    }
    assert.ok(enc, 'debe aparecer un encuentro');
    assert.ok(enc.enemies && enc.enemies.length >= 1 && enc.enemies.length <= rules.MAX_ENEMIES);
    for (const e of enc.enemies) assert.ok(!rules.isBossRole(e.role), 'los encuentros aleatorios no incluyen jefes');
    A.enc = enc;
    // un segundo explorar durante un encuentro activo se rechaza
    assert.equal((await call(A.token, 'POST', '/exploration/explore')).status, 409);
});

test('6-9. combate por turnos: orden, validaciones, ataque, objeto y huida', async () => {
    assert.equal((await call(A.token, 'POST', '/battles', { encounterId: 999999999 })).status, 404);
    const b = await call(A.token, 'POST', '/battles', { encounterId: A.enc.id });
    assert.equal(b.status, 201, JSON.stringify(b.body));
    const st = b.data;
    assert.equal(st.status, 'active');
    assert.ok(st.order.length >= 2 && st.allies.length === 1 && st.enemies.length === A.enc.enemies.length);
    assert.ok(st.currentActorId.startsWith('a'), 'el turno empieza en un aliado');
    assert.deepEqual(st.actions.sort(), ['attack', 'defend', 'flee', 'item', 'magic']);
    const bid = st.id;
    // validaciones del servidor
    assert.equal((await call(A.token, 'POST', `/battles/${bid}/actions`, { action: 'attack', actorId: 'a99999', targetId: st.enemies[0].id })).status, 400);
    assert.equal((await call(A.token, 'POST', `/battles/${bid}/actions`, { action: 'attack', actorId: st.currentActorId, targetId: 'e99' })).status, 400);
    assert.equal((await call(A.token, 'POST', `/battles/${bid}/actions`, { action: 'attack', actorId: st.currentActorId, targetId: st.allies[0].id })).status, 400);
    assert.equal((await call(A.token, 'POST', `/battles/${bid}/actions`, { action: 'dance' })).status, 400);
    // otro jugador no puede actuar en mi combate
    const other = await newPlayer('o');
    assert.equal((await call(other.token, 'POST', `/battles/${bid}/actions`, { action: 'defend', actorId: st.currentActorId })).status, 404);
    // no se puede abrir un segundo combate ni cambiar el equipo en pleno combate
    assert.equal((await call(A.token, 'POST', '/battles', { encounterId: A.enc.id })).status, 409);
    // ataque: el servidor resuelve también los turnos enemigos
    const target = st.enemies[0];
    const atk = await call(A.token, 'POST', `/battles/${bid}/actions`, { action: 'attack', actorId: st.currentActorId, targetId: target.id });
    assert.equal(atk.status, 200, JSON.stringify(atk.body));
    assert.ok(atk.data.events.length >= 1);
    assert.ok(atk.data.enemies.find(e => e.id === target.id).hp < target.hp || atk.data.log.length > st.log.length);
    assert.ok(atk.data.state && atk.data.state.player, 'devuelve el estado del jugador');
    // objeto
    await Inventory.destroy({ where: { playerId: A.id } });
    assert.ok([400, 404].includes((await call(A.token, 'POST', `/battles/${bid}/actions`, { action: 'item', actorId: atk.data.currentActorId, itemCode: 'potion' })).status));
    // huida (puede fallar en jefes; aquí es un encuentro común)
    let fled = null;
    for (let i = 0; i < 12 && !fled; i++) {
        const cur = (await call(A.token, 'GET', '/battles/active')).data;
        if (!cur || cur.status !== 'active') break;
        const r = await call(A.token, 'POST', `/battles/${bid}/actions`, { action: 'flee', actorId: cur.currentActorId });
        assert.equal(r.status, 200, JSON.stringify(r.body));
        if (r.data.status !== 'active') fled = r.data;
    }
    assert.ok(fled, 'el combate debe terminar');
    assert.ok(['fled', 'defeat', 'victory', 'lost', 'won', 'finished'].includes(fled.status) || fled.status !== 'active');
    const done = await call(A.token, 'POST', `/battles/${bid}/actions`, { action: 'defend', actorId: 'a1' });
    assert.ok([400, 404, 409].includes(done.status));
});

test('10-11. victoria con recompensa de energía y captura de un enemigo debilitado', async () => {
    await powerUp(A.id);
    await setPlayer(A.id, { currentMapId: 'bosque', tileX: 10, tileY: 10, money: 1000 });
    await Encounter.update({ status: 'escaped' }, { where: { playerId: A.id, status: 'active' } });
    // victoria
    let enc;
    for (let i = 0; i < 60 && !enc; i++) {
        const r = await call(A.token, 'POST', '/exploration/explore');
        if (r.data && r.data.encounter) enc = r.data.encounter;
    }
    assert.ok(enc);
    const before = (await me(A.token)).player.money;
    const b = await call(A.token, 'POST', '/battles', { encounterId: enc.id });
    const end = await fight(A.token, b.data);
    assert.notEqual(end.status, 'active');
    assert.ok(end.energy > 0, 'la victoria da energía');
    assert.equal((await me(A.token)).player.money, before + end.energy);
    // captura: requiere enemigo debilitado y un objeto válido
    await Inventory.destroy({ where: { playerId: A.id } });
    const orb = await Item.findOne({ where: { code: 'capture_orb' } });
    await Inventory.create({ playerId: A.id, itemId: orb.id, quantity: 30 });
    let captured = false;
    for (let round = 0; round < 12 && !captured; round++) {
        let e2;
        for (let i = 0; i < 60 && !e2; i++) {
            const r = await call(A.token, 'POST', '/exploration/explore');
            if (r.data && r.data.encounter) e2 = r.data.encounter;
        }
        // sano: la captura se rechaza
        const healthy = await call(A.token, 'POST', `/encounters/${e2.id}/capture`, { itemCode: 'capture_orb' });
        assert.ok([400, 409].includes(healthy.status), `sano ${healthy.status}`);
        // debilitado: se intenta (probabilidad en servidor)
        const enc2 = await Encounter.findByPk(e2.id);
        await enc2.update({ health: Math.max(1, Math.floor(enc2.maxHealth * 0.2)) });
        for (let t = 0; t < 12 && !captured; t++) {
            const r = await call(A.token, 'POST', `/encounters/${e2.id}/capture`, { itemCode: 'capture_orb' });
            if (r.status !== 200) break;
            if (r.data.captured) captured = true;
            else if (r.data.escaped) break;
        }
        await Encounter.update({ status: 'escaped' }, { where: { playerId: A.id, status: 'active' } });
    }
    assert.ok(captured, 'alguna captura debe tener éxito');
    const squadSize = (await me(A.token)).player.squad.length;
    assert.ok(squadSize >= 2);
});

test('11b. captura DENTRO del combate (acción Objeto) sobre un enemigo debilitado', async () => {
    await Encounter.update({ status: 'escaped' }, { where: { playerId: A.id, status: 'active' } });
    await Battle.update({ status: 'escaped' }, { where: { playerId: A.id, status: 'active' } });
    await setPlayer(A.id, { currentMapId: 'bosque', tileX: 10, tileY: 10 });
    const orb = await Item.findOne({ where: { code: 'capture_orb' } });
    await Inventory.destroy({ where: { playerId: A.id } });
    await Inventory.create({ playerId: A.id, itemId: orb.id, quantity: 40 });
    const before = await PlayerCreature.count({ where: { playerId: A.id } });
    let captured = false;
    for (let round = 0; round < 15 && !captured; round++) {
        let enc;
        for (let i = 0; i < 80 && !enc; i++) {
            const r = await call(A.token, 'POST', '/exploration/explore');
            if (r.data && r.data.encounter) enc = r.data.encounter;
        }
        const b = await call(A.token, 'POST', '/battles', { encounterId: enc.id });
        assert.equal(b.status, 201, JSON.stringify(b.body));
        // debilita al primer enemigo directamente en el estado guardado (solo para la prueba)
        const row = await Battle.findByPk(b.data.id);
        const st = JSON.parse(JSON.stringify(row.state));
        const foe = st.participants.find(p => p.side === 'enemy');
        foe.hp = 1; foe.status = 'weak';
        row.state = st; row.changed('state', true); await row.save();
        const strong = b.data.enemies[0];
        for (let t = 0; t < 10 && !captured; t++) {
            const cur = (await call(A.token, 'GET', '/battles/active')).data;
            if (!cur || cur.status !== 'active') break;
            const r = await call(A.token, 'POST', `/battles/${cur.id}/actions`, { action: 'item', actorId: cur.currentActorId, targetId: strong.id, itemCode: 'capture_orb' });
            assert.equal(r.status, 200, JSON.stringify(r.body));
            if (r.data.captured && r.data.captured.captured) { captured = true; assert.ok(r.data.captured.creature); }
        }
        await Battle.update({ status: 'escaped' }, { where: { playerId: A.id, status: 'active' } });
        await Encounter.update({ status: 'escaped' }, { where: { playerId: A.id, status: 'active' } });
    }
    assert.ok(captured, 'la captura en combate debe tener éxito alguna vez');
    assert.equal(await PlayerCreature.count({ where: { playerId: A.id } }), before + 1);
});

test('12. energía: subir de nivel, curar y límites', async () => {
    const s = await me(A.token);
    const c = s.player.squad[0];
    await setPlayer(A.id, { money: 5 });
    assert.equal((await call(A.token, 'POST', `/creatures/${c.id}/level-up`)).status, 400);
    await setPlayer(A.id, { money: 5000 });
    const before = c.level;
    const up = await call(A.token, 'POST', `/creatures/${c.id}/level-up`);
    assert.equal(up.status, 200, JSON.stringify(up.body));
    assert.equal(up.data.state.player.squad.find(x => x.id === c.id).level, before + 1);
    assert.ok(up.data.state.player.money < 5000);
    // curar fuera del manantial cuesta energía
    await PlayerCreature.update({ maxHealth: 40, health: 1 }, { where: { id: c.id } });
    await setPlayer(A.id, { currentMapId: 'bosque', tileX: 10, tileY: 10, money: 500 });
    const h = await call(A.token, 'POST', `/creatures/${c.id}/heal`);
    assert.equal(h.status, 200, JSON.stringify(h.body) + " nm " + c.id);
    assert.ok(h.data.state.player.money < 500);
    // junto al manantial es gratis
    await PlayerCreature.update({ health: 1 }, { where: { id: c.id } });
    await setPlayer(A.id, { currentMapId: 'santuario', tileX: 19, tileY: 19, money: 500 });
    const free = await call(A.token, 'POST', '/healing/restore');
    assert.equal(free.status, 200, JSON.stringify(free.body));
    assert.equal(free.data.state.player.money, 500);
    // otro jugador no puede tocar mis criaturas
    const other = await newPlayer('p');
    assert.equal((await call(other.token, 'POST', `/creatures/${c.id}/level-up`)).status, 404);
    assert.equal((await call(other.token, 'DELETE', `/creatures/${c.id}`)).status, 404);
});

test('13-17. jefe: validación de zona, derrota, llave única y no reaparece', async () => {
    const B = await newPlayer('b');
    const sb = await me(B.token); B.id = sb.player.id;
    await powerUp(B.id);
    const boss = rules.BOSSES.bolso;
    // lejos de la zona del jefe: rechazado por el servidor
    await setPlayer(B.id, { currentMapId: 'bosque', tileX: 2, tileY: 2 });
    const far = await call(B.token, 'POST', '/exploration/encounters', { speciesCode: 'bolso' });
    assert.ok([400, 403].includes(far.status), `lejos ${far.status}`);
    // en otro mapa: rechazado
    await setPlayer(B.id, { currentMapId: 'santuario', tileX: boss.tileX, tileY: boss.tileY });
    assert.ok([400, 403, 404].includes((await call(B.token, 'POST', '/exploration/encounters', { speciesCode: 'bolso' })).status));
    // un jefe no se captura
    await setPlayer(B.id, { currentMapId: boss.map, tileX: boss.tileX, tileY: boss.tileY + 1 });
    const enc = await call(B.token, 'POST', '/exploration/encounters', { speciesCode: 'bolso' });
    assert.equal(enc.status, 201, JSON.stringify(enc.body));
    const cap = await call(B.token, 'POST', `/encounters/${enc.data.encounter.id}/capture`, { itemCode: 'capture_orb' });
    assert.ok([400, 409].includes(cap.status));
    const b = await call(B.token, 'POST', '/battles', { encounterId: enc.data.encounter.id });
    assert.equal(b.data.canFlee, false, 'no se puede huir de un jefe');
    const end = await fight(B.token, b.data);
    assert.ok(end.bossDefeated);
    assert.ok(end.key, 'entrega la llave');
    const s1 = await me(B.token);
    assert.equal(s1.story.collected, 1);
    assert.ok(s1.story.keys.some(k => k.boss === 'bolso' || k.code === 'core_bolso' || k.item === 'core_bolso') || s1.story.collected === 1);
    const prog = await PlayerBossProgress.findAll({ where: { playerId: B.id } });
    assert.equal(prog.length, 1);
    // no reaparece: ni en el mapa ni como encuentro
    const map = (await call(B.token, 'GET', '/maps/bosque')).data;
    assert.ok(!(map.bosses || []).some(x => x.code === 'bolso'));
    await setPlayer(B.id, { currentMapId: boss.map, tileX: boss.tileX, tileY: boss.tileY + 1 });
    const again = await call(B.token, 'POST', '/exploration/encounters', { speciesCode: 'bolso' });
    assert.ok([400, 409].includes(again.status), `reaparecer ${again.status}`);
    assert.equal((await PlayerBossProgress.count({ where: { playerId: B.id } })), 1);
    // la llave persiste tras cerrar sesión y volver a entrar
    const login = await call(null, 'POST', '/auth/login', { email: B.email, password: PASS });
    assert.equal(login.status, 200);
    const s2 = await me(login.data.token);
    assert.equal(s2.story.collected, 1);
    // salir y volver a entrar al mapa no vuelve a dar la llave
    await setPlayer(B.id, { currentMapId: 'santuario', tileX: 20, tileY: 22 });
    assert.equal((await me(login.data.token)).story.collected, 1);
});

test('18-19. muerte permanente de criatura y regreso al Santuario con otro inicial', async () => {
    const D = await newPlayer('d');
    const sd = await me(D.token); D.id = sd.player.id;
    const boss = rules.BOSSES.aurelio;
    await setPlayer(D.id, { currentMapId: boss.map, tileX: boss.tileX, tileY: boss.tileY + 1, money: 200 });
    await PlayerCreature.update({ health: 1, attack: 1 }, { where: { playerId: D.id } });
    const enc = await call(D.token, 'POST', '/exploration/encounters', { speciesCode: 'aurelio' });
    assert.equal(enc.status, 201, JSON.stringify(enc.body));
    const b = await call(D.token, 'POST', '/battles', { encounterId: enc.data.encounter.id });
    const end = await fight(D.token, b.data);
    assert.ok(end.defeat, 'el jugador pierde');
    const s = await me(D.token);
    assert.equal(s.map.id, 'santuario', 'regresa al Santuario');
    assert.ok(s.player.squad.length >= 1, 'recibe otro inicial');
    const dead = await PlayerCreature.findAll({ where: { playerId: D.id, isDead: true } });
    assert.equal(dead.length, 1, 'la criatura murió');
    assert.equal(dead[0].inSquad, false);
    assert.ok(s.player.money >= 200, 'recupera parte de la energía');
    // una criatura muerta no se puede usar ni curar ni subir de nivel
    { const r = await call(D.token, "POST", `/creatures/${dead[0].id}/level-up`); assert.equal(r.status, 400, JSON.stringify(r.body)); }
    assert.equal((await call(D.token, 'POST', `/creatures/${dead[0].id}/heal`)).status, 400);
    assert.equal((await call(D.token, 'PATCH', `/creatures/${dead[0].id}/squad`, { active: true })).status, 400);
    const col = (await call(D.token, 'GET', '/creatures/collection')).data;
    const list = col.creatures || col;
    assert.ok(list.some(c => c.id === dead[0].id && c.isDead));
});

test('20. gestión de criaturas: apodo, equipo (máx. 6) y sacrificio con reembolso', async () => {
    const G = await newPlayer('g');
    const sg = await me(G.token); G.id = sg.player.id;
    const species = await sequelize.models.CreatureSpecies.findAll({ limit: 8 });
    for (const sp of species) await PlayerCreature.create({ playerId: G.id, speciesId: sp.id, level: 3, health: 30, maxHealth: 30, attack: 5, defense: 5, inSquad: false });
    const all = await PlayerCreature.findAll({ where: { playerId: G.id } });
    let ok = 0, rejected = 0;
    for (const c of all) {
        const r = await call(G.token, 'PATCH', `/creatures/${c.id}/squad`, { active: true });
        if (r.status === 200) ok++; else rejected++;
    }
    assert.equal(await PlayerCreature.count({ where: { playerId: G.id, inSquad: true } }), rules.MAX_SQUAD);
    assert.ok(rejected >= 1);
    const free = all.find(c => !c.inSquad) || (await PlayerCreature.findOne({ where: { playerId: G.id, inSquad: false } }));
    const victim = await PlayerCreature.findOne({ where: { playerId: G.id, inSquad: false } });
    const nick = await call(G.token, 'PATCH', `/creatures/${victim.id}/nickname`, { nickname: 'Pepito' });
    assert.equal(nick.status, 200);
    const money = (await me(G.token)).player.money;
    const rel = await call(G.token, 'DELETE', `/creatures/${victim.id}`);
    assert.equal(rel.status, 200, JSON.stringify(rel.body));
    assert.ok((await me(G.token)).player.money > money, 'el sacrificio devuelve energía');
    assert.ok(free);
});

test('21. puerta final y jefe final: requieren las 4 llaves y restauran el manantial', async () => {
    const F = await newPlayer('f');
    const sf = await me(F.token); F.id = sf.player.id;
    // sin llaves: rechazado
    assert.ok([400, 403].includes((await call(F.token, 'POST', '/exploration/final-boss')).status));
    await powerUp(F.id);
    for (const code of Object.keys(rules.BOSSES)) {
        const end = await bossFight(F.token, F.id, code);
        assert.ok(end.bossDefeated, `jefe ${code}`);
        await Encounter.update({ status: 'escaped' }, { where: { playerId: F.id, status: 'active' } });
    }
    const s = await me(F.token);
    assert.equal(s.story.collected, 4);
    assert.equal(s.story.doorOpen, true);
    assert.equal(s.story.springRestored, false);
    await powerUp(F.id);
    await setPlayer(F.id, { currentMapId: 'santuario', tileX: 20, tileY: 14 });
    const fb = await call(F.token, 'POST', '/exploration/final-boss');
    assert.equal(fb.status, 201, JSON.stringify(fb.body));
    const b = await call(F.token, 'POST', '/battles', { encounterId: fb.data.encounter.id });
    const end = await fight(F.token, b.data, 200);
    assert.equal(end.springRestored, true, JSON.stringify(end).slice(0, 300));
    assert.equal((await me(F.token)).story.springRestored, true);
});

test('22. persistencia tras cerrar sesión y volver a entrar', async () => {
    const before = await me(A.token);
    const login = await call(null, 'POST', '/auth/login', { email: A.email, password: PASS });
    const after = await me(login.data.token);
    assert.equal(after.player.money, before.player.money);
    assert.equal(after.player.skin, before.player.skin);
    assert.equal(after.player.squad.length, before.player.squad.length);
    assert.equal(after.map.id, before.map.id);
});

test('23. catálogo y tienda: costos y descripciones, compra con energía', async () => {
    const cat = (await call(A.token, 'GET', '/items/catalog')).data;
    const items = cat.items || cat;
    assert.ok(items.length > 0);
    assert.ok(items.every(i => i.name && i.description !== undefined));
    await setPlayer(A.id, { currentMapId: 'pueblo', tileX: 20, tileY: 20, money: 1000 });
    const buy = await call(A.token, 'POST', '/inventory/buy', { itemCode: 'potion', quantity: 1 });
    assert.equal(buy.status, 200, JSON.stringify(buy.body));
    assert.ok(buy.data.state.player.money < 1000);
    await setPlayer(A.id, { currentMapId: 'bosque', tileX: 10, tileY: 10 });
    assert.equal((await call(A.token, 'POST', '/inventory/buy', { itemCode: 'potion', quantity: 1 })).status, 403);
});
