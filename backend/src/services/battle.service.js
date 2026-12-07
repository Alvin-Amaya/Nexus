// Combate por turnos estilo Final Fantasy clásico. TODA la lógica vive aquí: orden de
// actuación, daño, turnos enemigos, muerte, recompensas, capturas y fin del combate.
// El frontend solo presenta el estado y envía la acción elegida.
const { Op } = require('sequelize');
const sequelize = require('../config/database');
const {
    Player, Encounter, CreatureSpecies, PlayerCreature, Battle, EventLog, Item, Inventory
} = require('../models');
const HttpError = require('../utils/http-error');
const { addItem, effectMultiplier, applyBuff } = require('../utils/inventory-rules');
const rules = require('../utils/lore-rules');
const lore = require('./lore.service');
const { attempt: attemptCapture } = require('./capture.service');

const LOG_LIMIT = 40;
const ACTIONS = ['attack', 'magic', 'item', 'defend', 'flee'];
const rand = () => Math.random();

// ---------------------------------------------------------------------------
// Construcción del estado
// ---------------------------------------------------------------------------
const speedOf = (species, level) => Math.round(((species.realtimeStats && species.realtimeStats.speed) || 60) / 4 + level);

function refresh(p) {
    if (p.status === 'captured') return p;
    if (p.hp <= 0) { p.hp = 0; p.status = p.side === 'ally' ? 'dead' : 'down'; }
    else p.status = p.hp <= p.maxHp * rules.WEAK_RATIO ? 'weak' : 'ok';
    return p;
}

function allyParticipant(c) {
    return refresh({
        id: `a${c.id}`, side: 'ally', creatureId: c.id,
        name: c.nickname || c.species.name, speciesName: c.species.name, code: c.species.code || null,
        role: c.species.role || 'common', level: c.level,
        hp: c.health, maxHp: c.maxHealth, attack: c.attack, defense: c.defense,
        speed: speedOf(c.species, c.level), mana: rules.maxMana(c.level), maxMana: rules.maxMana(c.level),
        defending: false, refunded: false, status: 'ok'
    });
}

function enemyParticipant(index, species, level, hp, maxHp) {
    return refresh({
        id: `e${index}`, side: 'enemy', index, speciesId: species.id,
        name: species.name, speciesName: species.name, code: species.code || null,
        role: species.role || 'common', level,
        hp, maxHp, attack: species.baseAttack, defense: species.baseDefense,
        speed: speedOf(species, level), defending: false, status: 'ok'
    });
}

function buildOrder(participants) {
    return [...participants]
        .sort((a, b) => (b.speed - a.speed) || (a.side === b.side ? 0 : a.side === 'ally' ? -1 : 1) || a.id.localeCompare(b.id))
        .map(p => p.id);
}

const byId = (state, id) => state.participants.find(p => p.id === id);
const current = state => byId(state, state.order[state.turn]);
const alive = p => p.hp > 0 && p.status !== 'captured';
const allies = state => state.participants.filter(p => p.side === 'ally');
const enemies = state => state.participants.filter(p => p.side === 'enemy');
const enemiesLeft = state => enemies(state).filter(alive);
const alliesLeft = state => allies(state).filter(alive);

// Pasa al siguiente participante con vida; al completar la ronda la incrementa.
function advance(state) {
    for (let i = 0; i < state.order.length; i++) {
        state.turn += 1;
        if (state.turn >= state.order.length) {
            state.turn = 0;
            state.round += 1;
            state.participants.forEach(p => { p.defending = false; });
        }
        if (alive(current(state))) return;
    }
}

function say(state, line) {
    state.log.push(line);
    if (state.log.length > LOG_LIMIT) state.log = state.log.slice(-LOG_LIMIT);
}

