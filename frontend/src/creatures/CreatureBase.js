// Clase base de todas las criaturas de Nexus.
//
// Compatibilidad con el motor: es una `Entity` (x, y, update(dt), draw(ctx)).
//   - (x, y) es la esquina superior izquierda de la HUELLA cuadrada de la criatura
//     (`size` px; 32 por defecto, igual que el jugador). El sprite se dibuja centrado
//     en la huella y apoyado en su borde inferior, así los sprites grandes (jefes)
//     sobresalen hacia arriba y a los lados sin cambiar la lógica de posición.
//   - El motor solo llama update(dt) y draw(ctx). Para conocer el mapa y al jugador,
//     la criatura necesita su `stage`: usa `spawnCreature(stage, id, x, y)` (index.js)
//     o `creature.attach(stage)` + `stage.entities.push(creature)`.
//   - Colisiones: el Stage solo resuelve las del jugador, así que cada criatura
//     resuelve las suyas con `stage.isSolid(x, y)` y los límites de `stage.mapData`.
import { Entity } from './engineLink.js';
import { SPRITES } from './spriteData.js';
import {
    Projectile, AreaEffect, Spark, Status, hurtPlayer, emitCombatEvent,
    COMBAT_EVENTS, removeLater, playerCenter, PLAYER_RADIUS
} from './Effects.js';

export const DEFAULT_ASSET_BASE = new URL('../assets/sprites/', import.meta.url).href;
const DIR_ROW = { down: 0, left: 1, right: 2, up: 3 };
const ACT_ROW = 4;
const DEATH_FADE = 0.8;
const imageCache = new Map();

function loadSprite(url) {
    if (!imageCache.has(url)) {
        const entry = { img: new Image(), ready: false, failed: false };
        entry.img.onload = () => { entry.ready = true; };
        entry.img.onerror = () => { entry.failed = true; console.warn('No se pudo cargar el sprite:', url); };
        entry.img.src = url;
        imageCache.set(url, entry);
    }
    return imageCache.get(url);
}

export const rand = (a, b) => a + Math.random() * (b - a);
export const pick = list => list[Math.floor(Math.random() * list.length)];
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

export class CreatureBase extends Entity {
    // Carpeta (URL) donde están los PNG. Cámbiala si mueves assets/sprites/.
    static assetBase = DEFAULT_ASSET_BASE;
    // index.js la rellena con spawnCreature para que los jefes puedan invocar aliados.
    static spawner = null;
    // Eventos: 'hit-player', 'creature-hurt', 'creature-died', 'phase'.
    static events = COMBAT_EVENTS;

    static DEFAULTS = {
        id: 'creature', name: 'Criatura', role: 'common',   // role: 'common' | 'boss' | 'guardian'
        zone: null, sprite: null, size: 32,
        maxHp: 20, speed: 50, damage: 1,
        aggroRange: 128, leashRange: 288,
        hostile: true, contact: true, flying: false,
        knockResist: 0, hpBar: true,
        collInset: null, hitRadius: null, altitude: 0,
        params: {}
    };

    // Cada subclase define su CONFIG (y opcionalmente PARAMS con ajustes de comportamiento).
    static CONFIG = {};
    static PARAMS = {};

    constructor(x, y, overrides = {}) {
        super(x, y);
        const cfg = { ...CreatureBase.DEFAULTS, ...this.constructor.CONFIG, ...overrides };
        this.config = cfg;
        this.isCreature = true;
        this.id = cfg.id; this.name = cfg.name; this.role = cfg.role; this.zone = cfg.zone;
        this.size = cfg.size;
        this.maxHp = cfg.maxHp; this.hp = cfg.maxHp;
        this.speed = cfg.speed; this.damage = cfg.damage;
        this.aggroRange = cfg.aggroRange; this.leashRange = cfg.leashRange;
        this.hostile = cfg.hostile; this.flying = cfg.flying;
        this.hitRadius = cfg.hitRadius ?? cfg.size * 0.45;
        this.params = { ...(this.constructor.PARAMS || {}), ...(cfg.params || {}) };

        this.sprite = SPRITES[cfg.sprite ?? cfg.id];
        if (!this.sprite) throw new Error(`Sprite no definido para "${cfg.sprite ?? cfg.id}" (spriteData.js)`);
        this.image = loadSprite(CreatureBase.assetBase + this.sprite.file);

        this.stage = null;
        this.vx = 0; this.vy = 0;
        this.knock = { x: 0, y: 0 };
        this.facing = 'down';
        this.state = 'idle'; this.stateTime = 0;
        this.timers = {};
        this.time = 0; this.animTime = 0; this.moving = false; this.bumped = false;
        this.poseTime = 0;            // >0: dibuja la fila de ataque/habilidad del spritesheet
        this.hurtTime = 0; this.invulnerable = false;
        this.dead = false; this.deathTime = 0;
        this.dash = null;
        this.z = cfg.altitude;        // elevación visual en px (saltos, vuelo)
        this.alpha = 1;
        this.speech = null;
        this.home = { x: x + this.size / 2, y: y + this.size / 2 };
        this._wander = { tx: this.home.x, ty: this.home.y, wait: rand(.2, 1.2) };
    }

