
const {
    Player,
    Inventory,
    Item,
    PlayerCreature,
    CreatureSpecies,
    EventLog,
    GameMap,
    PlayerMap,
    Battle
} = require('../models');

const HttpError = require('../utils/http-error');
const sequelize = require('../config/database');
const { HOME_MAP, nearSpring } = require('../utils/lore-rules');
const HEAL_COST_PER_CREATURE = 10;
const { Op, col } = require('sequelize');
const { addItem, applyBuff, activeEffects } = require('../utils/inventory-rules');
const INVENTORY_DATA = require('../../database/data/items.data');
// Lista original de localidades con servicios; se mantiene como respaldo si una base
// antigua todavía no tiene la columna has_services rellenada.
const SERVICE_MAPS = new Set(['map06', 'map07', 'map08']);
async function requireServiceLocation(player, service) {
    const map = await GameMap.findByPk(player.currentMapId);
    if (!(map && map.hasServices) && !SERVICE_MAPS.has(player.currentMapId)) {
        throw new HttpError(403, `${service} solo está disponible en localidades principales.`);
    }
}
// Destino de la Piedra de Retorno (evento 'return-home' de Nexus_Inventory): la Aldea.
const RETURN_HOME_MAP = process.env.RETURN_HOME_MAP_ID || 'santuario';
// Estados alterados que el cliente puede comunicar (Nexus_Inventory: HealthEntity).
const KNOWN_STATUSES = ['poison', 'burn', 'freeze', 'slow'];


async function list(userId) {
    const p = await Player.findOne({ where: { userId } });
    if (!p) throw new HttpError(404, 'Personaje no encontrado.');

    return Inventory.findAll({
        where: {
            playerId: p.id,
            quantity: { [Op.gt]: 0 }
        },
        include: [
            { model: Item, as: 'item' }
        ]
    });
}


