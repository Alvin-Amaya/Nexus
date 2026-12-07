// Vórtice — golem de troncos. Se prepara, gira como una peonza persiguiendo al
// jugador en espiral (daño por contacto) y acaba mareado: ahí recibe más daño.
import { CreatureBase, clamp } from './CreatureBase.js';

export class Vortice extends CreatureBase {
    static CONFIG = { id: 'vortice', name: 'Vórtice', zone: 'bosque', size: 40, maxHp: 40, speed: 45, damage: 2, aggroRange: 140, knockResist: 0.5 };
    static PARAMS = { windup: 0.5, spinTime: 2.2, spinSpeed: 110, dizzy: 1.3, cooldown: 3, turn: 2.4 };

    onState(s) { if (s === 'spin') this.spinAngle = this.toPlayer().angle; }

    think(dt) {
        const t = this.toPlayer(), P = this.params;
        switch (this.state) {
            case 'windup':
                this.halt(); this.pose(0.1); this.face(t.dx, t.dy);
                if (this.stateTime >= P.windup) this.setState('spin');
                break;
            case 'spin': {
                this.pose(0.1);
                let diff = t.angle - this.spinAngle;
                diff = Math.atan2(Math.sin(diff), Math.cos(diff));
                this.spinAngle += clamp(diff, -P.turn * dt, P.turn * dt) + Math.sin(this.time * 6) * 1.4 * dt;
                this.walkAngle(this.spinAngle, P.spinSpeed / this.speed);
                if (Math.random() < dt * 14) this.spark(this.cx, this.cy + 10, { color: '#c8e83a', vx: (Math.random() - 0.5) * 50, vy: -20, life: 0.5, size: 2 });
                if (this.stateTime >= P.spinTime) this.setState('dizzy');
                break;
            }
            case 'dizzy':
                this.halt();
                if (this.stateTime >= P.dizzy) { this.timer('cd', P.cooldown); this.setState('idle'); }
                break;
            default:
                if (t.dist < this.aggroRange && this.ready('cd')) this.setState('windup');
                else this.wander(dt, 0.8, 90);
        }
    }

    contactActive() { return this.state === 'spin'; }
    modifyDamage(amount) { return this.state === 'dizzy' ? amount * 1.5 : amount; }
}
