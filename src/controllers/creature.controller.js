const asyncHandler = require('../utils/async-handler');

const {
    CreatureSpecies,
    PlayerCreature,
    Player
} = require('../models');

const external = require('../services/external.service');

exports.creatures = asyncHandler(async (req, res) => {
    const data = await CreatureSpecies.findAll({
        order: [['id', 'ASC']]
    });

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

    res.json({
        success: true,
        data
    });
});

exports.externalCreature = asyncHandler(async (req, res) => {
    const data = await external.getCreature(req.params.name);

    res.json({
        success: true,
        data
    });
});