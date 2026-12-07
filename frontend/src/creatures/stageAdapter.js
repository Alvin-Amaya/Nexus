// Vista del Stage de Nexus-ui con la interfaz que esperan las criaturas de Nexus_Creatures.
// - Stage.isSolid de Nexus-ui recibe coordenadas de TILE; las criaturas consultan PÍXELES.
// - entities / player / mapData / tileSize se leen siempre del Stage real (getters), de
//   modo que las criaturas, proyectiles y efectos se añaden a la misma lista de entidades
//   que el motor actualiza y dibuja.
export function createCreatureStageView(stage) {
    return {
        get entities() { return stage.entities; },
        get player() { return stage.player; },
        get mapData() { return stage.mapData; },
        get tileSize() { return stage.tileSize; },
        get engineStage() { return stage; },
        isSolid(x, y) {
            const ts = stage.tileSize;
            return stage.isSolid(Math.floor(x / ts), Math.floor(y / ts));
        }
    };
}
