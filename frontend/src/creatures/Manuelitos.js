// Manuelitos — golems de tierra con flor. Lentos y resistentes; si pisas su zona
// golpean el suelo (aviso circular y onda de choque).
//   Manuelitos         golem pardo del desierto/ruinas.
//   Manuelitos Nieve   el mismo modelo en roca blanca; su pisotón ralentiza (hielo).
//   Manuelitos Pilar   forma de pilar: centinela inmóvil que lanza piedras.
import { CreatureBase } from './CreatureBase.js';

export class Manuelitos extends CreatureBase {
    static CONFIG = { id: 'manuelitos', name: 'Manuelitos', zone: 'desierto', maxHp: 40, speed: 24, damage: 2, aggroRange: 110, knockResist: 0.8, contact: false };
    static PARAMS = { stompRange: 64, windup: 0.6, radius: 56, cooldown: 2.5, freeze: 0, patrol: 110, color: '#c9a070' };

    onState(s) {
        if (s !== 'windup') return;
        const P = this.params;
        this.blast(this.cx, this.cy, { radius: P.radius, delay: P.windup, damage: this.damage, slow: P.freeze, slowTime: 1.8, color: P.color });
    }

    think(dt) {
        const t = this.toPlayer(), P = this.params;
        if (this.state === 'windup') {
            this.halt(); this.face(t.dx, t.dy); this.pose(0.1);
            if (this.stateTime >= P.windup + 0.1) {
                this.burst(10, { color: P.color, speed: 60, life: 0.5, gravity: 120 });
                this.timer('stomp', P.cooldown); this.setState('idle');
            }
            return;
        }
        if (t.dist < P.stompRange && this.ready('stomp')) this.setState('windup');
        else if (t.dist < this.aggroRange) this.walkTo(this.player.x + 16, this.player.y + 16, 1);
        else this.wander(dt, 1, P.patrol);
    }
}

export const MANUELITOS_NIEVE = {
    id: 'manuelitos_nieve', name: 'Manuelitos Nieve', zone: 'hielo', maxHp: 36, damage: 2,
    params: { freeze: 0.5, color: '#9fe0ff' }
};

export class ManuelitosPilar extends CreatureBase {
    static CONFIG = { id: 'manuelitos_pilar', name: 'Manuelitos Pilar', zone: 'santuario', maxHp: 50, speed: 0, damage: 2, aggroRange: 200, knockResist: 1, contact: false };
    static PARAMS = { fireRate: 2.4, shoveRange: 48 };

    think(dt) {
        const t = this.toPlayer(), P = this.params;
        this.halt();
        if (t.dist > this.aggroRange) return;
        this.face(t.dx, t.dy);
        if (t.dist < P.shoveRange && this.ready('shove')) {
            this.timer('shove', 3); this.pose(0.5);
            this.blast(this.cx, this.cy, { radius: 52, delay: 0.5, damage: this.damage, color: '#c9a070' });
        } else if (this.ready('fire')) {
            this.timer('fire', P.fireRate); this.pose(0.4);
            this.shootAtPlayer({ kind: 'rock', color: '#9a6a3c', color2: '#c9a070', radius: 5, speed: 110, life: 2.4, spin: 6 });
        }
    }
}
