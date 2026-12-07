// Luminan — JEFE DEL SANTUARIO. Gato-vela cuya llama crece con cada fase.
//  Fase 1: abanico de bolas de fuego y charcos de cera que ralentizan.
//  Fase 2: anillos de fuego e invoca un Ignis Dorado.
//  Fase 3: explosión de cera ardiente y espiral infernal.
// Su llama ilumina el suelo (halo aditivo).
import { BossBase } from './BossBase.js';
import { rand } from './CreatureBase.js';
import { playerCenter } from './Effects.js';

const FIRE = { kind: 'orb', color: '#f08020', color2: '#d02020', radius: 5, speed: 135, life: 2.4 };

export class Luminan extends BossBase {
    static CONFIG = { id: 'luminan', name: 'Luminan', role: 'boss', zone: 'santuario', size: 48, maxHp: 260, speed: 42, damage: 2, aggroRange: 300, knockResist: 0.9, contact: false };

    cooldown() { return [2.4, 1.9, 1.4][this.phase - 1]; }

    behave(dt) {
        const t = this.toPlayer();
        this.face(t.dx, t.dy);
        if (t.dist < 80) this.walkAngle(t.angle + Math.PI, 0.8);
        else if (t.dist > 170) this.walkTo(this.player.x + 16, this.player.y + 16, 0.7);
        else this.walkAngle(t.angle + this.strafeDir * Math.PI / 2, 0.6);
    }

    chooseAttack() {
        const pools = [['flameBolt', 'waxDrip'], ['flameBolt', 'waxDrip', 'flameRing'], ['flameRing', 'meltBurst', 'inferno', 'flameBolt']];
        const pool = pools[this.phase - 1];
        return pool[Math.floor(Math.random() * pool.length)];
    }

    onPhase(n) {
        this.burst(24, { color: ['#ffd030', '#f08020'], speed: 110, life: 0.8 });
        this.ring(12, { ...FIRE, speed: 80 });
        if (this.countMinions() < 2) this.spawnMinion('ignis_dorado', this.cx + rand(-60, 60), this.cy + rand(50, 90));
    }

    flameBolt() {
        const n = 3 + (this.phase - 1) * 2;
        this.runScript([
            { t: 0, fn() { this.pose(0.6); } },
            { t: 0.5, fn() { this.fan(this.toPlayer().angle, n, 0.9, FIRE); } }
        ], 0.9);
    }

    waxDrip() {
        this.runScript([
            { t: 0, fn() { this.pose(0.5); } },
            { t: 0.4, fn() {
                if (!this.player) return;
                const c = playerCenter(this.player);
                for (let i = 0; i < 3; i++) {
                    const a = rand(0, Math.PI * 2), r = i === 0 ? 0 : rand(40, 80);
                    this.blast(c.x + Math.cos(a) * r, c.y + Math.sin(a) * r,
                        { kind: 'cloud', radius: 28, delay: 0.6, duration: 5, damage: 0, slow: 0.5, slowTime: 0.8, color: '#f3dc9c' });
                }
            } }
        ], 1.0);
    }

    flameRing() {
        this.runScript([
            { t: 0, fn() { this.pose(0.8); } },
            { t: 0.3, fn() { this.ring(12, { ...FIRE, speed: 95 }); } },
            { t: 0.9, fn() { this.ring(12, { ...FIRE, speed: 95 }, Math.PI / 12); } }
        ], 1.3);
    }

    meltBurst() {
        this.runScript([
            { t: 0, fn() { this.pose(1.2); this.blast(this.cx, this.cy, { radius: 90, delay: 0.9, damage: 3, color: '#ff7030' }); } },
            { t: 1.0, fn() { this.burst(30, { color: ['#ffd030', '#fff7e0'], speed: 130, life: 0.7 }); } }
        ], 1.4);
    }

    inferno() {
        const steps = [{ t: 0, fn() { this.pose(2.6); } }];
        for (let i = 0; i < 20; i++) {
            steps.push({ t: 0.3 + i * 0.1, fn() { this.shoot(i * 0.55, { ...FIRE, speed: 110 }); this.shoot(i * 0.55 + Math.PI, { ...FIRE, speed: 110 }); } });
        }
        this.runScript(steps, 2.7);
    }

    drawFx(ctx) {
        const { x, y, w } = this.spriteRect;
        const fx = x + w / 2 + (this.facing === 'left' ? -4 : 0), fy = y + 12;
        const rad = 48 * (1 + (this.phase - 1) * 0.3) * (0.92 + 0.08 * Math.sin(this.time * 13));
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        const g = ctx.createRadialGradient(fx, fy, 2, fx, fy, rad);
        g.addColorStop(0, 'rgba(255,190,80,.38)'); g.addColorStop(1, 'rgba(255,120,30,0)');
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(fx, fy, rad, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
    }

    postUpdate() {
        if (this.moving && Math.random() < 0.05) this.spark(this.cx + rand(-12, 12), this.cy + 14, { color: '#f3dc9c', vy: 12, life: 0.7, size: 2 });
    }
}