    // ------------------------------------------------------------ escena
    attach(stage) { this.stage = stage; return this; }
    get cx() { return this.x + this.size / 2; }
    get cy() { return this.y + this.size / 2; }
    get player() { return (this.stage && this.stage.player) || null; }

    // ------------------------------------------------------------ utilidades de estado
    setState(s) {
        if (this.state === s) return;
        this.state = s; this.stateTime = 0;
        this.onState(s);
    }
    timer(name, seconds) { this.timers[name] = seconds; }
    ready(name) { return !(this.timers[name] > 0); }
    pose(seconds) { this.poseTime = Math.max(this.poseTime, seconds); }

    // Distancia y dirección (centro a centro) hacia el jugador.
    toPlayer() {
        const p = this.player;
        if (!p) return { dx: 0, dy: 0, dist: Infinity, nx: 0, ny: 0, angle: 0 };
        const c = playerCenter(p);
        const dx = c.x - this.cx, dy = c.y - this.cy, dist = Math.hypot(dx, dy) || 0.0001;
        return { dx, dy, dist, nx: dx / dist, ny: dy / dist, angle: Math.atan2(dy, dx) };
    }

    face(dx, dy) {
        if (Math.abs(dx) < 0.01 && Math.abs(dy) < 0.01) return;
        this.facing = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : (dy < 0 ? 'up' : 'down');
    }
    facingVector() {
        return { down: [0, 1], up: [0, -1], left: [-1, 0], right: [1, 0] }[this.facing];
    }

    // ------------------------------------------------------------ movimiento
    walkTo(tx, ty, mult = 1) {
        const dx = tx - this.cx, dy = ty - this.cy, d = Math.hypot(dx, dy);
        if (d < 2) { this.halt(); return d; }
        this.vx = dx / d * this.speed * mult; this.vy = dy / d * this.speed * mult;
        this.face(dx, dy);
        return d;
    }
    walkAngle(angle, mult = 1) {
        this.vx = Math.cos(angle) * this.speed * mult; this.vy = Math.sin(angle) * this.speed * mult;
        this.face(this.vx, this.vy);
    }
    halt() { this.vx = 0; this.vy = 0; }

    // Paseo aleatorio alrededor del punto de origen, con pausas.
    wander(dt, mult = .5, radius = 96, pause = [.8, 2.2]) {
        const w = this._wander;
        if (w.wait > 0) { w.wait -= dt; this.halt(); return; }
        const d = this.walkTo(w.tx, w.ty, mult);
        if (d < 4 || this.bumped) {
            const a = Math.random() * Math.PI * 2, r = rand(radius * .2, radius);
            w.tx = this.home.x + Math.cos(a) * r; w.ty = this.home.y + Math.sin(a) * r;
            w.wait = rand(pause[0], pause[1]); this.halt();
        }
    }

    // Lanzamiento rápido en línea recta (embestidas, saltos). onEnd se llama al terminar o chocar.
    startDash(angle, speed, seconds, onEnd = null, stopOnBump = true) {
        this.dash = { vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, t: seconds, onEnd, stopOnBump };
        this.face(this.dash.vx, this.dash.vy);
    }
    get dashing() { return !!this.dash; }

