// Aurelio — ogro protector de la Aldea. NO es un enemigo: jamás daña al jugador
// (hostile = false, sin contacto) y no se le puede matar con ataques del jugador.
// Patrulla la aldea, saluda con globos de texto y, si una criatura hostil entra en
// su zona de guardia, la persigue y la aplasta con el garrote.
//   interact() -> devuelve la siguiente frase (para un sistema de diálogo propio).
import { CreatureBase } from './CreatureBase.js';

const LINES = [
    '¡Buen día, viajero!',
    'La aldea está a salvo mientras yo esté aquí.',
    'Cuidado con las criaturas del bosque.',
    'Si algo la amenaza, mi garrote responderá.'
];

export class Aurelio extends CreatureBase {
    static CONFIG = {
        id: 'aurelio', name: 'Aurelio', role: 'guardian', zone: 'pueblo', size: 40,
        maxHp: 200, speed: 56, damage: 6, aggroRange: 0, hostile: false, contact: false, knockResist: 0.9, hpBar: false
    };
    static PARAMS = { patrolRadius: 100, guardRadius: 260, slamRange: 50, windup: 0.45, cooldown: 1.6, greetRange: 72, greetCd: 15, lines: LINES };

    constructor(x, y, o) { super(x, y, o); this.lineIndex = 0; this.target = null; }

    findIntruder() {
        if (!this.stage) return null;
        const P = this.params;
        let best = null, bd = Infinity;
        for (const e of this.stage.entities) {
            if (!e || !e.isCreature || e === this || e.dead || !e.hostile) continue;
            if (Math.hypot(e.cx - this.home.x, e.cy - this.home.y) > P.guardRadius) continue;
            const d = Math.hypot(e.cx - this.cx, e.cy - this.cy);
            if (d < bd) { bd = d; best = e; }
        }
        return best;
    }

    interact() {
        const line = this.params.lines[this.lineIndex++ % this.params.lines.length];
        this.say(line, 3.5);
        return line;
    }

    onState(s) {
        if (s !== 'slam' || !this.target) return;
        this.blast(this.target.cx, this.target.cy, { radius: 44, delay: this.params.windup, damage: this.damage, targets: 'creatures', color: '#ffd060' });
    }

    think(dt) {
        const P = this.params, t = this.toPlayer();
        if (this.state === 'slam') {
            this.halt(); this.pose(0.1);
            if (this.target) this.face(this.target.cx - this.cx, this.target.cy - this.cy);
            if (this.stateTime >= P.windup + 0.15) {
                this.burst(10, { color: '#ffd060', speed: 70, life: 0.4 });
                this.timer('slam', P.cooldown); this.setState('idle');
            }
            return;
        }
        const intruder = this.findIntruder();
        if (intruder) {
            this.target = intruder;
            if (this.ready('shout')) { this.timer('shout', 6); this.say('¡Fuera de la aldea!', 2.5); }
            const d = Math.hypot(intruder.cx - this.cx, intruder.cy - this.cy);
            if (d < P.slamRange && this.ready('slam')) this.setState('slam');
            else this.walkTo(intruder.cx, intruder.cy, 1.4);
            return;
        }
        if (t.dist < P.greetRange) {
            this.halt(); this.face(t.dx, t.dy);
            if (this.ready('greet')) { this.timer('greet', P.greetCd); this.interact(); }
            return;
        }
        this.wander(dt, 0.5, P.patrolRadius, [1.5, 3.5]);
    }

    // El protector es invulnerable al jugador; solo las criaturas hostiles pueden herirlo.
    modifyDamage(amount, source) { return source && source.isCreature && source.hostile ? amount : 0; }
}
