// Fenrir — JEFE DEL DESIERTO. Guerrero-hormiga con dos cimitarras y escudo.
// Rodea al jugador con el escudo en alto (el daño frontal se reduce al 25 %).
//  Fase 1: combo de tres tajos y embestida de escudo.
//  Fase 2: torbellino de arena e invoca aliados del desierto.
//  Fase 3: se desvanece y reaparece a la espalda del jugador (duelRush).
import { BossBase } from './BossBase.js';
import { rand, pick } from './CreatureBase.js';
import { playerCenter } from './Effects.js';

const SAND = { kind: 'shard', color: '#e3c47f', color2: '#c9a35a', radius: 3, speed: 120, life: 2 };

export class Fenrir extends BossBase {
    static CONFIG = { id: 'fenrir', name: 'Fenrir', role: 'boss', zone: 'desierto', size: 48, maxHp: 340, speed: 74, damage: 3, aggroRange: 320, knockResist: 0.85, contact: false };

    cooldown() { return [1.8, 1.4, 1.0][this.phase - 1]; }

    behave(dt) {
        const t = this.toPlayer();
        this.face(t.dx, t.dy);
        if (t.dist > 130) this.walkTo(this.player.x + 16, this.player.y + 16, 0.9);
        else if (t.dist < 70) this.walkAngle(t.angle + Math.PI, 0.8);
        else this.walkAngle(t.angle + this.strafeDir * Math.PI / 2, 0.7);
    }

    chooseAttack() {
        const pools = [['slashCombo', 'shieldBash'], ['slashCombo', 'sandSpin', 'shieldBash', 'sandCall'], ['slashCombo', 'duelRush', 'sandSpin', 'duelRush']];
        return pick(pools[this.phase - 1]);
    }

    // Escudo: el daño que llega por el frente se reduce a una cuarta parte.
    get blocking() { return !this.script && !this.dead; }
    modifyDamage(amount, source) {
        if (!this.blocking || !source || source.x === undefined) return amount;
        const sx = source.x + (source.size || 32) / 2 - this.cx, sy = source.y + (source.size || 32) / 2 - this.cy;
        const [fx, fy] = this.facingVector();
        const cos = (sx * fx + sy * fy) / (Math.hypot(sx, sy) || 1);
        return cos > Math.cos(75 * Math.PI / 180) ? amount * 0.25 : amount;
    }

    onPhase() { this.burst(24, { color: ['#e3c47f', '#d9702a'], speed: 110, life: 0.8 }); this.ring(10, SAND); }
    onScriptEnd() { this.invulnerable = false; this.alpha = 1; }

    slashCombo() {
        const steps = [];
        for (let k = 0; k < 3; k++) {
            steps.push({ t: k * 0.6, fn() { this.halt(); this.pose(0.35); this.face(this.toPlayer().dx, this.toPlayer().dy); } });
            steps.push({ t: k * 0.6 + 0.3, fn() {
                const a = this.toPlayer().angle;
                this.startDash(a, 200, 0.2, () => this.blast(this.cx + Math.cos(a) * 26, this.cy + Math.sin(a) * 26, { radius: 40, delay: 0.02, damage: 2, color: '#e8e0c0' }));
            } });
        }
        this.runScript(steps, 1.9);
    }

    shieldBash() {
        this.runScript([
            { t: 0, fn() { this.pose(0.45); } },
            { t: 0.4, fn() {
                const a = this.toPlayer().angle;
                this.startDash(a, 230, 0.18, () => this.blast(this.cx + Math.cos(a) * 30, this.cy + Math.sin(a) * 30, { radius: 44, delay: 0.02, damage: 3, slow: 0.6, slowTime: 1, color: '#9a9aa0' }));
            } }
        ], 1.0);
    }

    sandSpin() {
        const steps = [{ t: 0, fn() { this.pose(1.8); } }];
        for (let i = 0; i < 7; i++) steps.push({ t: 0.2 + i * 0.2, fn() { this.ring(5, SAND, i * 0.4); } });
        this.runScript(steps, 1.8);
    }

    sandCall() {
        this.runScript([
            { t: 0.2, fn() { this.pose(0.6); } },
            { t: 0.7, fn() {
                for (let i = 0; i < 2; i++) if (this.countMinions() < 2) this.spawnMinion(pick(['zenits_arenas', 'gactus']), this.cx + rand(-80, 80), this.cy + rand(50, 100));
            } }
        ], 1.2);
    }

    duelRush() {
        this.runScript([
            { t: 0, fn() { this.invulnerable = true; this.alpha = 0.2; this.halt(); } },
            { t: 0.5, fn() {
                if (this.player) {
                    const c = playerCenter(this.player);
                    for (let i = 0; i < 8; i++) {
                        const a = rand(0, Math.PI * 2), nx = c.x + Math.cos(a) * 60 - this.size / 2, ny = c.y + Math.sin(a) * 60 - this.size / 2;
                        if (!this.blocked(nx, ny)) { this.x = nx; this.y = ny; break; }
                    }
                }
                this.invulnerable = false; this.alpha = 1;
                this.burst(12, { color: '#e3c47f', speed: 80, life: 0.5 });
            } },
            { t: 0.7, fn() { this.pose(0.3); } },
            { t: 0.85, fn() { this.blast(this.cx, this.cy, { radius: 54, delay: 0.15, damage: 3, color: '#e8e0c0' }); } }
        ], 1.3);
    }
}
