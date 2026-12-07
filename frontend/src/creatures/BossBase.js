// Base para jefes: tres fases según la vida (>66 %, >33 %, resto) y ataques
// definidos como "guiones": una lista de pasos con su instante (s) y una duración.
//
//   runScript([{ t: 0.5, fn() { ... } }, ...], duracionTotal)
//
// Mientras un guion corre, el jefe no se mueve por su cuenta (salvo dashes). Al acabar
// se aplica el enfriamiento de `cooldown()`. Las subclases implementan:
//   behave(dt)        movimiento entre ataques
//   chooseAttack()    nombre del método de ataque a usar (o null)
//   cooldown()        segundos entre ataques según self.phase
//   onPhase(n)        reacción al cambiar de fase
import { CreatureBase } from './CreatureBase.js';
import { emitCombatEvent } from './Effects.js';

export class BossBase extends CreatureBase {
    constructor(x, y, o) {
        super(x, y, o);
        this.script = null;
        this._phase = 1;
        this.timer('atk', 2);
        this.strafeDir = 1;
    }

    get phase() {
        const r = this.hp / this.maxHp;
        return r > 0.66 ? 1 : r > 0.33 ? 2 : 3;
    }

    runScript(steps, duration) {
        this.script = { t: 0, duration, steps: steps.map(s => ({ ...s, done: false })) };
    }

    // Hooks
    behave(dt) { this.halt(); }
    chooseAttack() { return null; }
    cooldown() { return 2; }
    onPhase(n) {}
    onScriptEnd() {}
    attackRange() { return this.aggroRange; }

    think(dt) {
        const ph = this.phase;
        if (ph !== this._phase) {
            this._phase = ph;
            emitCombatEvent('phase', { creature: this, phase: ph });
            this.onPhase(ph);
        }
        if (this.ready('strafe')) { this.strafeDir = Math.random() < 0.5 ? 1 : -1; this.timer('strafe', 2.5 + Math.random() * 2); }
        const s = this.script;
        if (s) {
            s.t += dt;
            for (const st of s.steps) if (!st.done && s.t >= st.t) { st.done = true; st.fn.call(this); }
            if (s.t >= s.duration) {
                this.script = null;
                this.timer('atk', this.cooldown());
                this.onScriptEnd();
            } else {
                if (!this.dash) this.halt();
                return;
            }
        }
        this.behave(dt);
        if (!this.script && this.ready('atk') && this.toPlayer().dist < this.attackRange()) {
            const name = this.chooseAttack();
            if (name && typeof this[name] === 'function') this[name]();
        }
    }

    onDeath() { this.script = null; this.invulnerable = false; }
}