// ---------------------------------------------------------------------------
// Turnos de enemigos (decididos por el servidor)
// ---------------------------------------------------------------------------
function enemyAct(state, actor, player, events) {
    const targets = alliesLeft(state);
    if (!targets.length) return;
    // 50 %: al aliado más débil; si no, al azar.
    const target = rand() < 0.5
        ? targets.reduce((a, b) => (a.hp / a.maxHp <= b.hp / b.maxHp ? a : b))
        : targets[Math.floor(rand() * targets.length)];
    const special = rules.isBossRole(actor.role) && rand() < 0.3;
    const base = Math.max(1, actor.attack + actor.level - target.defense - (target.defending ? Math.floor(target.defense / 2) : 0));
    // Escudo de Corteza (Nexus_Inventory): daño recibido ×0,65 mientras está activo.
    const damage = Math.max(1, Math.round(base * (special ? 1.5 : 1) * effectMultiplier(player, 'damageTaken')));
    target.hp = Math.max(0, target.hp - damage);
    refresh(target);
    events.push({ actor: actor.id, target: target.id, action: special ? 'special' : 'attack', damage, targetDown: target.hp === 0 });
    say(state, `${actor.name} ${special ? 'usa su ataque especial contra' : 'ataca a'} ${target.name} y causa ${damage} de daño.`);
    if (target.hp === 0) say(state, `${target.name} ha muerto.`);
}

// Resuelve los turnos de los enemigos hasta que le toque a una criatura aliada o termine el combate.
function runEnemyTurns(state, player, events) {
    for (let guard = 0; guard < 200; guard++) {
        if (!enemiesLeft(state).length || !alliesLeft(state).length) return;
        const actor = current(state);
        if (actor.side === 'ally' && alive(actor)) return;
        if (actor.side === 'enemy' && alive(actor)) enemyAct(state, actor, player, events);
        advance(state);
    }
}

// ---------------------------------------------------------------------------
// Presentación
// ---------------------------------------------------------------------------
const publicParticipant = p => ({
    id: p.id, side: p.side, name: p.name, code: p.code, role: p.role, level: p.level,
    hp: p.hp, maxHp: p.maxHp, speed: p.speed, status: p.status, defending: p.defending,
    ...(p.side === 'ally' ? { creatureId: p.creatureId, mana: p.mana, maxMana: p.maxMana, attack: p.attack, defense: p.defense } : {}),
    weak: p.side === 'enemy' && alive(p) && p.hp <= p.maxHp * rules.WEAK_RATIO
});

function present(battle, extra = {}) {
    const state = battle.state;
    const active = battle.status === 'active';
    const actor = active ? current(state) : null;
    const ordered = state.order.map(id => byId(state, id));
    const lead = allies(state)[0];
    const primary = enemies(state)[0];
    return {
        id: battle.id,
        status: battle.status,
        turn: active ? 'player' : 'finished',
        round: state.round,
        encounterId: battle.encounterId,
        currentActorId: actor ? actor.id : null,
        order: state.order,
        participants: ordered.map(publicParticipant),
        allies: allies(state).map(publicParticipant),
        enemies: enemies(state).map(publicParticipant),
        canFlee: active && !state.noFlee,
        actions: active ? ACTIONS.filter(a => a !== 'flee' || !state.noFlee) : [],
        // Compatibilidad con la versión de un solo combatiente.
        player: lead ? { creatureId: lead.creatureId, name: lead.name, health: lead.hp, maxHealth: lead.maxHp, mana: lead.mana, maxMana: lead.maxMana } : null,
        enemy: primary ? { encounterId: battle.encounterId, name: primary.name, code: primary.code, level: primary.level, health: primary.hp, maxHealth: primary.maxHp } : null,
        log: state.log,
        ...extra
    };
}