    blocked(x, y) {
        const st = this.stage;
        if (!st) return false;
        const map = st.mapData, s = this.size;
        if (map && map.pixelWidth !== undefined &&
            (x < 0 || y < 0 || x + s > map.pixelWidth || y + s > map.pixelHeight)) return true;
        if (this.flying || !st.isSolid) return false;
        const inset = this.config.collInset ?? Math.round(s * 0.19);
        const pts = s > 40 ? [inset, s / 2, s - inset - 1] : [inset, s - inset - 1];
        for (const py of pts) for (const px of pts) if (st.isSolid(x + px, y + py)) return true;
        return false;
    }

    tryMove(dx, dy) {
        if (!dx && !dy) return true;
        const nx = this.x + dx, ny = this.y + dy;
        if (this.blocked(nx, ny)) { this.bumped = true; return false; }
        this.x = nx; this.y = ny;
        return true;
    }

    integrate(dt) {
        this.bumped = false;
        let mx = this.vx, my = this.vy;
        if (this.dash) {
            mx = this.dash.vx; my = this.dash.vy;
            this.dash.t -= dt;
        }
        mx += this.knock.x; my += this.knock.y;
        const decay = Math.max(0, 1 - 9 * dt);
        this.knock.x *= decay; this.knock.y *= decay;
        this.tryMove(mx * dt, 0);
        this.tryMove(0, my * dt);
        this.moving = Math.hypot(mx, my) > 6;
        if (this.dash && (this.dash.t <= 0 || (this.bumped && this.dash.stopOnBump))) {
            const cb = this.dash.onEnd;
            this.dash = null;
            if (cb) cb.call(this);
        }
    }

    // ------------------------------------------------------------ bucle principal
    update(dt) {
        if (!(dt > 0) || dt > 0.25) dt = Math.min(Math.max(dt || 0, 0), 0.25);
        this.time += dt;
        if (this.dead) {
            this.deathTime += dt;
            if (this.deathTime >= DEATH_FADE) removeLater(this.stage, this);
            return;
        }
        this.stateTime += dt;
        for (const k in this.timers) if (this.timers[k] > 0) this.timers[k] -= dt;
        if (this.hurtTime > 0) this.hurtTime -= dt;
        if (this.poseTime > 0) this.poseTime -= dt;
        if (this.speech) { this.speech.t -= dt; if (this.speech.t <= 0) this.speech = null; }
        Status.tick(this.player);
        this.think(dt);
        this.integrate(dt);
        this.updateAnim(dt);
        this.postUpdate(dt);
        if (this.hostile && this.config.contact && this.damage > 0 && this.contactActive()) this.contactDamage();
    }

    // Hooks para las subclases (comportamiento propio).
    think(dt) { this.wander(dt); }                // IA: decide velocidades, ataques, estados
    postUpdate(dt) {}                              // después de mover (p. ej. regeneración)
    onState(state) {}
    onHurt(amount, source) {}
    onDeath(source) {}
    contactActive() { return true; }              // ¿hace daño por contacto ahora mismo?
    modifyDamage(amount, source) { return amount; }
    drawFx(ctx) {}                                 // efectos debajo del sprite
    drawOver(ctx) {}                               // efectos sobre el sprite

    contactDamage() {
        const p = this.player;
        if (!p || this.dead) return;
        const c = playerCenter(p);
        const dx = c.x - this.cx, dy = c.y - this.cy, r = this.hitRadius + PLAYER_RADIUS * .6;
        if (dx * dx + dy * dy < r * r) {
            hurtPlayer(p, this.damage, this, { slow: this.params.contactSlow ?? 0 });
        }
    }

    updateAnim(dt) {
        const fps = this.poseTime > 0 ? 8 : (this.moving ? 7 : 2);
        this.animTime += dt * fps;
        if (this.moving && !this.dash) {   // al caminar, la cadencia sigue a la velocidad real
            const sp = Math.hypot(this.vx, this.vy) / Math.max(1, this.speed);
            this.animTime += dt * fps * (sp - 1) * 0.5;
        }
    }

