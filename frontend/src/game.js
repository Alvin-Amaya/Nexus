import { GameEngine, Stage } from './gameEngine/gameEngine.js';
import { mapLoader } from './gameEngine/loaders.js';
import { populateStage } from './creatures/nexusIntegration.js';

// gameState = respuesta de GET /api/players/me (jugador + mapa actual del backend).
export async function startGame(canvasId = 'gameCanvas', gameState, signal, hooks = {}) {
    if (signal?.aborted) return null;
    const mapData = await loadMapData(gameState);
    if (signal?.aborted) return null;
    const gameEngine = new GameEngine(canvasId, gameState);
    gameEngine.hooks = hooks;
    installStage(gameEngine, gameState, mapData);
    gameEngine.start();
    return gameEngine;
}

// Cambia de mapa sin recrear el motor (portales, Piedra de Retorno).
export async function changeMap(gameEngine, gameState) {
    const mapData = await loadMapData(gameState);
    gameEngine.gameState = gameState;
    installStage(gameEngine, gameState, mapData);
}

async function loadMapData(gameState) {
    const map = gameState.map;
    if (map && (map.format === 'tiled' || map.mapMatrix)) {
        return mapLoader.loadMapRecord(map);
    }
    // Compatibilidad con el formato anterior (currentMap.url con un JSON estático).
    return mapLoader.loadMap(gameState.currentMap.url);
}

function installStage(gameEngine, gameState, mapData) {
    const key = mapData.id ?? gameState.currentMap?.id ?? gameState.currentMap?.url;
    const stage = new Stage(mapData);
    gameEngine.addStage(key, stage);
    gameEngine.changeStage(key);
    stage.creatures = populateStage(stage, mapData.spawns, { bosses: mapData.bosses });
    gameEngine.hooks.onStageReady?.(stage);
    return stage;
}
