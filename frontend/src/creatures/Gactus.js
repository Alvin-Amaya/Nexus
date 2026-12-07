// Gactus — gato-cactus emboscador. Se queda quieto hasta que el jugador pasa cerca,
// salta sobre él, queda expuesto un momento y luego lo persigue o vuelve a esconderse.
// Al herirlo suelta un anillo de espinas.
import { CreatureBase } from './CreatureBase.js';

export class Gactus extends CreatureBase {
    static CONFIG = { id: 'gactus', name: 'Gactus', zone: 'desierto', maxHp: 18, speed: 55, damage: 2, aggroRange: 110 };
    static PARAMS = { ambush: 72, windup: 0.35, pounceSpeed: 230, pounceTime: 0.35, recover: 1, cooldown: 2.2, thorns: 8 };

    think(dt) {
        const t = this.toPlayer(), P = this.params;
        switch (this.state) {
            case 'windup':
                this.halt(); this.face(t.dx, t.dy); this.pose(0.1);
                if (this.stateTime >= P.windup) {
                    this.setState('pounce');
                    this.startDash(t.angle, P.pounceSpeed, P.pounceTime, () => this.setState('recover'));
                }
                break;
            case 'pounce': this.pose(0.1); break;
            case 'recover':
                this.halt();
                if (this.stateTime >= P.recover) { this.timer('cd', P.cooldown); this.setState(t.dist < this.aggroRange * 1.4 ? 'chase' : 'idle'); }
                break;
            case 'chase':
                this.walkTo(this.player ? this.player.x + 16 : this.cx, this.player ? this.player.y + 16 : this.cy, 1);
                if (t.dist < P.ambush && this.ready('cd')) this.setState('windup');
                else if (t.dist > this.aggroRange * 1.6) this.setState('idle');
                break;
            default: // camuflado
                if (t.dist < P.ambush && this.ready('cd')) this.setState('windup');
                else if (Math.hypot(this.home.x - this.cx, this.home.y - this.cy) > 24) this.walkTo(this.home.x, this.home.y, 0.6);
                else this.halt();
        }
    }

    contactActive() { return this.state === 'pounce'; }

    onHurt() {
        if (!this.ready('thornCd')) return;
        this.timer('thornCd', 2);
        this.ring(this.params.thorns, { kind: 'shard', color: '#f2f0b0', color2: '#7fae3d', radius: 3, speed: 110, life: 0.5, damage: 1 }, Math.random());
    }
}
