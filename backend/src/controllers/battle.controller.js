const asyncHandler = require('../utils/async-handler');
const { withState } = require('../utils/with-state');
const battle = require('../services/battle.service');

exports.startBattle = asyncHandler(async (req, res) => {
    let data = await battle.start(
        req.user.id,
        req.body.encounterId
    );

    data = await withState(req.user.id, data);

    res.status(201).json({
        success: true,
        data
    });
});

exports.battleAction = asyncHandler(async (req, res) => {
    let data = await battle.act(req.user.id, req.params.id, {
        action: req.body.action,
        actorId: req.body.actorId,
        targetId: req.body.targetId,
        itemCode: req.body.itemCode
    });

    data = await withState(req.user.id, data);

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