// Efectos compartidos por todas las criaturas: daño al jugador, ralentización,
// proyectiles, zonas de área y partículas. Son `Entity` normales: se añaden a
// `stage.entities` y el motor los actualiza y dibuja como a cualquier otra entidad.
import { Entity } from './engineLink.js';

export const PLAYER_RADIUS = 10;                 // radio de impacto del jugador (sprite de 32 px)
export const COMBAT_EVENTS = new EventTarget();  // 'hit-player', 'creature-hurt', 'creature-died', 'phase'

const emit = (type, detail) => COMBAT_EVENTS.dispatchEvent(new CustomEvent(type, { detail }));
export const emitCombatEvent = emit;

export const playerCenter = player => ({ x: player.x + 16, y: player.y + 16 });

// Quita una entidad de la escena DESPUÉS del frame actual (evita saltarse entidades
// mientras el motor recorre `stage.entities` con forEach).
export function removeLater(stage, entity) {
    if (!stage) return;
    queueMicrotask(() => {
        const i = stage.entities.indexOf(entity);
        if (i >= 0) stage.entities.splice(i, 1);
    });
}

// ---- Estados sobre el jugador (sin tocar la clase Player) ------------------
// Ralentizar = bajar temporalmente `player.speed` (el Player real usa esa propiedad).
// Cualquier criatura llama a Status.tick(player) cada frame para restaurarla.
export const Status = {
    apply(player, { slow = 1, duration = 1 } = {}) {
        if (!player || slow >= 1) return;
        const now = performance.now();
        if (player.__nxBaseSpeed === undefined) player.__nxBaseSpeed = player.speed;
        const cur = player.__nxSlow && now < player.__nxSlow.until ? player.__nxSlow : null;
        player.__nxSlow = {
            factor: cur ? Math.min(cur.factor, slow) : slow,
            until: Math.max(cur ? cur.until : 0, now + duration * 1000)
        };
        player.speed = player.__nxBaseSpeed * player.__nxSlow.factor;
    },
    tick(player) {
        if (!player || player.__nxBaseSpeed === undefined) return;
        if (player.__nxSlow && performance.now() >= player.__nxSlow.until) {
            player.speed = player.__nxBaseSpeed;
            delete player.__nxBaseSpeed;
            delete player.__nxSlow;
        }
    },
    isSlowed: player => !!player && player.__nxBaseSpeed !== undefined
};

// Daña al jugador. Si el Player define `takeDamage(amount, source)` lo llama; en
// cualquier caso emite el evento 'hit-player' para que el juego reaccione.
// Hay una invulnerabilidad corta para no hacer daño en cada frame.
export function hurtPlayer(player, amount, source, opts = {}) {
    if (!player || amount <= 0) return false;
    const now = performance.now();
    if (player.__nxInvUntil && now < player.__nxInvUntil) return false;
    player.__nxInvUntil = now + (opts.invuln ?? 700);
    if (opts.slow) Status.apply(player, { slow: opts.slow, duration: opts.slowTime ?? 1.5 });
    if (typeof player.takeDamage === 'function') player.takeDamage(amount, source);
    emit('hit-player', { player, amount, source, slow: opts.slow ?? 0 });
    return true;
}

// ---- Proyectil -------------------------------------------------------------
// x, y = CENTRO del proyectil (px del mundo).
export class Projectile extends Entity {
    constructor(x, y, o = {}) {
        super(x, y);
        this.vx = o.vx ?? 0; this.vy = o.vy ?? 0;
        this.radius = o.radius ?? 4;
        this.life = o.life ?? 2;
        this.damage = o.damage ?? 1;
        this.color = o.color ?? '#ffffff';
        this.color2 = o.color2 ?? this.color;
        this.kind = o.kind ?? 'orb';            // 'orb' | 'shard' | 'drop' | 'fork' | 'spore' | 'rock'
        this.owner = o.owner ?? null;
        this.stage = o.stage ?? null;
        this.slow = o.slow ?? 0;                // factor de velocidad del jugador al impactar (0 = sin efecto)
        this.slowTime = o.slowTime ?? 1.5;
        this.pierce = !!o.pierce;               // atraviesa paredes y al jugador
        this.gravity = o.gravity ?? 0;
        this.spin = o.spin ?? 0;
        this.boomerang = o.boomerang ?? 0;      // segundos tras los que vuelve hacia el dueño
        this.angle = Math.atan2(this.vy, this.vx);
        this.t = 0;
        this.dead = false;
    }