    // ------------------------------------------------------------ combate
    takeDamage(amount, source = null) {
        if (this.dead || this.invulnerable) return false;
        amount = this.modifyDamage(amount, source);
        if (!(amount > 0)) return false;
        this.hp = Math.max(0, this.hp - amount);
        this.hurtTime = 0.25;
        if (source && source.x !== undefined && this.config.knockResist < 1) {
            const sx = source.x + (source.size || 32) / 2, sy = source.y + (source.size || 32) / 2;
            const d = Math.hypot(this.cx - sx, this.cy - sy) || 1;
            const k = 140 * (1 - this.config.knockResist);
            this.knock.x += (this.cx - sx) / d * k; this.knock.y += (this.cy - sy) / d * k;
        }
        emitCombatEvent('creature-hurt', { creature: this, amount, source });
        this.onHurt(amount, source);
        if (this.hp <= 0) this.die(source);
        return true;
    }

    heal(amount) { this.hp = Math.min(this.maxHp, this.hp + amount); }

    die(source = null) {
        if (this.dead) return;
        this.dead = true; this.deathTime = 0; this.halt(); this.dash = null;
        this.burst(14, { color: '#ffffff', speed: 70, life: .6 });
        emitCombatEvent('creature-died', { creature: this, source });
        this.onDeath(source);
    }

    // ------------------------------------------------------------ ataques reutilizables
    emit(entity) {
        if (!this.stage) return null;
        entity.stage = this.stage;
        this.stage.entities.push(entity);
        return entity;
    }

    shoot(angle, o = {}) {
        const speed = o.speed ?? 130;
        const p = new Projectile(o.x ?? this.cx, o.y ?? this.cy - this.size * .1, {
            vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed,
            owner: this, damage: this.damage, ...o
        });
        return this.emit(p);
    }
    shootAtPlayer(o = {}) { return this.shoot(this.toPlayer().angle + (o.jitter ? rand(-o.jitter, o.jitter) : 0), o); }
    fan(angle, count, spread, o = {}) {
        for (let i = 0; i < count; i++) {
            const a = count === 1 ? angle : angle - spread / 2 + spread * i / (count - 1);
            this.shoot(a, o);
        }
    }
    ring(count, o = {}, offset = 0) {
        for (let i = 0; i < count; i++) this.shoot(offset + i / count * Math.PI * 2, o);
    }
    blast(x, y, o = {}) {
        return this.emit(new AreaEffect(x, y, { owner: this, damage: this.damage, ...o }));
    }
    // ¿Está el jugador a menos de `range` px (borde a borde) del centro de la criatura?
    playerWithin(range) { return this.toPlayer().dist - PLAYER_RADIUS < range; }

    burst(n, o = {}) {
        for (let i = 0; i < n; i++) {
            const a = Math.random() * Math.PI * 2, sp = rand(.3, 1) * (o.speed ?? 50);
            this.emit(new Spark(o.x ?? this.cx, o.y ?? this.cy, {
                vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - (o.rise ?? 0), gravity: o.gravity ?? 0,
                life: rand(.5, 1) * (o.life ?? .6), size: o.size ?? 2, color: Array.isArray(o.color) ? pick(o.color) : (o.color ?? '#fff'),
                shape: o.shape ?? 'square'
            }));
        }
    }
    spark(x, y, o = {}) { return this.emit(new Spark(x, y, o)); }

    // Invoca otra criatura del registro (solo si index.js registró el spawner).
    spawnMinion(id, x, y, overrides = {}) {
        if (!CreatureBase.spawner || !this.stage) return null;
        const m = CreatureBase.spawner(this.stage, id, x - 16, y - 16, overrides);
        if (m) m.summoner = this;
        return m;
    }
    countMinions(ids) {
        if (!this.stage) return 0;
        return this.stage.entities.filter(e => e && e.isCreature && !e.dead && e.summoner === this && (!ids || ids.includes(e.id))).length;
    }

    say(text, seconds = 3) { this.speech = { text, t: seconds }; }

    // ------------------------------------------------------------ dibujo
    get frameIndex() {
        if (this.poseTime > 0) return Math.floor(this.animTime) % 4;
        if (this.moving) return Math.floor(this.animTime) % 4;
        return Math.floor(this.animTime) % 2;
    }

