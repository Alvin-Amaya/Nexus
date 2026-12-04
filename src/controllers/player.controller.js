const asyncHandler = require('../utils/async-handler');
const player = require('../services/player.service');

const { Player, Portal } = require('../models');

exports.me = asyncHandler(async (req, res) => {
    const data = await player.getPlayer(req.user.id);

    res.json({
        success: true,
        data
    });
});

exports.move = asyncHandler(async (req, res) => {
    const data = await player.move(req.user.id, req.body);

    res.json({
        success: true,
        data
    });
});

exports.activatePortal = asyncHandler(async (req, res) => {
    const data = await player.activatePortal(
        req.user.id,
        req.params.id
    );

    res.json({
        success: true,
        data
    });
});

exports.history = asyncHandler(async (req, res) => {
    const data = await player.history(
        req.user.id,
        req.query.limit
    );

    res.json({
        success: true,
        data
    });
});

exports.portals = asyncHandler(async (req, res) => {
    const currentPlayer = await Player.findOne({
        where: {
            userId: req.user.id
        }
    });

    const data = await Portal.findAll({
        where: {
            sourceMapId: currentPlayer.currentMapId
        }
    });

    res.json({
        success: true,
        data
    });
});