// ---------------------------------------------------------------------------
// Persistencia coherente con el estado del combate
// ---------------------------------------------------------------------------
async function syncAllies(state, player, t) {
    for (const a of allies(state)) {
        const creature = await PlayerCreature.findByPk(a.creatureId, { transaction: t });
        if (!creature || creature.isDead) continue;
        if (a.hp <= 0) {
            // Muerte permanente: libera el espacio del equipo y devuelve una fracción de su energía.
            creature.health = 0;
            creature.isDead = true;
            creature.inSquad = false;
            creature.diedAt = new Date();
            if (!a.refunded) {
                a.refunded = true;
                const back = rules.creatureRefund({ level: a.level });
                player.money += back;
                a.refund = back;
                say(state, `La energía de ${a.name} regresa a ti: +${back}.`);
                await EventLog.create({ playerId: player.id, type: 'creature_died', message: `${a.name} murió en combate y devolvió ${back} de energía.`, data: { creatureId: a.creatureId } }, { transaction: t });
            }
        } else {
            creature.health = a.hp;
        }
        await creature.save({ transaction: t });
    }
}

async function grantLoot(player, species, t) {
    const table = Array.isArray(species.lootTable) ? species.lootTable : [];
    const given = [], lost = [];
    for (const drop of table) {
        if (rand() >= drop.chance) continue;
        const qty = drop.min + Math.floor(rand() * (drop.max - drop.min + 1));
        const item = await Item.findOne({ where: { code: drop.id }, transaction: t });
        if (!item) continue;
        // Las llaves de jefe solo se entregan una vez, al registrar su derrota (lore.recordBossDefeat).
        if (Object.values(rules.BOSSES).some(b => b.item === item.code)) continue;
        const { added, overflow } = await addItem(player.id, item, qty, { transaction: t });
        if (added) given.push({ code: item.code, name: item.name, quantity: added, icon: item.icon });
        if (overflow) lost.push({ code: item.code, name: item.name, quantity: overflow });
    }
    return { given, lost };
}

// Recompensas de una victoria, calculadas por el servidor.
async function rewardVictory(state, player, t) {
    const killed = enemies(state).filter(e => e.status === 'down');
    const species = Object.fromEntries((await CreatureSpecies.findAll({ where: { id: killed.map(k => k.speciesId) }, transaction: t })).map(s => [s.id, s]));
    let energy = 0, keyGiven = null, bossFirst = false, finalFirst = false;
    const loot = { given: [], lost: [] };
    for (const e of killed) {
        energy += rules.enemyEnergy(e.level, e.role);
        const sp = species[e.speciesId];
        if (!sp) continue;
        const l = await grantLoot(player, sp, t);
        loot.given.push(...l.given); loot.lost.push(...l.lost);
        const res = await lore.recordBossDefeat(player, sp, t);
        if (res.first && res.key) { keyGiven = res.key; bossFirst = true; }
        if (res.first && sp.code === rules.FINAL_BOSS) finalFirst = true;
    }
    player.money += energy;
    // Experiencia: las criaturas vivas se reparten lo ganado y el jugador sube de nivel como antes.
    const survivors = alliesLeft(state);
    const levels = [];
    const expTotal = killed.reduce((sum, e) => sum + 20 + e.level * 5, 0);
    for (const a of survivors) {
        const creature = await PlayerCreature.findByPk(a.creatureId, { transaction: t });
        if (!creature) continue;
        let exp = creature.experience + Math.ceil(expTotal / survivors.length);
        const before = creature.level;
        while (exp >= creature.level * 30) {
            exp -= creature.level * 30;
            creature.level += 1; creature.maxHealth += 5; creature.attack += 2; creature.defense += 1;
        }
        creature.experience = exp;
        await creature.save({ transaction: t });
        if (creature.level > before) levels.push({ creatureId: creature.id, name: a.name, level: creature.level });
    }
    player.experience += killed.reduce((sum, e) => sum + 10 + e.level * 5, 0);
    while (player.experience >= player.level * 100) {
        player.experience -= player.level * 100;
        player.level += 1; player.maxHealth += 10; player.health = Math.min(player.maxHealth, player.health + 10);
    }
    await player.save({ transaction: t });
    say(state, `¡Victoria! Obtienes ${energy} de energía.`);
    if (loot.given.length) say(state, `Botín: ${loot.given.map(g => `${g.quantity} × ${g.name}`).join(', ')}.`);
    if (keyGiven) say(state, `¡Obtuviste una llave del santuario: ${keyGiven.name}!`);
    if (finalFirst) say(state, 'El parásito cósmico cae y el manantial vuelve a brillar. ¡Has restaurado el Nexus!');
    levels.forEach(l => say(state, `${l.name} sube al nivel ${l.level}.`));
    return { energy, loot, key: keyGiven, bossDefeated: bossFirst, springRestored: finalFirst, levelUps: levels };
}