    update(dt) {
        if (this.dead) return;
        this.t += dt;
        this.life -= dt;
        if (this.life <= 0) { this.kill(); return; }
        if (this.boomerang && this.t > this.boomerang && this.owner) {
            const sp = Math.hypot(this.vx, this.vy) || 1;
            const ox = this.owner.x + this.owner.size / 2, oy = this.owner.y + this.owner.size / 2;
            const d = Math.hypot(ox - this.x, oy - this.y) || 1;
            this.vx = (ox - this.x) / d * sp; this.vy = (oy - this.y) / d * sp;
            if (d < 14) { this.kill(); return; }
        }
        this.vy += this.gravity * dt;
        this.x += this.vx * dt; this.y += this.vy * dt;
        this.angle += this.spin * dt;
        const st = this.stage;
        if (st && !this.pierce && st.isSolid && st.isSolid(this.x, this.y)) { this.kill(); return; }
        const p = st && st.player;
        if (p) {
            const c = playerCenter(p);
            const dx = c.x - this.x, dy = c.y - this.y, r = this.radius + PLAYER_RADIUS;
            if (dx * dx + dy * dy < r * r) {
                hurtPlayer(p, this.damage, this.owner, { slow: this.slow, slowTime: this.slowTime });
                if (!this.pierce) this.kill();
            }
        }
    }

    kill() {
        this.dead = true;
        removeLater(this.stage, this);
    }

    draw(ctx) {
        if (this.dead) return;
        const r = this.radius;
        ctx.save();
        ctx.translate(Math.round(this.x), Math.round(this.y));
        if (this.kind === 'shard') {
            ctx.rotate(this.angle);
            ctx.fillStyle = this.color;
            ctx.beginPath(); ctx.moveTo(r * 1.8, 0); ctx.lineTo(0, -r * .7); ctx.lineTo(-r * 1.2, 0); ctx.lineTo(0, r * .7); ctx.closePath(); ctx.fill();
            ctx.fillStyle = this.color2; ctx.fillRect(-r * .2, -1, r * 1.2, 2);
        } else if (this.kind === 'fork') {
            ctx.rotate(this.angle);
            ctx.strokeStyle = this.color; ctx.lineWidth = 2;
            ctx.beginPath(); ctx.moveTo(-8, 0); ctx.lineTo(7, 0); ctx.stroke();
            ctx.beginPath(); ctx.moveTo(4, -3); ctx.lineTo(9, -3); ctx.moveTo(4, 3); ctx.lineTo(9, 3); ctx.moveTo(4, -3); ctx.lineTo(4, 3); ctx.stroke();
        } else if (this.kind === 'rock') {
            ctx.rotate(this.angle);
            ctx.fillStyle = this.color; ctx.fillRect(-r, -r, r * 2, r * 2);
            ctx.fillStyle = this.color2; ctx.fillRect(-r, -r, r * 2, 3); ctx.fillRect(-r, -r, 3, r * 2);
        } else if (this.kind === 'drop') {
            ctx.fillStyle = this.color; ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = this.color2; ctx.fillRect(-1, -r + 1, 2, 2);
        } else {   // 'orb' y 'spore': esfera con halo
            ctx.globalAlpha = .3; ctx.fillStyle = this.color2;
            ctx.beginPath(); ctx.arc(0, 0, r * 1.8, 0, Math.PI * 2); ctx.fill();
            ctx.globalAlpha = 1; ctx.fillStyle = this.color;
            ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = '#ffffff'; ctx.globalAlpha = .7; ctx.fillRect(-1, -2, 2, 2);
        }
        ctx.restore();
    }
}

// ---- Zona de área ----------------------------------------------------------
// x, y = CENTRO. kind:
//   'blast' -> avisa (delay) y golpea UNA vez al estallar.
//   'cloud' -> tras el delay hace daño por tick (dps) y/o ralentiza mientras duration.
// targets: 'player' (por defecto) | 'creatures' (para guardianes: daña a criaturas hostiles).
export class AreaEffect extends Entity {
    constructor(x, y, o = {}) {
        super(x, y);
        this.radius = o.radius ?? 40;
        this.delay = o.delay ?? 0.6;
        this.duration = o.duration ?? 0;
        this.kind = o.kind ?? 'blast';
        this.damage = o.damage ?? 1;            // blast: daño único | cloud: daño por tick
        this.slow = o.slow ?? 0;
        this.slowTime = o.slowTime ?? 1.2;
        this.tick = o.tick ?? 0.5;
        this.color = o.color ?? '#ff5030';
        this.owner = o.owner ?? null;
        this.stage = o.stage ?? null;
        this.follow = o.follow ?? null;         // entidad a la que sigue (aura)
        this.targets = o.targets ?? 'player';
        this.t = 0; this.tickT = 0; this.fired = false; this.flash = 0; this.dead = false;
    }

    inside(c) {
        const dx = c.x - this.x, dy = c.y - this.y, r = this.radius + (this.targets === 'player' ? PLAYER_RADIUS * .6 : 8);
        return dx * dx + dy * dy <= r * r;
    }

    strike() {
        const st = this.stage;
        if (!st) return;
        if (this.targets === 'creatures') {
            for (const e of st.entities) {
                if (!e || !e.isCreature || e === this.owner || e.dead || !e.hostile) continue;
                if (this.inside({ x: e.x + e.size / 2, y: e.y + e.size / 2 })) e.takeDamage(this.damage, this.owner);
            }
        } else if (st.player && this.inside(playerCenter(st.player))) {
            hurtPlayer(st.player, this.damage, this.owner, { slow: this.slow, slowTime: this.slowTime });
        }
    }

