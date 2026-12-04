const asyncHandler = require('../utils/async-handler');
const inventory = require('../services/inventory.service');

exports.inventory = asyncHandler(async (req, res) => {
    const data = await inventory.list(req.user.id);

    res.json({
        success: true,
        data
    });
});

exports.useItem = asyncHandler(async (req, res) => {
    const data = await inventory.use(
        req.user.id,
        req.body.itemCode,
        req.body.creatureId
    );

    res.json({
        success: true,
        data
    });
});

exports.squad = asyncHandler(async (req, res) => {
    const data = await inventory.squad(
        req.user.id,
        req.params.id,
        req.body.active
    );

    res.json({
        success: true,
        data
    });
});

exports.heal = asyncHandler(async (req, res) => {
    const data = await inventory.healAll(req.user.id);

    res.json({
        success: true,
        data
    });
});

exports.shop = asyncHandler(async (req, res) => {
    const data = await inventory.shop(
        req.user.id,
        req.body.itemCode,
        req.body.quantity
    );

    res.json({
        success: true,
        data
    });
});