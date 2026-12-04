const asyncHandler = require('../utils/async-handler');
const exploration = require('../services/exploration.service');

exports.explore = asyncHandler(async (req, res) => {
    const data = await exploration.explore(req.user.id);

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
    const data = await exploration.escapeEncounter(
        req.user.id,
        req.params.id
    );

    res.json({
        success: true,
        data
    });
});