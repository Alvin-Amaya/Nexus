// Ignis — bolita de musgo con flores. Se mueve a saltitos. Tres comportamientos
// según la variante (parámetro `mode`):
//   'timid'  (Ignis)         huye del jugador; acorralado, embiste una vez.
//   'sniper' (Ignis Violeta) mantiene la distancia y dispara polen violeta.
//   'darter' (Ignis Dorado)  rodea al jugador y se lanza a mordisquear.
import { CreatureBase, rand } from './CreatureBase.js';

export class Ignis extends CreatureBase {
    static CONFIG = { id: 'ignis', name: 'Ignis', zone: 'bosque', maxHp: 10, speed: 85, damage: 1, aggroRange: 110 };
    static PARAMS = { mode: 'timid', hopOn: 0.22, hopOff: 0.14, fleeRange: 100, flowers: ['#4f6fe0', '#e04f8a', '#ffffff'] };

    constructor(x, y, o) { super(x, y, o); this.hopT = rand(0, 1); this.wasOn = false; this.hopAngle = 0; this.cornered = 0; this.pressure = 0; }

    hopAngleFor(t) {
        const P = this.params, away = t.angle + Math.PI;
        if (P.mode === 'sniper') {
            if (t.dist < 90) return away + rand(-0.5, 0.5);
            if (t.dist > 170) return t.angle + rand(-0.4, 0.4);
            return t.angle + (Math.random() < 0.5 ? 1 : -1) * Math.PI / 2;
        }
        if (P.mode === 'darter') {
            if (t.dist < this.aggroRange) return t.angle + (this.orbitDir ?? 1) * (Math.PI / 2 + (t.dist < 60 ? 0.6 : -0.3));
            return Math.random() * Math.PI * 2;
        }
        return t.dist < P.fleeRange ? away + rand(-0.6, 0.6) : Math.random() * Math.PI * 2;
    }

    think(dt) {
        const t = this.toPlayer(), P = this.params;
        if (this.dashing) return;
        if (P.mode === 'darter' && this.orbitDir === undefined) this.orbitDir = Math.random() < 0.5 ? 1 : -1;

        // Agobio: si el jugador lo mantiene pegado demasiado tiempo cuenta como estar acorralado.
        this.pressure = t.dist < 45 ? this.pressure + dt : Math.max(0, this.pressure - dt);
        if (P.mode === 'timid' && t.dist < 70 && (this.cornered > 2 || this.pressure > 1.2) && this.ready('headbutt')) {
            this.cornered = 0; this.pressure = 0; this.timer('headbutt', 3); this.pose(0.3);
            this.startDash(t.angle, 190, 0.25);
            return;
        }
        if (P.mode === 'darter' && t.dist < 110 && this.ready('dart')) {
            this.timer('dart', 2.2); this.pose(0.3); this.orbitDir = -this.orbitDir;
            this.startDash(t.angle, 210, 0.25);
            return;
        }
        if (P.mode === 'sniper' && t.dist < 200 && t.dist > 60 && this.ready('shoot')) {
            this.timer('shoot', 2.5); this.pose(0.4); this.face(t.dx, t.dy);
            this.shootAtPlayer({ kind: 'spore', color: P.flowers[0], color2: '#e8c8ff', radius: 4, speed: 95, life: 2.2, slow: 0.8, slowTime: 1.2 });
        }
        if (t.dist >= P.fleeRange) this.cornered = 0;

        this.hopT += dt;
        const on = (this.hopT % (P.hopOn + P.hopOff)) < P.hopOn;
        if (on && !this.wasOn) {
            this.hopAngle = this.hopAngleFor(t);
            this.burst(2, { color: P.flowers, speed: 18, life: 0.7, gravity: 30, shape: 'circle', size: 1 });
        }
        this.wasOn = on;
        if (on && (t.dist < this.aggroRange * 1.5 || Math.random() < 0.02 || this.moving)) {
            this.walkAngle(this.hopAngle, 1);
            if (this.bumped && P.mode === 'timid' && t.dist < P.fleeRange) this.cornered += 0.2;
        } else this.halt();
    }

    contactActive() { return this.dashing; }
}

const FLOWER_KEYS = { violeta: ['#9b59d6'], dorado: ['#f4d03f', '#f4b030', '#fff2a0'] };
export const IGNIS_VIOLETA = {
    id: 'ignis_violeta', name: 'Ignis Violeta', zone: 'bosque', maxHp: 12, speed: 70,
    params: { mode: 'sniper', flowers: FLOWER_KEYS.violeta }
};
export const IGNIS_DORADO = {
    id: 'ignis_dorado', name: 'Ignis Dorado', zone: 'santuario', maxHp: 10, speed: 115, damage: 1,
    params: { mode: 'darter', hopOn: 0.3, hopOff: 0.08, flowers: FLOWER_KEYS.dorado }
};