async function use(userId, code, creatureId, statuses = []) {
    const p = await Player.findOne({ where: { userId } });
    if (!p) throw new HttpError(404, 'Personaje no encontrado.');
    const item = await Item.findOne({ where: { code } });

    if (!item) {
        throw new HttpError(404, 'Objeto no encontrado.');
    }

    const inv = await Inventory.findOne({
        where: {
            playerId: p.id,
            itemId: item.id
        }
    });

    if (!inv || inv.quantity < 1) {
        throw new HttpError(400, 'No tienes ese objeto.');
    }

    // Efecto del objeto: los objetos de Nexus_Inventory lo definen en `effect`;
    // los objetos heredados de curación usan `power` como antes.
    const effect = item.effect || (item.type === 'healing' ? { type: 'heal', flat: item.power } : null);

    if (item.type === 'capture' || (effect && effect.type === 'capture')) {
        throw new HttpError(400, 'Las cápsulas se lanzan durante un encuentro (POST /encounters/:id/capture).');
    }
    if (!effect || item.usable === false) {
        throw new HttpError(400, 'Este objeto no se puede utilizar desde el inventario.');
    }

    // Destino: criatura propia o el jugador.
    let target = null;
    if (creatureId) {
        target = await PlayerCreature.findOne({
            where: {
                id: creatureId,
                playerId: p.id
            },
            include: [{ model: CreatureSpecies, as: 'species' }]
        });

        if (!target) {
            throw new HttpError(404, 'Criatura no encontrada.');
        }
        if (target.isDead) throw new HttpError(400, 'Una criatura muerta no se puede curar ni revivir.');

        // Durante un combate la salud vive en Battle.playerHealth y se sobrescribe al
        // terminar el turno; curar aquí se perdería, así que se impide.
        const fighting = await Battle.findOne({ where: { playerId: p.id, status: 'active' } });
        if (fighting) throw new HttpError(409, 'Durante un combate usa la acción Objeto del combate.');
    }
    const entity = target || p;
    const targetName = target ? (target.nickname || target.species.name) : p.name;
    const reported = (Array.isArray(statuses) ? statuses : []).filter(st => KNOWN_STATUSES.includes(st));

    const result = { message: '', recovered: 0, targetHealth: entity.health, cured: [], event: null };
    const cureList = list => (list === 'all' || list === true ? KNOWN_STATUSES : (Array.isArray(list) ? list : []));

    // Regla de Nexus_Inventory: el objeto solo se gasta si su efecto se aplica.
    switch (effect.type) {
        case 'heal':
        case 'regen': {
            if (entity.health <= 0 && target) throw new HttpError(400, `${targetName} está debilitada: necesita un objeto de revivir.`);
            const cured = effect.cure ? reported.filter(st => cureList(effect.cure).includes(st)) : [];
            // regen (Néctar de Musgo): en el combate por turnos se aplica el total (PS/s × duración) de una vez.
            const amount = effect.type === 'regen'
                ? Math.round(effect.perSecond * effect.duration)
                : (effect.percent ? Math.ceil(entity.maxHealth * effect.percent) : 0) + (effect.flat || 0);
            if (entity.health >= entity.maxHealth && cured.length === 0) {
                throw new HttpError(400, `${targetName} ya tiene la salud al máximo.`);
            }
            const before = entity.health;
            entity.health = Math.min(entity.maxHealth, entity.health + amount);
            result.recovered = entity.health - before;
            result.cured = cured;
            break;
        }
        case 'cure': {
            const cured = reported.filter(st => cureList(effect.statuses).includes(st));
            if (cured.length === 0) throw new HttpError(400, 'No hay estados alterados que curar.');
            result.cured = cured;
            break;
        }
        case 'revive': {
            if (!target) throw new HttpError(400, 'Este objeto solo se puede usar en una criatura.');
            if (target.health > 0) throw new HttpError(400, `${targetName} no está debilitada.`);
            target.health = Math.max(1, Math.ceil(target.maxHealth * (effect.percent ?? 0.5)));
            result.recovered = target.health;
            if (effect.cure) result.cured = reported;
            break;
        }
        case 'buff': {
            applyBuff(p, effect, item.code);
            result.buff = { stat: effect.stat, multiplier: effect.multiplier, duration: effect.duration };
            break;
        }
        case 'event': {
            if (effect.name !== 'return-home') throw new HttpError(400, 'Este objeto no tiene un efecto disponible.');
            const home = await GameMap.findByPk(RETURN_HOME_MAP);
            if (!home) throw new HttpError(503, 'El destino de la Piedra de Retorno no existe. Ejecuta npm run db:seed.');
            const busy = await Battle.findOne({ where: { playerId: p.id, status: 'active' } });
            if (busy) throw new HttpError(409, 'No puedes usar la Piedra de Retorno durante un combate.');
            if (p.currentMapId === home.id) throw new HttpError(400, `Ya estás en ${home.name}.`);
            await PlayerMap.findOrCreate({ where: { playerId: p.id, mapId: home.id } });
            p.currentMapId = home.id;
            p.tileX = home.playerStart.tileX;
            p.tileY = home.playerStart.tileY;
            result.event = { name: 'return-home', map: home.id, mapName: home.name, position: { tileX: p.tileX, tileY: p.tileY } };
            break;
        }
        default:
            throw new HttpError(400, 'Este objeto no se puede utilizar desde el inventario.');
    }

    if (target) await target.save();
    await p.save();

    inv.quantity--;
    await inv.save();

    const message = effect.type === 'event' && effect.message
        ? `Utilizaste ${item.name}. ${effect.message}`
        : `Utilizaste ${item.name}${result.recovered ? ` en ${targetName} (+${result.recovered} PS)` : ''}.`;
    await EventLog.create({
        playerId: p.id,
        type: 'item_used',
        message: message.slice(0, 500),
        data: { item: item.code, target: target ? target.id : 'player' }
    });

    return {
        ...result,
        message,
        targetHealth: entity.health,
        activeEffects: activeEffects(p),
        remaining: inv.quantity
    };
}


// Tirar objetos (Nexus_Inventory: InventoryController.discard). Los objetos de misión no se pueden tirar.
async function discard(userId, code, quantity = 1) {
    const p = await Player.findOne({ where: { userId } });
    if (!p) throw new HttpError(404, 'Personaje no encontrado.');
    const item = await Item.findOne({ where: { code } });
    if (!item) throw new HttpError(404, 'Objeto no encontrado.');
    if (item.droppable === false) throw new HttpError(400, 'Este objeto no se puede tirar.');
    quantity = Number(quantity);
    if (!Number.isInteger(quantity) || quantity < 1 || quantity > 99) throw new HttpError(400, 'Cantidad inválida.');
    const inv = await Inventory.findOne({ where: { playerId: p.id, itemId: item.id } });
    if (!inv || inv.quantity < quantity) throw new HttpError(400, 'No tienes suficientes unidades.');
    inv.quantity -= quantity;
    await inv.save();
    await EventLog.create({ playerId: p.id, type: 'item_discarded', message: `Tiraste ${quantity} × ${item.name}.` });
    return { item: item.code, discarded: quantity, remaining: inv.quantity };
}


// Catálogo de objetos y categorías (para el inventario y la tienda del frontend).
async function catalog() {
    const items = await Item.findAll({ order: [['sortOrder', 'ASC'], ['id', 'ASC']] });
    return {
        categories: INVENTORY_DATA.categories,
        rarities: INVENTORY_DATA.rarities,
        items
    };
}


