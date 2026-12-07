// Ámbar — JEFE DE LA ZONA HELADA. Tortuga blanca con astas y símbolos azules.
// Muy lenta y casi inamovible; su aura de escarcha ralentiza a quien se acerca.
//  Fase 1: abanico de esquirlas y nova de hielo.
//  Fase 2: se encierra en el caparazón (invulnerable) y estalla en esquirlas.
//  Fase 3: ventisca (columnas de hielo que caen alrededor del jugador).
import { BossBase } from './BossBase.js';
import { AreaEffect, playerCenter } from './Effects.js';
import { rand, pick } from './CreatureBase.js';

const SHARD = { kind: 'shard', color: '#bfe9ff', color2: '#38c8ff', radius: 4, speed: 150, life: 2.2, slow: 0.6, slowTime: 1.5 };

export class Ambar extends BossBase {
    static CONFIG = { id: 'ambar', name: 'Ámbar', role: 'boss', zone: 'hielo', size: 64, maxHp: 400, speed: 28, damage: 3, aggroRange: 320, knockResist: 1, contact: false };

    constructor(x, y, o) { super(x, y, o); this.aura = null; }

    cooldown() { return [2.8, 2.3, 1.8][this.phase - 1]; }

    behave(dt) {
        const t = this.toPlayer();
        this.face(t.dx, t.dy);
        if (t.dist > 110) this.walkTo(this.player.x + 16, this.player.y + 16, 1);
        else this.halt();
    }

    chooseAttack() {
        const pools = [['shardFan', 'frostNova'], ['shardFan', 'frostNova', 'shellGuard'], ['shardFan', 'shellGuard', 'blizzard', 'frostNova']];
        return pick(pools[this.phase - 1]);
    }

    postUpdate() {
        if (!this.aura && this.stage) {
            this.aura = this.emit(new AreaEffect(this.cx, this.cy, {
                kind: 'cloud', radius: 90, delay: 0, duration: 1e9, damage: 0, slow: 0.65, slowTime: 0.4,
                tick: 0.2, color: '#7ac8ff', follow: this, owner: this
            }));
        }
        if (this.aura) this.aura.radius = 90 + (this.phase - 1) * 20;
    }

    onPhase() { this.burst(24, { color: ['#bfe9ff', '#ffffff'], speed: 100, life: 0.8 }); this.ring(12, SHARD); }
    onDeath() { super.onDeath(); if (this.aura) this.aura.kill(); }
    onScriptEnd() { this.invulnerable = false; }

    shardFan() {
        const n = 5 + (this.phase - 1) * 2;
        this.runScript([
            { t: 0, fn() { this.pose(0.6); } },
            { t: 0.5, fn() { this.fan(this.toPlayer().angle, n, 0.9, SHARD); } },
            { t: 1.1, fn() { this.fan(this.toPlayer().angle, n, 1.2, SHARD); } }
        ], 1.5);
    }

    frostNova() {
        this.runScript([
            { t: 0, fn() { this.pose(1.0); this.blast(this.cx, this.cy, { radius: 96, delay: 0.9, damage: 3, slow: 0.5, slowTime: 1.5, color: '#7ac8ff' }); } }
        ], 1.4);
    }

    shellGuard() {
        this.runScript([
            { t: 0, fn() { this.invulnerable = true; this.pose(2.4); } },
            { t: 1.2, fn() { this.ring(16, SHARD); } },
            { t: 2.2, fn() { this.ring(16, SHARD, Math.PI / 16); this.invulnerable = false; } }
        ], 2.6);
    }

    blizzard() {
        const steps = [{ t: 0, fn() { this.pose(3); } }];
        for (let i = 0; i < 8; i++) {
            steps.push({ t: 0.2 + i * 0.35, fn() {
                if (!this.player) return;
                const c = playerCenter(this.player);
                this.blast(c.x + rand(-40, 40), c.y + rand(-40, 40), { radius: 34, delay: 0.9, damage: 2, color: '#aee2ff' });
            } });
        }
        this.runScript(steps, 3.4);
    }
}