    update(dt) {
        if (this.dead) return;
        this.t += dt;
        if (this.follow) { this.x = this.follow.x + this.follow.size / 2; this.y = this.follow.y + this.follow.size / 2; }
        if (this.kind === 'blast') {
            if (!this.fired && this.t >= this.delay) { this.fired = true; this.flash = .3; this.strike(); }
            if (this.fired) { this.flash -= dt; if (this.flash <= 0) this.kill(); }
            return;
        }
        // cloud
        if (this.t >= this.delay) {
            if (this.t >= this.delay + this.duration) { this.kill(); return; }
            this.fired = true;
            this.tickT -= dt;
            if (this.tickT <= 0) {
                this.tickT = this.tick;
                const st = this.stage, p = st && st.player;
                if (this.targets === 'player' && p && this.inside(playerCenter(p))) {
                    if (this.damage > 0) hurtPlayer(p, this.damage, this.owner, { slow: this.slow, slowTime: this.slowTime, invuln: 300 });
                    else if (this.slow) Status.apply(p, { slow: this.slow, duration: this.slowTime });
                } else if (this.targets === 'creatures') this.strike();
            }
        }
    }

    kill() {
        this.dead = true;
        removeLater(this.stage, this);
    }

    draw(ctx) {
        if (this.dead) return;
        const x = Math.round(this.x), y = Math.round(this.y);
        ctx.save();
        if (this.kind === 'blast') {
            if (!this.fired) {   // aviso: círculo que se llena hasta el golpe
                const k = Math.min(1, this.t / this.delay);
                ctx.globalAlpha = .18 + .18 * k; ctx.fillStyle = this.color;
                ctx.beginPath(); ctx.arc(x, y, this.radius * k, 0, Math.PI * 2); ctx.fill();
                ctx.globalAlpha = .8; ctx.strokeStyle = this.color; ctx.lineWidth = 2;
                ctx.beginPath(); ctx.arc(x, y, this.radius, 0, Math.PI * 2); ctx.stroke();
            } else {
                ctx.globalAlpha = Math.max(0, this.flash / .3) * .8; ctx.fillStyle = '#ffffff';
                ctx.beginPath(); ctx.arc(x, y, this.radius, 0, Math.PI * 2); ctx.fill();
                ctx.globalAlpha *= .8; ctx.strokeStyle = this.color; ctx.lineWidth = 3;
                ctx.beginPath(); ctx.arc(x, y, this.radius, 0, Math.PI * 2); ctx.stroke();
            }
        } else {
            const live = this.t >= this.delay;
            const fade = live ? Math.min(1, (this.delay + this.duration - this.t) / .6) : 0;
            ctx.globalAlpha = live ? .28 * Math.max(0, fade) : .12 + .1 * Math.sin(this.t * 10);
            ctx.fillStyle = this.color;
            ctx.beginPath(); ctx.arc(x, y, this.radius, 0, Math.PI * 2); ctx.fill();
            ctx.globalAlpha = (live ? .55 : .4) * Math.max(0, live ? fade : 1); ctx.strokeStyle = this.color; ctx.lineWidth = 1;
            ctx.setLineDash([4, 4]); ctx.lineDashOffset = -this.t * 12;
            ctx.beginPath(); ctx.arc(x, y, this.radius, 0, Math.PI * 2); ctx.stroke();
        }
        ctx.restore();
    }
}

// ---- Partícula decorativa --------------------------------------------------
export class Spark extends Entity {
    constructor(x, y, o = {}) {
        super(x, y);
        this.vx = o.vx ?? 0; this.vy = o.vy ?? 0; this.gravity = o.gravity ?? 0;
        this.life = o.life ?? .6; this.maxLife = this.life;
        this.size = o.size ?? 2; this.color = o.color ?? '#fff';
        this.shape = o.shape ?? 'square';       // 'square' | 'circle'
        this.stage = o.stage ?? null; this.dead = false;
    }

    update(dt) {
        if (this.dead) return;
        this.life -= dt;
        if (this.life <= 0) { this.dead = true; removeLater(this.stage, this); return; }
        this.vy += this.gravity * dt;
        this.x += this.vx * dt; this.y += this.vy * dt;
    }

    draw(ctx) {
        if (this.dead) return;
        ctx.save();
        ctx.globalAlpha = Math.max(0, this.life / this.maxLife);
        ctx.fillStyle = this.color;
        if (this.shape === 'circle') { ctx.beginPath(); ctx.arc(Math.round(this.x), Math.round(this.y), this.size, 0, Math.PI * 2); ctx.fill(); }
        else ctx.fillRect(Math.round(this.x - this.size / 2), Math.round(this.y - this.size / 2), this.size, this.size);
        ctx.restore();
    }
}