    // Posición (px del mundo) de la esquina superior izquierda del sprite dibujado.
    get spriteRect() {
        const sc = this.sprite.scale, w = this.sprite.fw * sc, h = this.sprite.fh * sc;
        return { x: Math.round(this.x + this.size / 2 - w / 2), y: Math.round(this.y + this.size - h - this.z), w, h };
    }

    draw(ctx) {
        if (this.dead && this.deathTime >= DEATH_FADE) return;
        const s = this.size;
        let alpha = this.alpha;
        if (this.dead) alpha *= 1 - this.deathTime / DEATH_FADE;
        else if (this.hurtTime > 0 && Math.floor(this.hurtTime * 30) % 2 === 0) alpha *= .45;

        ctx.save();
        // sombra en el suelo
        ctx.globalAlpha = .28 * alpha;
        ctx.fillStyle = '#000';
        ctx.beginPath();
        ctx.ellipse(Math.round(this.x + s / 2), Math.round(this.y + s - 2), s * .38, s * .13, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        this.drawFx(ctx);

        const { x, y, w, h } = this.spriteRect;
        ctx.save();
        ctx.globalAlpha = alpha;
        if (this.image.ready) {
            const sp = this.sprite;
            const row = this.poseTime > 0 ? ACT_ROW : DIR_ROW[this.facing];
            ctx.imageSmoothingEnabled = false;
            ctx.drawImage(this.image.img, this.frameIndex * sp.fw, row * sp.fh, sp.fw, sp.fh, x, y, w, h);
        } else {
            ctx.fillStyle = this.hostile ? '#c33' : '#3a3';
            ctx.fillRect(x, y, w, h);
        }
        ctx.restore();

        this.drawOver(ctx);
        if (!this.dead) this.drawBars(ctx);
        if (this.speech) this.drawSpeech(ctx);
    }

    drawBars(ctx) {
        if (!this.config.hpBar || (this.hp >= this.maxHp && this.role !== 'boss')) return;
        const { x, y, w } = this.spriteRect;
        const bw = Math.min(40, Math.max(20, w * .6)), bx = Math.round(x + w / 2 - bw / 2), by = y - 6;
        ctx.save();
        ctx.fillStyle = '#000a'; ctx.fillRect(bx - 1, by - 1, bw + 2, 5);
        ctx.fillStyle = this.role === 'boss' ? '#e0523a' : '#58c35a';
        ctx.fillRect(bx, by, Math.round(bw * this.hp / this.maxHp), 3);
        ctx.restore();
    }

    drawSpeech(ctx) {
        const { x, y, w } = this.spriteRect;
        ctx.save();
        ctx.font = '10px monospace';
        const text = this.speech.text, tw = Math.ceil(ctx.measureText(text).width), bw = tw + 10;
        const bx = Math.round(x + w / 2 - bw / 2), by = y - 26;
        ctx.fillStyle = '#fffbe8'; ctx.fillRect(bx, by, bw, 16);
        ctx.strokeStyle = '#2a2418'; ctx.lineWidth = 1; ctx.strokeRect(bx + .5, by + .5, bw - 1, 15);
        ctx.fillStyle = '#fffbe8'; ctx.fillRect(bx + bw / 2 - 3, by + 16, 6, 4);
        ctx.fillStyle = '#2a2418'; ctx.fillText(text, bx + 5, by + 12);
        ctx.restore();
    }

    // Barra de jefe en pantalla (coordenadas de canvas, NO de mundo). Llámala tras renderizar el stage:
    //   if (boss && !boss.dead) boss.drawBossBar(ctx);
    drawBossBar(ctx) {
        const W = ctx.canvas.width, bw = Math.min(320, W - 40), bx = Math.round((W - bw) / 2), by = 14;
        ctx.save();
        ctx.fillStyle = '#000b'; ctx.fillRect(bx - 3, by - 3, bw + 6, 20);
        ctx.fillStyle = '#5a1a14'; ctx.fillRect(bx, by, bw, 12);
        ctx.fillStyle = '#e0523a'; ctx.fillRect(bx, by, Math.round(bw * this.hp / this.maxHp), 12);
        ctx.fillStyle = '#fff'; ctx.font = 'bold 10px monospace'; ctx.textAlign = 'center';
        ctx.fillText(this.name.toUpperCase(), W / 2, by + 10);
        ctx.restore();
    }
}
