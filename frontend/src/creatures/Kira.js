// Kira — seta rosada y amable... de lejos. Pasea, se detiene a media distancia y
// lanza un abanico de esporas lentas que ralentizan. Si te acercas retrocede.
// Variante: Kira Escarcha (zona helada) dispara cinco esquirlas de hielo.
import { CreatureBase } from './CreatureBase.js';

export class Kira extends CreatureBase {
    static CONFIG = { id: 'kira', name: 'Kira', zone: 'bosque', maxHp: 16, speed: 34, damage: 1, aggroRange: 180, contact: false };
    static PARAMS = {
        shots: 3, spread: 0.5, rate: 2.3, range: 180, keep: 70,
        proj: { kind: 'spore', color: '#e87fb0', color2: '#f4b6d2', radius: 4, speed: 90, life: 2, slow: 0.8, slowTime: 1.2 }
    };

    think(dt) {
        const t = this.toPlayer(), P = this.params;
        if (t.dist < P.keep) { this.walkAngle(t.angle + Math.PI, 0.9); return; }
        if (t.dist < P.range) {
            this.halt(); this.face(t.dx, t.dy);
            if (this.ready('shoot')) {
                this.timer('shoot', P.rate); this.pose(0.5);
                this.fan(t.angle, P.shots, P.spread, P.proj);
            }
            return;
        }
        this.wander(dt, 0.6, 90);
    }
}

export const KIRA_ESCARCHA = {
    id: 'kira_escarcha', name: 'Kira Escarcha', zone: 'hielo', maxHp: 18, speed: 30,
    params: {
        shots: 5, spread: 0.9, rate: 2.7, range: 190,
        proj: { kind: 'shard', color: '#bfdcf6', color2: '#6fa8e8', radius: 3, speed: 120, life: 2, slow: 0.6, slowTime: 1.5 }
    }
};
