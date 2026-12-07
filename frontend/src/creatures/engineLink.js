// ÚNICO punto de contacto entre las criaturas y el motor de Nexus.
//
// Integración en Nexus-ui: las criaturas heredan del `Entity` real del motor
// (src/gameEngine/gameEngine.js). El `Entity` de Nexus-ui recibe coordenadas de TILE
// (constructor(tileX, tileY, animator)), mientras que las criaturas trabajan en
// PÍXELES del mundo (constructor(x, y)). Este adaptador conserva el contrato que
// esperan las criaturas (x, y en px, update(dt), draw(ctx)) y añade `renderDepth`,
// que el Stage de Nexus-ui usa para ordenar el dibujado.
import { Entity as EngineEntity } from '../gameEngine/gameEngine.js';

export class Entity extends EngineEntity {
    constructor(x, y) {
        super(0, 0, null);
        this.x = x;
        this.y = y;
    }

    // Profundidad de dibujado (en filas de tile), calculada con la base de la huella.
    get renderDepth() {
        const ts = (this.stage && this.stage.tileSize) || 32;
        const base = this.size !== undefined ? this.y + this.size : this.y + (this.radius || 0);
        return base / ts;
    }

    // El constructor del motor asigna renderDepth; aquí se ignora (es calculado).
    set renderDepth(_value) {}

    update(dt) {}

    draw(ctx) {
        ctx.fillStyle = 'red';
        ctx.fillRect(this.x, this.y, 32, 32);
    }
}
