
const {
    Player,
    Inventory,
    Item,
    PlayerCreature,
    CreatureSpecies,
    EventLog
} = require('../models');

const HttpError = require('../utils/http-error');
const { Op, col } = require('sequelize');
const SERVICE_MAPS = new Set(['map01', 'map06', 'map07', 'map08']);
function requireServiceLocation(player, service) { if (!SERVICE_MAPS.has(player.currentMapId)) throw new HttpError(403, `${service} solo está disponible en localidades principales.`); }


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


async function use(userId, code, creatureId) {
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

    // Solo los objetos de curación pueden utilizarse desde el inventario.
    if (item.type !== 'healing') {
        throw new HttpError(400, 'Este objeto no se puede utilizar desde el inventario.');
    }

    let target;

    if (creatureId) {
        target = await PlayerCreature.findOne({
            where: {
                id: creatureId,
                playerId: p.id
            }
        });

        if (!target) {
            throw new HttpError(404, 'Criatura no encontrada.');
        }

        target.health = Math.min(
            target.maxHealth,
            target.health + item.power
        );

        await target.save();
    } else {
        p.health = Math.min(
            p.maxHealth,
            p.health + item.power
        );

        await p.save();
    }

    inv.quantity--;
    await inv.save();

    await EventLog.create({
        playerId: p.id,
        type: 'item_used',
        message: `Utilizaste ${item.name}.`
    });

    return {
        message: `Utilizaste ${item.name}.`,
        recovered: item.power,
        targetHealth: target ? target.health : p.health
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

    // Se comprueba el límite únicamente al agregar una criatura al equipo.
    if (active && !c.inSquad) {
        const count = await PlayerCreature.count({
            where: {
                playerId: p.id,
                inSquad: true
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
    const p = await Player.findOne({ where: { userId } });
    if (!p) throw new HttpError(404, 'Personaje no encontrado.');
    requireServiceLocation(p, 'La curación');

    p.health = p.maxHealth;
    await p.save();

    // Se utiliza la columna max_health para recuperar la salud máxima de cada criatura.
    await PlayerCreature.update(
        { health: col('max_health') },
        {
            where: { playerId: p.id }
        }
    );

    await EventLog.create({
        playerId: p.id,
        type: 'healing',
        message: 'Tu personaje y tu equipo recuperaron toda su salud.'
    });

    return {
        message: 'Equipo completamente recuperado.',
        health: p.health
    };
}


async function shop(userId, code, quantity = 1) {
    const p = await Player.findOne({ where: { userId } });
    if (!p) throw new HttpError(404, 'Personaje no encontrado.');
    requireServiceLocation(p, 'La tienda');
    const item = await Item.findOne({ where: { code } });

    if (!item) {
        throw new HttpError(404, 'Objeto no disponible.');
    }

    quantity = Number(quantity);

    if (!Number.isInteger(quantity) || quantity < 1 || quantity > 99) {
        throw new HttpError(400, 'Cantidad inválida.');
    }

    const total = item.price * quantity;

    if (p.money < total) {
        throw new HttpError(400, 'No tienes dinero suficiente.');
    }

    p.money -= total;
    await p.save();

    const [inv] = await Inventory.findOrCreate({
        where: {
            playerId: p.id,
            itemId: item.id
        },
        defaults: { quantity: 0 }
    });

    inv.quantity += quantity;
    await inv.save();

    return {
        item: item.name,
        quantity,
        spent: total,
        money: p.money
    };
}


module.exports = {
    list,
    use,
    squad,
    healAll,
    shop
};
