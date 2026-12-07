// Zenits — duende con tenedor. Pincha en cuerpo a cuerpo y se retira (golpea y huye);
// con poca vida escapa. Variante: Zenits Arenas (desierto) lanza el tenedor como
// un búmeran y mantiene la distancia.
import { CreatureBase } from './CreatureBase.js';

export class Zenits extends CreatureBase {
    static CONFIG = { id: 'zenits', name: 'Zenits', zone: 'pueblo', maxHp: 20, speed: 62, damage: 1, aggroRange: 140 };
    static PARAMS = { thrower: false, pokeRange: 44, pokeCd: 1.1, backoff: 0.5, fleeHp: 0.3, throwRange: 150, throwCd: 2.4 };

    think(dt) {
        const t = this.toPlayer(), P = this.params;
        if (this.dashing) return;
        if (this.state === 'retreat') {
            this.walkAngle(t.angle + Math.PI, 1);
            if (this.stateTime >= P.backoff) this.setState('idle');
            return;
        }
        if (this.hp / this.maxHp < P.fleeHp && t.dist < this.aggroRange * 1.3) { this.walkAngle(t.angle + Math.PI, 1.3); return; }
        if (P.thrower) {
            if (t.dist < 70) this.walkAngle(t.angle + Math.PI, 0.9);
            else if (t.dist < P.throwRange && this.ready('throw')) {
                this.halt(); this.face(t.dx, t.dy); this.pose(0.4); this.timer('throw', P.throwCd);
                this.shootAtPlayer({ kind: 'fork', color: '#d9c070', radius: 5, speed: 170, life: 1.6, spin: 14, boomerang: 0.7 });
            } else if (t.dist < this.aggroRange) this.walkTo(this.player.x + 16, this.player.y + 16, 0.8);
            else this.wander(dt, 0.6, 90);
            return;
        }
        if (t.dist < P.pokeRange + 10 && this.ready('poke')) {
            this.timer('poke', P.pokeCd); this.pose(0.3);
            this.startDash(t.angle, 240, 0.14, () => this.setState('retreat'));
        } else if (t.dist < this.aggroRange) this.walkTo(this.player.x + 16, this.player.y + 16, 1);
        else this.wander(dt, 0.6, 90);
    }

    contactActive() { return this.dashing && !this.params.thrower; }
}

export const ZENITS_ARENAS = {
    id: 'zenits_arenas', name: 'Zenits Arenas', zone: 'desierto', maxHp: 22, speed: 58,
    params: { thrower: true }
};
