import { loadAssets } from "./gameEngine.js";
import { loadTiledMap } from "./tiledLoader.js";

export function validateMapData(mapData, mapName = 'unknown') {
    if (!mapData || typeof mapData !== 'object') {
        throw new Error(`Map ${mapName} must be a JSON object`);
    }

    const { mapMatrix, background, elements = [] } = mapData;
    if (!Array.isArray(mapMatrix) || mapMatrix.length === 0) {
        throw new Error(`Map ${mapName} must contain a non-empty mapMatrix`);
    }

    const rowWidth = mapMatrix[0]?.length;
    if (!Number.isInteger(rowWidth) || rowWidth === 0 ||
        mapMatrix.some(row => !Array.isArray(row) || row.length !== rowWidth ||
            row.some(tile => !Number.isInteger(tile) || tile < 0))) {
        throw new Error(`Map ${mapName} must contain a rectangular matrix of non-negative integer tiles`);
    }

    if (typeof background !== 'string' || background.length === 0) {
        throw new Error(`Map ${mapName} must specify a background image`);
    }

    if (!Array.isArray(elements) || elements.some(element =>
        !element || typeof element !== 'object' ||
        typeof element.image !== 'string' || element.image.length === 0 ||
        !Number.isInteger(element.tileX) || element.tileX < 0 ||
        !Number.isInteger(element.tileY) || element.tileY < 0 ||
        (element.width !== undefined && (!Number.isInteger(element.width) || element.width <= 0)) ||
        (element.height !== undefined && (!Number.isInteger(element.height) || element.height <= 0)))) {
        throw new Error(`Map ${mapName} contains an invalid element`);
    }
    if (elements.some(element =>
        element.tileX + (element.width ?? 1) > rowWidth ||
        element.tileY + (element.height ?? 1) > mapMatrix.length)) {
        throw new Error(`Map ${mapName} contains an element outside its map bounds`);
    }

    return { ...mapData, elements };
}

// Mapa recibido del backend (GameMap + portales + criaturas de la zona).
// - format 'tiled': se carga el JSON original de Tiled desde `tiledUrl` y se usa la
//   matriz de colisión del backend (la misma que valida POST /players/me/move).
// - format 'matrix' (heredado): mapMatrix/background/elements como antes.
export function validateTiledRecord(record) {
    if (!record || typeof record !== 'object') throw new Error('Map record must be an object');
    if (typeof record.tiledUrl !== 'string' || record.tiledUrl.length === 0) {
        throw new Error(`Map ${record.id} must specify a tiledUrl`);
    }
    const matrix = record.mapMatrix;
    if (!Array.isArray(matrix) || matrix.length === 0 || !Array.isArray(matrix[0])) {
        throw new Error(`Map ${record.id} must contain a collision matrix`);
    }
}

export const mapLoader = {
    maps: new Map(),
    records: new Map(),

    async loadMapRecord(record) {
        // La clave incluye lo que cambia durante la partida (portales abiertos, jefes derrotados).
        const dyn = (record.portals || []).map(p => `${p.id}${p.locked ? 'L' : 'U'}`).join(',') + '|' + (record.bosses || []).map(b => b.code).join(',');
        const key = `${record.id}:${record.format}:${record.updatedAt ?? ''}:${dyn}`;
        if (mapLoader.records.has(key)) return mapLoader.records.get(key);

        const request = (async () => {
            if (record.format === 'tiled') {
                validateTiledRecord(record);
                const tiled = await loadTiledMap(record.tiledUrl, record.id);
                if (tiled.width !== record.mapMatrix[0].length || tiled.height !== record.mapMatrix.length) {
                    throw new Error(`Map ${record.id}: the Tiled size (${tiled.width}x${tiled.height}) does not match the backend collision matrix`);
                }
                return {
                    ...record,
                    tiled,
                    tileSize: tiled.tileSize,
                    mapMatrix: record.mapMatrix,
                    playerStart: record.playerStart || tiled.spawnTile,
                    elements: []
                };
            }
            const mapData = validateMapData(record, record.id);
            await loadAssets(mapData);
            return mapData;
        })().catch(error => {
            mapLoader.records.delete(key);
            throw error;
        });

        mapLoader.records.set(key, request);
        return request;
    },

    async loadMap(map) {
        if (mapLoader.maps.has(map)) return mapLoader.maps.get(map);

        const request = fetch(map)
            .then(response => {
                if (!response.ok) {
                    throw new Error(`Failed to load map ${map}: ${response.status} ${response.statusText}`);
                }
                return response.json();
            })
            .then(mapData => {
                validateMapData(mapData, map)
                return loadAssets(mapData).then(() => mapData);
            })
            .catch(error => {
                mapLoader.maps.delete(map);
                throw error;
            });

        mapLoader.maps.set(map, request);
        return request;
    }
};
