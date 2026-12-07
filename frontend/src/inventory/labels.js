// Etiquetas de Nexus_Inventory (copiadas de systems/HealthEntity.js, EffectManager.js y
// CaptureSystem.js) para describir los efectos de los objetos en la GUI de Nexus-ui.
// La lógica de inventario vive en el backend; aquí solo se conservan los textos.
export const STATUSES = {
    poison: { label: 'Veneno' },
    burn: { label: 'Quemadura' },
    freeze: { label: 'Congelación' },
    slow: { label: 'Ralentizado' }      // lo provocan las criaturas de Nexus (Status.apply)
};
export const statusLabel = id => (STATUSES[id] ? STATUSES[id].label : id);
export const BUFF_LABELS = { speed: 'Velocidad', damageTaken: 'Daño recibido', captureBonus: 'Captura' };
export const TYPE_LABELS = { planta: 'Planta', hongo: 'Hongo', roca: 'Roca', hielo: 'Hielo', fuego: 'Fuego', luz: 'Luz', espectro: 'Espectro',
    insecto: 'Insecto', bestia: 'Bestia', anfibio: 'Anfibio', duende: 'Duende', madera: 'Madera' };