// Cierra el combate si se cumple una condición de fin. Devuelve true si terminó.
async function checkEnd(state, battle, encounter, player, t, outcome) {
    if (battle.status !== 'active') return true;
    if (!alliesLeft(state).length) {
        battle.status = 'lost';
        encounter.status = 'escaped';
        say(state, 'Todo tu equipo ha caído.');
        return true;
    }
    if (!enemiesLeft(state).length) {
        const killed = enemies(state).some(e => e.status === 'down');
        battle.status = 'won';
        encounter.status = killed ? 'defeated' : 'captured';
        if (killed) Object.assign(outcome, await rewardVictory(state, player, t));
        else say(state, 'No quedan enemigos.');
        return true;
    }
    return false;
}

const publicOutcome = o => ({
    ...(o.energy ? { energy: o.energy } : {}),
    ...(o.loot ? { loot: o.loot } : {}),
    ...(o.key ? { key: o.key } : {}),
    ...(o.bossDefeated ? { bossDefeated: true } : {}),
    ...(o.springRestored ? { springRestored: true } : {}),
    ...(o.levelUps && o.levelUps.length ? { levelUps: o.levelUps } : {}),
    ...(o.defeat ? { defeat: o.defeat } : {}),
    ...(o.captured ? { captured: o.captured } : {}),
    ...(o.fled !== undefined ? { fled: o.fled } : {})
});

// Guarda estado, criaturas, encuentro y registro; resuelve la muerte del jugador si procede.
async function finalize(battle, encounter, state, player, t, outcome) {
    await syncAllies(state, player, t);
    const lead = allies(state)[0];
    const primary = enemies(state)[0];
    encounter.health = primary ? primary.hp : 0;
    await encounter.save({ transaction: t });
    await player.save({ transaction: t });

    if (battle.status === 'lost') {
        // Todo el equipo cayó: el jugador muere y regresa al santuario.
        const living = await PlayerCreature.count({ where: { playerId: player.id, inSquad: true, isDead: false, health: { [Op.gt]: 0 } }, transaction: t });
        if (!living) {
            outcome.defeat = await lore.playerDeath(player, t);
            say(state, outcome.defeat.message);
        }
    }
    battle.state = JSON.parse(JSON.stringify(state));
    battle.changed('state', true);
    battle.log = state.log;
    battle.turn = battle.status === 'active' ? 'player' : 'finished';
    battle.playerHealth = lead ? lead.hp : 0;
    battle.enemyHealth = primary ? primary.hp : 0;
    if (lead) battle.mana = lead.mana;
    await battle.save({ transaction: t });
    if (battle.status !== 'active') {
        await EventLog.create({
            playerId: player.id, type: 'battle_finished',
            message: battle.status === 'won' ? 'Ganaste el combate.' : battle.status === 'escaped' ? 'Huiste del combate.' : 'Perdiste el combate.',
            data: { battleId: battle.id, status: battle.status }
        }, { transaction: t });
    }
}