async function squad(userId, creatureId, active) {
    const p = await Player.findOne({ where: { userId } });
    if (!p) throw new HttpError(404, 'Personaje no encontrado.');

    const c = await PlayerCreature.findOne({
        where: {
            id: creatureId,
            playerId: p.id
        }
    });

    if (!c) {
        throw new HttpError(404, 'Criatura no encontrada.');
    }
    if (c.isDead) throw new HttpError(400, 'Una criatura muerta no puede formar parte del equipo.');
    if (await Battle.findOne({ where: { playerId: p.id, status: 'active' } })) throw new HttpError(409, 'No puedes cambiar el equipo durante un combate.');

    // Se comprueba el límite únicamente al agregar una criatura al equipo.
    if (active && !c.inSquad) {
        const count = await PlayerCreature.count({
            where: {
                playerId: p.id,
                inSquad: true,
                isDead: false
            }
        });

        if (count >= 6) {
            throw new HttpError(400, 'El equipo admite un máximo de 6 criaturas.');
        }
    }

    c.inSquad = !!active;
    await c.save();

    return {
        id: c.id,
        inSquad: c.inSquad
    };
}


async function healAll(userId) {
    return sequelize.transaction(async (t) => {
        const p = await Player.findOne({ where: { userId }, transaction: t, lock: t.LOCK.UPDATE });
        if (!p) throw new HttpError(404, 'Personaje no encontrado.');
        await requireServiceLocation(p, 'La curación');
        if (await Battle.findOne({ where: { playerId: p.id, status: 'active' }, transaction: t })) throw new HttpError(409, 'No puedes curar durante un combate.');

        // Lore: el manantial del santuario sana gratis (hay que estar junto a él); en otras
        // localidades curar cuesta energía. Las criaturas muertas no se recuperan.
        const atHome = p.currentMapId === HOME_MAP;
        if (atHome && !nearSpring(p)) throw new HttpError(403, 'Acércate al manantial para que sane a tu equipo.');
        const hurt = await PlayerCreature.count({ where: { playerId: p.id, isDead: false, health: { [Op.lt]: col('max_health') } }, transaction: t });
        const cost = atHome || hurt === 0 ? 0 : hurt * HEAL_COST_PER_CREATURE;
        if (cost > p.money) throw new HttpError(400, `Curar a tu equipo cuesta ${cost} de energía (tienes ${p.money}).`);
        p.money -= cost;
        p.health = p.maxHealth;
        await p.save({ transaction: t });
        await PlayerCreature.update({ health: col('max_health') }, { where: { playerId: p.id, isDead: false }, transaction: t });
        await EventLog.create({
            playerId: p.id, type: 'healing',
            message: atHome ? 'El manantial recuperó a tu personaje y a tu equipo.' : `Tu equipo recuperó toda su salud (−${cost} de energía).`
        }, { transaction: t });
        return {
            message: cost ? `Equipo completamente recuperado (−${cost} de energía).` : atHome ? 'El manantial recupera a todo tu equipo.' : 'Tu equipo ya estaba sano.',
            cost, money: p.money, health: p.health
        };
    });
}


async function shop(userId, code, quantity = 1) {
    return sequelize.transaction(async (t) => {
        const p = await Player.findOne({ where: { userId }, transaction: t, lock: t.LOCK.UPDATE });
        if (!p) throw new HttpError(404, 'Personaje no encontrado.');
        await requireServiceLocation(p, 'La tienda');
        const item = await Item.findOne({ where: { code }, transaction: t });
        if (!item || item.purchasable === false || !(item.price > 0)) throw new HttpError(404, 'Objeto no disponible.');
        quantity = Number(quantity);
        if (!Number.isInteger(quantity) || quantity < 1 || quantity > 99) throw new HttpError(400, 'Cantidad inválida.');
        const total = item.price * quantity;
        if (p.money < total) throw new HttpError(400, 'No tienes energía suficiente.');

        // Límite de pila y capacidad por categoría (Nexus_Inventory): no se cobra lo que no cabe.
        const current = await Inventory.findOne({ where: { playerId: p.id, itemId: item.id }, transaction: t });
        const have = current ? current.quantity : 0;
        if (have + quantity > (item.stackMax || 99)) {
            throw new HttpError(400, `Solo puedes llevar ${item.stackMax} unidades de ${item.name} (tienes ${have}).`);
        }
        const { added } = await addItem(p.id, item, quantity, { transaction: t });
        if (added < quantity) throw new HttpError(400, 'No queda espacio en esa categoría del inventario.');
        p.money -= total;
        await p.save({ transaction: t });
        await EventLog.create({ playerId: p.id, type: 'purchase', message: `Compraste ${quantity} × ${item.name} por ${total} de energía.` }, { transaction: t });
        return { item: item.name, code: item.code, quantity, spent: total, money: p.money };
    });
}


module.exports = {
    list,
    use,
    squad,
    healAll,
    shop,
    discard,
    catalog
};
