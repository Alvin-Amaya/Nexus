// Producto 666 — mariposa esquelética. Vuela (ignora paredes y obstáculos),
// merodea, da vueltas alrededor del jugador, avisa con un temblor y se lanza en picado.
import { CreatureBase, rand } from './CreatureBase.js';

export class Producto666 extends CreatureBase {
    static CONFIG = { id: 'producto666', name: 'Producto 666', zone: 'desierto', maxHp: 12, speed: 75, damage: 1, aggroRange: 160, flying: true, altitude: 14, hitRadius: 12, knockResist: 0.3 };
    static PARAMS = { circleR: 90, telegraph: 0.45, diveSpeed: 240, diveTime: 0.55, retreat: 1 };

    constructor(x, y, o) { super(x, y, o); this.theta = 0; this.dir = 1; this.circleT = 0; }

    think(dt) {
        const t = this.toPlayer(), P = this.params;
        switch (this.state) {
            case 'circle': {
                this.theta += this.dir * dt * (this.speed / P.circleR) * 1.3;
                const px = this.player.x + 16, py = this.player.y + 16;
                this.walkTo(px + Math.cos(this.theta) * P.circleR, py + Math.sin(this.theta) * P.circleR, 1.7);
                this.face(t.dx, t.dy);
                if (this.stateTime >= this.circleT) this.setState('tele');
                break;
            }
            case 'tele':
                this.halt(); this.face(t.dx, t.dy); this.pose(0.1);
                if (this.stateTime >= P.telegraph) {
                    this.setState('dive');
                    this.startDash(t.angle, P.diveSpeed, P.diveTime, () => this.setState('retreat'), false);
                }
                break;
            case 'dive': this.pose(0.1); break;
            case 'retreat':
                this.walkAngle(t.angle + Math.PI, 1.2);
                if (this.stateTime >= P.retreat) this.setState(t.dist < this.aggroRange ? 'circle' : 'idle');
                break;
            default:
                this.wander(dt, 0.8, 140);
                if (t.dist < this.aggroRange) this.setState('circle');
        }
    }

    onState(s) {
        if (s === 'circle') {
            this.circleT = rand(1.5, 2.5); this.dir = Math.random() < 0.5 ? 1 : -1;
            const t = this.toPlayer(); this.theta = Math.atan2(-t.dy, -t.dx);
        }
    }

    postUpdate() {
        const base = this.config.altitude;
        this.z = (this.state === 'dive' ? 6 : base) + Math.sin(this.time * 5) * 2;
    }

    contactActive() { return this.state === 'dive'; }
}
