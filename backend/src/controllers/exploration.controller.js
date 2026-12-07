const asyncHandler = require('../utils/async-handler');
const { withState } = require('../utils/with-state');
const exploration = require('../services/exploration.service');

exports.explore = asyncHandler(async (req, res) => {
    let data = await exploration.explore(req.user.id);

    data = await withState(req.user.id, data);

    res.status(201).json({
        success: true,
        data
    });
});

exports.encounter = asyncHandler(async (req, res) => {
    const data = await exploration.getEncounter(
        req.user.id,
        req.params.id
    );

    res.json({
        success: true,
        data
    });
});

exports.escape = asyncHandler(async (req, res) => {
    let data = await exploration.escapeEncounter(
        req.user.id,
        req.params.id
    );

    data = await withState(req.user.id, data);

    res.json({
        success: true,
        data
    });
});

exports.encounterCreature = asyncHandler(async (req, res) => {
    let data = await exploration.encounterCreature(
        req.user.id,
        req.body.speciesCode
    );

    data = await withState(req.user.id, data);

    res.status(201).json({
        success: true,
        data
    });
});

exports.finalBoss = asyncHandler(async (req, res) => {
    let data = await exploration.finalBoss(req.user.id);
    data = await withState(req.user.id, data);
    res.status(201).json({ success: true, data });
});
