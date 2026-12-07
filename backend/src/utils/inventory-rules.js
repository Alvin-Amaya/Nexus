// Reglas de almacenamiento y potenciadores del inventario (adaptadas de Nexus_Inventory:
// Inventory.js y EffectManager.js) para usarlas desde los servicios existentes.
const { Op } = require('sequelize');
const { Inventory, Item } = require('../models');

// Nexus_Inventory: capacityPerCategory = 40 tipos de objeto distintos por categoría.
const CATEGORY_CAPACITY = 40;

// Añade `quantity` unidades respetando stackMax y la capacidad por categoría.
// Devuelve { added, overflow }. No lanza errores: quien llama decide qué hacer con el sobrante.
async function addItem(playerId, item, quantity, options = {}) {
    const { transaction } = options;
    const [inv] = await Inventory.findOrCreate({
        where: { playerId, itemId: item.id },
        defaults: { quantity: 0 },
        transaction
    });
    if (inv.quantity === 0 && item.category) {
        const sameCategory = await Inventory.count({
            where: { playerId, quantity: { [Op.gt]: 0 }, itemId: { [Op.ne]: item.id } },
            include: [{ model: Item, as: 'item', where: { category: item.category } }],
            transaction
        });
        if (sameCategory >= CATEGORY_CAPACITY) return { added: 0, overflow: quantity };
    }
    const stackMax = item.stackMax || 99;
    const added = Math.max(0, Math.min(quantity, stackMax - inv.quantity));
    if (added > 0) {
        inv.quantity += added;
        await inv.save({ transaction });
    }
    return { added, overflow: quantity - added };
}

// Potenciadores temporales guardados en Player.activeEffects: { stat: { multiplier, until, itemCode } }.
function activeEffects(player, now = Date.now()) {
    const effects = player.activeEffects || {};
    return Object.fromEntries(Object.entries(effects).filter(([, e]) => e && e.until > now));
}

function effectMultiplier(player, stat) {
    const effect = activeEffects(player)[stat];
    return effect ? effect.multiplier : 1;
}

function applyBuff(player, { stat, multiplier, duration }, itemCode) {
    const effects = activeEffects(player);
    effects[stat] = { multiplier, until: Date.now() + duration * 1000, itemCode };
    player.activeEffects = effects;
    player.changed('activeEffects', true);
}

module.exports = { CATEGORY_CAPACITY, addItem, activeEffects, effectMultiplier, applyBuff };
