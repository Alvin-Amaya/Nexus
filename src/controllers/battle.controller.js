const asyncHandler = require('../utils/async-handler');
const battle = require('../services/battle.service');

exports.startBattle = asyncHandler(async (req, res) => {
    const data = await battle.start(
        req.user.id,
        req.body.encounterId,
        req.body.creatureId
    );

    res.status(201).json({
        success: true,
        data
    });
});

exports.battleAction = asyncHandler(async (req, res) => {
    const data = await battle.act(
        req.user.id,
        req.params.id,
        req.body.action
    );

    res.json({
        success: true,
        data
    });
});

exports.activeBattle = asyncHandler(async (req, res) => {
    const data = await battle.getActive(req.user.id);

    res.json({
        success: true,
        data
    });
});