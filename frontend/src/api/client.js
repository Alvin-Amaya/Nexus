// Cliente de la API REST de Nexus-backend.
// En desarrollo Vite redirige /api al backend (vite.config.js). Para otro origen
// define VITE_API_URL (por ejemplo http://localhost:3004/api).
const API_URL = (import.meta.env.VITE_API_URL || '/api').replace(/\/$/, '');
const TOKEN_KEY = 'nexus_token';

export class ApiError extends Error {
    constructor(status, message, details) {
        super(message);
        this.status = status;
        this.details = details;
    }
}

let unauthorizedHandler = null;
export function onUnauthorized(handler) { unauthorizedHandler = handler; }

export const session = {
    get token() { return localStorage.getItem(TOKEN_KEY); },
    set(token) { localStorage.setItem(TOKEN_KEY, token); },
    clear() { localStorage.removeItem(TOKEN_KEY); }
};

export async function request(method, path, body) {
    const headers = { 'Content-Type': 'application/json' };
    const token = session.token;
    if (token) headers.Authorization = `Bearer ${token}`;
    let response;
    try {
        response = await fetch(`${API_URL}${path}`, {
            method,
            headers,
            body: body === undefined ? undefined : JSON.stringify(body)
        });
    } catch (error) {
        throw new ApiError(0, 'No se pudo conectar con el servidor. Comprueba que el backend está en marcha.');
    }
    let payload = null;
    try { payload = await response.json(); } catch { payload = null; }
    if (!response.ok || (payload && payload.success === false)) {
        const message = payload?.errors?.length
            ? `${payload.message} ${payload.errors.map(e => e.path || e.param).filter(Boolean).join(', ')}`.trim()
            : (payload?.message || `Error ${response.status}`);
        if (response.status === 401 && token) {
            session.clear();
            unauthorizedHandler?.(message);
        }
        throw new ApiError(response.status, message, payload);
    }
    return payload ? payload.data : null;
}

export const api = {
    register: data => request('POST', '/auth/register', data),
    login: data => request('POST', '/auth/login', data),
    me: () => request('GET', '/players/me'),
    move: (tileX, tileY) => request('POST', '/players/me/move', { tileX, tileY }),
    history: (limit = 10) => request('GET', `/players/me/history?limit=${limit}`),
    maps: () => request('GET', '/world/maps'),
    activatePortal: id => request('POST', `/world/portals/${encodeURIComponent(id)}/activate`),
    explore: () => request('POST', '/exploration/explore'),
    encounterCreature: speciesCode => request('POST', '/exploration/encounters', { speciesCode }),
    encounter: id => request('GET', `/encounters/${id}`),
    escape: id => request('POST', `/encounters/${id}/escape`),
    capture: (id, itemCode) => request('POST', `/encounters/${id}/capture`, { itemCode }),
    startBattle: encounterId => request('POST', '/battles', { encounterId }),
    activeBattle: () => request('GET', '/battles/active'),
    // payload: { action, actorId, targetId?, itemCode? }. El servidor valida orden de turno y objetivos.
    battleAction: (id, payload) => request('POST', `/battles/${id}/actions`, payload),
    finalBoss: () => request('POST', '/exploration/final-boss'),
    setAvatar: skin => request('PATCH', '/players/me/avatar', { skin }),
    healCreature: id => request('POST', `/creatures/${id}/heal`),
    levelUp: id => request('POST', `/creatures/${id}/level-up`),
    catalog: () => request('GET', '/creatures/catalog'),
    collection: () => request('GET', '/creatures/collection'),
    setSquad: (id, active) => request('PATCH', `/creatures/${id}/squad`, { active }),
    rename: (id, nickname) => request('PATCH', `/creatures/${id}/nickname`, { nickname }),
    release: id => request('DELETE', `/creatures/${id}`),
    inventory: () => request('GET', '/inventory'),
    itemCatalog: () => request('GET', '/items/catalog'),
    useItem: (itemCode, creatureId, statuses) => request('POST', '/inventory/use', { itemCode, ...(creatureId ? { creatureId } : {}), ...(statuses?.length ? { statuses } : {}) }),
    discard: (itemCode, quantity = 1) => request('POST', '/inventory/discard', { itemCode, quantity }),
    buy: (itemCode, quantity = 1) => request('POST', '/inventory/buy', { itemCode, quantity }),
    heal: () => request('POST', '/healing/restore')
};
