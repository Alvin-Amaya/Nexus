// Planta 2 — flor carnívora enraizada: torreta. Gira hacia el jugador y escupe
// ráfagas de ácido a distancia. Variante: Planta 2 Escarchada (hielo) lanza
// esquirlas que ralentizan.
import { CreatureBase } from './CreatureBase.js';

export class Planta2 extends CreatureBase {
    static CONFIG = { id: 'planta2', name: 'Planta 2', zone: 'bosque', maxHp: 16, speed: 0, damage: 1, aggroRange: 200, knockResist: 1, contact: false };
    static PARAMS = {
        burst: 2, gap: 0.25, rate: 2.2,
        proj: { kind: 'drop', color: '#c8d86a', color2: '#6a8a2a', radius: 4, speed: 120, life: 2 }
    };

    constructor(x, y, o) { super(x, y, o); this.queue = 0; }

    think(dt) {
        const t = this.toPlayer(), P = this.params;
        this.halt();
        if (t.dist > this.aggroRange) { this.queue = 0; return; }
        this.face(t.dx, t.dy);
        if (this.queue <= 0 && this.ready('fire')) { this.queue = P.burst; this.timer('fire', P.rate); }
        if (this.queue > 0 && this.ready('gap')) {
            this.queue--; this.timer('gap', P.gap); this.pose(0.25);
            this.shootAtPlayer({ ...P.proj, jitter: 0.08 });
        }
    }
}

export const PLANTA2_ESCARCHADA = {
    id: 'planta2_escarchada', name: 'Planta 2 Escarchada', zone: 'hielo', maxHp: 18,
    params: {
        burst: 3, gap: 0.2, rate: 2.8,
        proj: { kind: 'shard', color: '#e8faff', color2: '#4f9ee0', radius: 3, speed: 125, life: 2, slow: 0.5, slowTime: 1.5 }
    }
};
