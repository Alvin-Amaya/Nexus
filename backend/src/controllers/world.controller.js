const asyncHandler = require('../utils/async-handler');
const world = require('../services/world.service');

exports.maps = asyncHandler(async (req, res) => {
    const data = await world.listMaps(req.user.id);

    res.json({
        success: true,
        data
    });
});

exports.map = asyncHandler(async (req, res) => {
    const data = await world.getMap(
        req.params.id,
        req.user.id
    );

    res.json({
        success: true,
        data
    });
});