// ---------------------------------------------------------------------------
// Casos de uso
// ---------------------------------------------------------------------------
async function start(userId, encounterId) {
    return sequelize.transaction(async (t) => {
        const player = await Player.findOne({ where: { userId }, transaction: t, lock: t.LOCK.UPDATE });
        if (!player) throw new HttpError(404, 'Personaje no encontrado.');
        const encounter = await Encounter.findOne({
            where: { id: encounterId, playerId: player.id, status: 'active' },
            include: [{ model: CreatureSpecies, as: 'species' }], transaction: t, lock: t.LOCK.UPDATE
        });
        if (!encounter) throw new HttpError(404, 'Encuentro activo no encontrado.');
        if (encounter.expiresAt <= new Date()) {
            encounter.status = 'expired';
            await encounter.save({ transaction: t });
            throw new HttpError(409, 'El encuentro ha expirado.');
        }
        const existing = await Battle.findOne({ where: { playerId: player.id, status: 'active' }, transaction: t });
        if (existing) throw new HttpError(409, 'Ya tienes un combate activo.');

        const squad = await PlayerCreature.findAll({
            where: { playerId: player.id, inSquad: true, isDead: false, health: { [Op.gt]: 0 } },
            include: [{ model: CreatureSpecies, as: 'species' }], order: [['id', 'ASC']], limit: rules.MAX_SQUAD, transaction: t
        });
        if (!squad.length) throw new HttpError(400, 'Tu equipo no puede combatir: ninguna criatura viva en el equipo.');

        const group = Array.isArray(encounter.group) && encounter.group.length
            ? encounter.group : [{ speciesId: encounter.speciesId, level: encounter.level }];
        const speciesMap = Object.fromEntries((await CreatureSpecies.findAll({ where: { id: group.map(g => g.speciesId) }, transaction: t })).map(s => [s.id, s]));
        const foes = group.map((g, i) => {
            const sp = speciesMap[g.speciesId];
            const maxHp = i === 0 ? encounter.maxHealth : sp.baseHealth + g.level * 3;
            return enemyParticipant(i, sp, g.level, i === 0 ? encounter.health : maxHp, maxHp);
        });
        const participants = [...squad.map(allyParticipant), ...foes];
        const state = {
            round: 1, turn: 0, participants, order: buildOrder(participants), log: [],
            noFlee: foes.some(f => rules.isBossRole(f.role) || f.code === rules.FINAL_BOSS)
        };
        say(state, foes.length > 1 ? `¡Aparecen ${foes.map(f => f.name).join(', ')}!` : `¡${foes[0].name} aparece!`);
        const events = [];
        runEnemyTurns(state, player, events);
        const lead = squad[0];
        const battle = await Battle.create({
            playerId: player.id, encounterId: encounter.id, playerCreatureId: lead.id,
            playerHealth: lead.health, enemyHealth: foes[0].hp, mana: rules.maxMana(lead.level), state, log: state.log
        }, { transaction: t });
        const outcome = {};
        await checkEnd(state, battle, encounter, player, t, outcome);
        await finalize(battle, encounter, state, player, t, outcome);
        await EventLog.create({ playerId: player.id, type: 'battle_started', message: `Comenzó el combate contra ${foes.map(f => f.name).join(', ')}.` }, { transaction: t });
        return present(battle, { events, ...publicOutcome(outcome) });
    });
}

async function loadBattle(player, battleId, t) {
    const battle = await Battle.findOne({
        where: { id: battleId, playerId: player.id, status: 'active' }, transaction: t, lock: t.LOCK.UPDATE
    });
    if (!battle || !battle.state) throw new HttpError(404, 'Combate activo no encontrado.');
    const encounter = await Encounter.findByPk(battle.encounterId, { transaction: t, lock: t.LOCK.UPDATE });
    if (!encounter || encounter.status !== 'active' || encounter.expiresAt <= new Date()) {
        if (encounter && encounter.status === 'active') { encounter.status = 'expired'; await encounter.save({ transaction: t }); }
        battle.status = 'escaped'; battle.turn = 'finished'; await battle.save({ transaction: t });
        throw new HttpError(409, 'El encuentro ya no está activo.');
    }
    return { battle, encounter };
}

