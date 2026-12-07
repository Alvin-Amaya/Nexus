// Tizón — gigante de piedra cubierto de musgo. Lento e imponente: avanza hacia el
// jugador y, al tenerlo cerca, alza los puños y golpea (aviso + onda de 64 px).
// El musgo lo regenera si pasa un rato sin recibir daño.
import { CreatureBase } from './CreatureBase.js';

export class Tizon extends CreatureBase {
    static CONFIG = { id: 'tizon', name: 'Tizón', zone: 'bosque', size: 48, maxHp: 90, speed: 30, damage: 3, aggroRange: 150, knockResist: 0.9, contact: false };
    static PARAMS = { slamRange: 62, windup: 0.8, radius: 64, cooldown: 3, regen: 1.2, regenDelay: 4 };

    constructor(x, y, o) { super(x, y, o); this.lastHurt = -99; }

    onState(s) {
        if (s !== 'windup') return;
        const t = this.toPlayer(), P = this.params;
        this.blast(this.cx + t.nx * 30, this.cy + t.ny * 30, { radius: P.radius, delay: P.windup, damage: this.damage, color: '#9a9a94' });
    }

    think(dt) {
        const t = this.toPlayer(), P = this.params;
        if (this.state === 'windup') {
            this.halt(); this.pose(0.1);
            if (this.stateTime >= P.windup + 0.1) {
                this.burst(14, { color: ['#9a9a94', '#7ac43a'], speed: 80, life: 0.6, gravity: 140 });
                this.timer('slam', P.cooldown); this.setState('idle');
            }
            return;
        }
        if (t.dist < P.slamRange && this.ready('slam')) { this.face(t.dx, t.dy); this.setState('windup'); }
        else if (t.dist < this.aggroRange) this.walkTo(this.player.x + 16, this.player.y + 16, 1);
        else this.wander(dt, 0.8, 100);
    }

    onHurt() { this.lastHurt = this.time; }

    postUpdate(dt) {
        if (this.time - this.lastHurt > this.params.regenDelay && this.hp < this.maxHp) {
            this.heal(this.params.regen * dt);
            if (Math.random() < dt * 3) this.spark(this.cx + (Math.random() - 0.5) * 36, this.cy - 10, { color: '#7ac43a', vy: -14, life: 0.8, size: 2 });
        }
    }
}
