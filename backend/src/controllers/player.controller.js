const asyncHandler = require('../utils/async-handler');
const { withState } = require('../utils/with-state');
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
    let data = await player.move(req.user.id, req.body);
    // Si el movimiento cambia el mundo o dispara un encuentro, se devuelve el estado completo.
    if (data.transition || data.encounter) data = await withState(req.user.id, data);

    res.json({
        success: true,
        data
    });
});

exports.activatePortal = asyncHandler(async (req, res) => {
    let data = await player.activatePortal(
        req.user.id,
        req.params.id
    );

    data = await withState(req.user.id, data);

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
exports.setAvatar = asyncHandler(async (req, res) => {
    let data = await player.setAvatar(req.user.id, req.body.skin);
    data = await withState(req.user.id, data);
    res.json({ success: true, data });
});
