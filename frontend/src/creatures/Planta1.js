// Planta 1 — calabaza carnívora enraizada. No se mueve: muerde si te acercas
// (ralentiza con sus zarzas) y hace brotar zarzas bajo tus pies desde lejos.
import { CreatureBase } from './CreatureBase.js';
import { playerCenter } from './Effects.js';

export class Planta1 extends CreatureBase {
    static CONFIG = { id: 'planta1', name: 'Planta 1', zone: 'bosque', maxHp: 30, speed: 0, damage: 3, aggroRange: 110, knockResist: 1, contact: false };
    static PARAMS = { biteRange: 54, biteCd: 1.7, vineCd: 3.5 };

    think(dt) {
        const t = this.toPlayer(), P = this.params;
        this.halt();
        if (t.dist > this.aggroRange) return;
        this.face(t.dx, t.dy);
        if (t.dist < P.biteRange && this.ready('bite')) {
            this.timer('bite', P.biteCd); this.pose(0.5);
            this.blast(this.cx, this.cy, { radius: 34, delay: 0.35, damage: this.damage, slow: 0.5, slowTime: 1.5, color: '#6fa83a' });
        } else if (this.ready('vine') && this.ready('bite') && this.player) {
            this.timer('vine', P.vineCd); this.pose(0.4);
            const c = playerCenter(this.player);
            this.blast(c.x, c.y, { radius: 24, delay: 0.8, damage: 2, slow: 0.6, slowTime: 1.5, color: '#4d8a2a' });
        }
    }
}
