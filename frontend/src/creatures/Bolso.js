// Bolso — JEFE DEL BOSQUE. Rana con sombrero de seta y botas de tacón: presumida,
// se planta con las manos en la cintura y ataca saltando.
//  Fase 1: salto con onda de choque y nubes de esporas.
//  Fase 2: pisotones en línea e invoca Kira / Gatongo.
//  Fase 3: berrinche (doble anillo de esporas) y saltos más rápidos.
import { BossBase } from './BossBase.js';
import { rand, pick } from './CreatureBase.js';

const SPORE = { kind: 'spore', color: '#8fb85a', color2: '#d9e89a', radius: 5, speed: 90, life: 2.4, slow: 0.8 };

export class Bolso extends BossBase {
    static CONFIG = { id: 'bolso', name: 'Bolso', role: 'boss', zone: 'bosque', size: 48, maxHp: 300, speed: 48, damage: 2, aggroRange: 300, knockResist: 0.9, contact: false };

    constructor(x, y, o) { super(x, y, o); this.jumpT = -1; }

    cooldown() { return [2.2, 1.7, 1.3][this.phase - 1]; }

    behave(dt) {
        const t = this.toPlayer();
        this.face(t.dx, t.dy);
        if (t.dist > 200) this.walkTo(this.player.x + 16, this.player.y + 16, 0.6);
        else if (t.dist < 70) this.walkAngle(t.angle + Math.PI, 0.6);
        else this.halt();           // manos en la cintura
    }

    chooseAttack() {
        const pools = [['hop', 'sporeCloud'], ['hop', 'sporeCloud', 'bootStomp', 'summon'], ['hop', 'tantrum', 'bootStomp', 'sporeCloud']];
        return pick(pools[this.phase - 1]);
    }

    onPhase() {
        this.burst(20, { color: ['#d9453a', '#f2dcc0'], speed: 90, life: 0.8 });
        this.ring(10, SPORE);
    }

    hop() {
        const air = 0.55;
        this.runScript([
            { t: 0, fn() { this.pose(0.55); } },
            { t: 0.5, fn() {
                const t = this.toPlayer();
                this.jumpT = 0;
                this.startDash(t.angle, Math.min(t.dist / air, 260), air, () => {
                    this.jumpT = -1; this.z = 0;
                    this.blast(this.cx, this.cy, { radius: 58, delay: 0, damage: 3, color: '#8fb85a' });
                    this.burst(14, { color: ['#8fb85a', '#6f9a3f'], speed: 90, life: 0.5, gravity: 100 });
                });
            } }
        ], 1.4);
    }

    sporeCloud() {
        this.runScript([
            { t: 0, fn() { this.pose(0.6); } },
            { t: 0.3, fn() {
                for (let i = 0; i < 3; i++) {
                    const a = rand(0, Math.PI * 2), r = rand(40, 100);
                    this.blast(this.cx + Math.cos(a) * r, this.cy + Math.sin(a) * r, { kind: 'cloud', radius: 40, delay: 0.7, duration: 4, damage: 1, tick: 0.6, slow: 0.8, color: '#8fb85a' });
                }
                this.burst(12, { color: ['#d9e89a', '#8fb85a'], speed: 40, life: 1, rise: 20, shape: 'circle' });
            } }
        ], 1.2);
    }

    bootStomp() {
        let a = 0;
        const steps = [{ t: 0, fn() { a = this.toPlayer().angle; } }];
        for (let i = 0; i < 3; i++) {
            steps.push({ t: 0.4 + i * 0.35, fn() {
                this.pose(0.3);
                this.blast(this.cx + Math.cos(a) * 36 * (i + 1), this.cy + Math.sin(a) * 36 * (i + 1), { radius: 34, delay: 0.3, damage: 2, color: '#f0a820' });
            } });
        }
        this.runScript(steps, 1.8);
    }

    summon() {
        this.runScript([
            { t: 0.2, fn() { this.pose(0.6); } },
            { t: 0.6, fn() {
                for (let i = 0; i < 2; i++) if (this.countMinions() < 3) this.spawnMinion(pick(['kira', 'gatongo']), this.cx + rand(-70, 70), this.cy + rand(50, 100));
            } }
        ], 1.2);
    }

    tantrum() {
        this.runScript([
            { t: 0, fn() { this.pose(1.4); } },
            { t: 0.8, fn() { this.ring(14, SPORE); } },
            { t: 1.1, fn() { this.ring(14, SPORE, Math.PI / 14); } }
        ], 1.8);
    }

    postUpdate() {
        if (this.jumpT >= 0 && this.dash) {
            this.jumpT += 1 / 60;
            this.z = Math.sin(Math.min(1, this.jumpT / 0.55) * Math.PI) * 30;
        }
    }
}