// Acción del jugador. command = { action, actorId, targetId, itemCode }
async function act(userId, battleId, command = {}) {
    const { action = 'attack', actorId, targetId, itemCode } = typeof command === 'string' ? { action: command } : command;
    if (!ACTIONS.includes(action)) throw new HttpError(400, 'Acción no válida.');
    return sequelize.transaction(async (t) => {
        const player = await Player.findOne({ where: { userId }, transaction: t, lock: t.LOCK.UPDATE });
        if (!player) throw new HttpError(404, 'Personaje no encontrado.');
        const { battle, encounter } = await loadBattle(player, battleId, t);
        const state = JSON.parse(JSON.stringify(battle.state));
        const actor = current(state);
        if (!actor || actor.side !== 'ally' || !alive(actor)) throw new HttpError(409, 'No es el turno del jugador.');

        // El jugador elige primero la criatura aliada; el servidor comprueba que le toca actuar.
        if (action !== 'flee') {
            if (!actorId) throw new HttpError(400, 'Selecciona la criatura aliada que actuará (actorId).');
            const chosen = byId(state, String(actorId));
            if (!chosen || chosen.side !== 'ally') throw new HttpError(400, 'Esa criatura no pertenece a tu equipo.');
            if (!alive(chosen)) throw new HttpError(409, `${chosen.name} está muerta y no puede actuar.`);
            if (chosen.id !== actor.id) throw new HttpError(409, `No es el turno de ${chosen.name}: actúa ${actor.name}.`);
        }

        const events = [];
        const outcome = {};
        const target = () => {
            const e = byId(state, String(targetId));
            if (!e || e.side !== 'enemy') throw new HttpError(400, 'Selecciona un enemigo como objetivo (targetId).');
            if (!alive(e)) throw new HttpError(409, `${e.name} ya fue derrotado.`);
            return e;
        };
        actor.defending = false;

        if (action === 'flee') {
            if (state.noFlee) throw new HttpError(400, 'No puedes huir de este combate.');
            const mine = alliesLeft(state), foes = enemiesLeft(state);
            const avg = list => list.reduce((s, p) => s + p.speed, 0) / list.length;
            const chance = Math.min(0.9, Math.max(0.25, 0.5 + (avg(mine) - avg(foes)) / 100));
            if (rand() < chance) {
                battle.status = 'escaped';
                encounter.status = 'escaped';
                outcome.fled = true;
                say(state, 'Lograste huir del combate.');
            } else {
                outcome.fled = false;
                say(state, 'No lograste huir.');
            }
            events.push({ actor: actor.id, action: 'flee', success: outcome.fled });
        } else if (action === 'attack') {
            const foe = target();
            const damage = Math.max(1, actor.attack - foe.defense - Math.floor(foe.level / 2));
            foe.hp = Math.max(0, foe.hp - damage); refresh(foe);
            events.push({ actor: actor.id, target: foe.id, action: 'attack', damage, targetDown: foe.hp === 0 });
            say(state, `${actor.name} ataca a ${foe.name} y causa ${damage} de daño.`);
            if (foe.hp === 0) say(state, `${foe.name} cae derrotado.`);
        } else if (action === 'magic') {
            const foe = target();
            if (actor.mana < rules.MAGIC_COST) throw new HttpError(400, `Maná insuficiente (${actor.mana}/${rules.MAGIC_COST}).`);
            actor.mana -= rules.MAGIC_COST;
            const damage = Math.max(2, Math.round(actor.attack * 1.6 - foe.defense * 0.5 - foe.level / 2));
            foe.hp = Math.max(0, foe.hp - damage); refresh(foe);
            events.push({ actor: actor.id, target: foe.id, action: 'magic', damage, targetDown: foe.hp === 0 });
            say(state, `${actor.name} lanza su magia sobre ${foe.name} y causa ${damage} de daño.`);
            if (foe.hp === 0) say(state, `${foe.name} cae derrotado.`);
        } else if (action === 'defend') {
            actor.defending = true;
            events.push({ actor: actor.id, action: 'defend' });
            say(state, `${actor.name} se prepara para defenderse.`);
        } else if (action === 'item') {
            await useItem({ state, actor, targetId, itemCode, player, events, outcome, t });
        }

        // Fin del combate o paso al siguiente turno.
        let ended = battle.status !== 'active';
        if (!ended) ended = await checkEnd(state, battle, encounter, player, t, outcome);
        if (!ended) {
            advance(state);
            runEnemyTurns(state, player, events);
            await checkEnd(state, battle, encounter, player, t, outcome);
        }
        await finalize(battle, encounter, state, player, t, outcome);
        return present(battle, { events, ...publicOutcome(outcome) });
    });
}

