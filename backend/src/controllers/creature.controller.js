const asyncHandler = require('../utils/async-handler');
const { withState } = require('../utils/with-state');

const {
    CreatureSpecies,
    PlayerCreature,
    Player,
    Encounter
} = require('../models');

const external = require('../services/external.service');
const management = require('../services/creature-management.service');

exports.creatures = asyncHandler(async (req, res) => {
    const species = await CreatureSpecies.findAll({
        order: [['id', 'ASC']]
    });

    // Estado en la Dex del jugador autenticado: visto (tuvo un encuentro) o capturado.
    const currentPlayer = await Player.findOne({ where: { userId: req.user.id } });
    const seen = new Set();
    const captured = new Set();
    if (currentPlayer) {
        (await Encounter.findAll({ where: { playerId: currentPlayer.id }, attributes: ['speciesId'], group: ['speciesId'] }))
            .forEach(e => seen.add(e.speciesId));
        (await PlayerCreature.findAll({ where: { playerId: currentPlayer.id }, attributes: ['speciesId'], group: ['speciesId'] }))
            .forEach(c => captured.add(c.speciesId));
    }

    const data = species.map(s => ({
        ...s.toJSON(),
        seen: seen.has(s.id) || captured.has(s.id),
        captured: captured.has(s.id)
    }));

    res.json({
        success: true,
        data
    });
});

exports.creatureCollection = asyncHandler(async (req, res) => {
    const currentPlayer = await Player.findOne({
        where: {
            userId: req.user.id
        }
    });

    const data = await PlayerCreature.findAll({
        where: {
            playerId: currentPlayer.id
        },
        include: [
            {
                model: CreatureSpecies,
                as: 'species'
            }
        ]
    });

    const lore = require('../utils/lore-rules');
    res.json({
        success: true,
        data: data.map(c => ({
            ...c.toJSON(),
            energy: lore.creatureEnergy(c),
            sacrificeEnergy: lore.creatureRefund(c),
            levelUpCost: lore.levelUpCost(c),
            healCost: c.isDead ? 0 : (c.health >= c.maxHealth ? 0 : lore.healCost(c)),
            state: c.isDead ? 'dead' : (c.health <= c.maxHealth * lore.WEAK_RATIO ? 'weak' : 'ok')
        }))
    });
});

exports.externalCreature = asyncHandler(async (req, res) => {
    const data = await external.getCreature(req.params.name);

    res.json({
        success: true,
        data
    });
});
exports.rename = asyncHandler(async (req, res) => { let data = await management.rename(req.user.id, req.params.id, req.body.nickname); data = await withState(req.user.id, data); res.json({ success: true, data }); });
exports.release = asyncHandler(async (req, res) => { let data = await management.release(req.user.id, req.params.id); data = await withState(req.user.id, data); res.json({ success: true, data }); });

exports.levelUp = asyncHandler(async (req, res) => { let data = await management.levelUp(req.user.id, req.params.id); data = await withState(req.user.id, data); res.json({ success: true, data }); });

exports.heal = asyncHandler(async (req, res) => { let data = await management.heal(req.user.id, req.params.id); data = await withState(req.user.id, data); res.json({ success: true, data }); });
