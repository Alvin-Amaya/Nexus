// Gatongo — colonia de gatos-seta. Tímidos: se alejan si te acercas demasiado y,
// a media distancia, sueltan una nube de esporas venenosas que daña y ralentiza.
import { CreatureBase } from './CreatureBase.js';

export class Gatongo extends CreatureBase {
    static CONFIG = { id: 'gatongo', name: 'Gatongo', zone: 'bosque', maxHp: 16, speed: 28, damage: 1, aggroRange: 120, contact: false };
    static PARAMS = { sporeRange: 110, cloudRadius: 50, cloudTime: 3, cooldown: 5, retreat: 48 };

    sporeCloud() {
        const P = this.params;
        this.timer('spore', P.cooldown);
        this.halt(); this.pose(0.8);
        this.blast(this.cx, this.cy, { kind: 'cloud', radius: P.cloudRadius, delay: 0.6, duration: P.cloudTime, damage: this.damage, tick: 0.6, slow: 0.8, color: '#c8d83a' });
        this.burst(10, { color: ['#c8d83a', '#f5a623'], speed: 30, life: 1, rise: 10, shape: 'circle' });
    }

    think(dt) {
        const t = this.toPlayer(), P = this.params;
        if (t.dist < P.retreat) { this.walkAngle(t.angle + Math.PI, 1.3); return; }
        if (t.dist < P.sporeRange && this.ready('spore')) { this.sporeCloud(); return; }
        if (this.poseTime > 0) { this.halt(); return; }
        this.wander(dt, 0.8, 70);
    }

    onHurt() { if (this.ready('spore')) this.sporeCloud(); }
}