// Acción Objeto: curación y potenciadores sobre aliados, o cápsulas contra un enemigo debilitado.
async function useItem({ state, actor, targetId, itemCode, player, events, outcome, t }) {
    const item = itemCode ? await Item.findOne({ where: { code: String(itemCode) }, transaction: t }) : null;
    if (!item) throw new HttpError(404, 'Objeto no encontrado.');
    const effect = item.effect || (item.type === 'healing' ? { type: 'heal', flat: item.power } : null);

    if (item.type === 'capture' || (effect && effect.type === 'capture')) {
        const foe = byId(state, String(targetId));
        if (!foe || foe.side !== 'enemy') throw new HttpError(400, 'Selecciona al enemigo que quieres capturar (targetId).');
        if (!alive(foe)) throw new HttpError(409, `${foe.name} ya fue derrotado.`);
        const species = await CreatureSpecies.findByPk(foe.speciesId, { transaction: t });
        const result = await attemptCapture({
            player, item, fought: true, t,
            enemy: { species, level: foe.level, hp: foe.hp, maxHp: foe.maxHp }
        });
        events.push({ actor: actor.id, target: foe.id, action: 'capture', item: item.code, captured: result.captured, chance: result.chance });
        say(state, result.captured ? `¡Capturaste a ${foe.name}!` : `${foe.name} escapó de ${item.name}.`);
        if (result.captured) foe.status = 'captured';
        outcome.captured = result;
        return;
    }

    if (!effect || item.usable === false) throw new HttpError(400, 'Este objeto no se puede usar en combate.');
    const inv = await Inventory.findOne({ where: { playerId: player.id, itemId: item.id }, transaction: t, lock: t.LOCK.UPDATE });
    if (!inv || inv.quantity < 1) throw new HttpError(400, 'No tienes ese objeto.');

    if (effect.type === 'heal' || effect.type === 'regen') {
        const ally = targetId ? byId(state, String(targetId)) : actor;
        if (!ally || ally.side !== 'ally') throw new HttpError(400, 'Selecciona un aliado como objetivo.');
        if (!alive(ally)) throw new HttpError(409, `${ally.name} está muerta: una criatura muerta no se recupera.`);
        if (ally.hp >= ally.maxHp) throw new HttpError(400, `${ally.name} ya tiene la salud al máximo.`);
        const amount = effect.type === 'regen'
            ? Math.round(effect.perSecond * effect.duration)
            : (effect.percent ? Math.ceil(ally.maxHp * effect.percent) : 0) + (effect.flat || 0);
        const before = ally.hp;
        ally.hp = Math.min(ally.maxHp, ally.hp + amount); refresh(ally);
        events.push({ actor: actor.id, target: ally.id, action: 'item', item: item.code, healed: ally.hp - before });
        say(state, `${actor.name} usa ${item.name}: ${ally.name} recupera ${ally.hp - before} PS.`);
    } else if (effect.type === 'buff') {
        applyBuff(player, effect, item.code);
        await player.save({ transaction: t });
        events.push({ actor: actor.id, action: 'item', item: item.code, buff: effect.stat });
        say(state, `${actor.name} usa ${item.name}.`);
    } else {
        throw new HttpError(400, 'Este objeto no se puede usar en combate.');
    }
    inv.quantity -= 1;
    await inv.save({ transaction: t });
}

async function getActive(userId) {
    const player = await Player.findOne({ where: { userId } });
    if (!player) throw new HttpError(404, 'Personaje no encontrado.');
    const battle = await Battle.findOne({ where: { playerId: player.id, status: 'active' } });
    if (!battle || !battle.state) return null;
    return present(battle);
}

module.exports = { start, act, getActive };
