// Bartolomeo — erizo tímido. Pasea hasta que ve al jugador; entonces se enrosca
// (aviso), rueda como una bola de púas y queda mareado (momento para atacarlo).
// Variante: Bartolomeo Nevado (zona helada): rueda más lento pero enfría al tocar.
import { CreatureBase } from './CreatureBase.js';

export class Bartolomeo extends CreatureBase {
    static CONFIG = { id: 'bartolomeo', name: 'Bartolomeo', zone: 'pueblo', maxHp: 14, speed: 38, damage: 1, aggroRange: 120 };
    static PARAMS = { rollSpeed: 150, rollTime: 1.3, windup: 0.5, cooldown: 3, dizzy: 0.9 };

    think(dt) {
        const t = this.toPlayer(), P = this.params;
        switch (this.state) {
            case 'windup':
                this.halt(); this.face(t.dx, t.dy); this.pose(0.1);
                if (this.stateTime >= P.windup) {
                    this.setState('roll');
                    this.startDash(t.angle, P.rollSpeed, P.rollTime, () => this.setState('dizzy'));
                }
                break;
            case 'roll':
                this.pose(0.1);
                break;
            case 'dizzy':
                this.halt();
                if (this.stateTime >= P.dizzy) { this.timer('cd', P.cooldown); this.setState('idle'); }
                break;
            default:
                if (t.dist < this.aggroRange && this.ready('cd')) this.setState('windup');
                else this.wander(dt, 0.7, 80);
        }
    }

    contactActive() { return this.state === 'roll'; }
    modifyDamage(amount) { return this.state === 'roll' ? amount * 0.5 : amount; }
}

export const BARTOLOMEO_NEVADO = {
    id: 'bartolomeo_nevado', name: 'Bartolomeo Nevado', zone: 'hielo', maxHp: 16,
    params: { rollSpeed: 125, contactSlow: 0.6, cooldown: 3.4 }
};
