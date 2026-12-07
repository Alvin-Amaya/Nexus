const asyncHandler = require('../utils/async-handler');
const { withState } = require('../utils/with-state');
const inventory = require('../services/inventory.service');

exports.inventory = asyncHandler(async (req, res) => {
    const data = await inventory.list(req.user.id);

    res.json({
        success: true,
        data
    });
});

exports.useItem = asyncHandler(async (req, res) => {
    let data = await inventory.use(
        req.user.id,
        req.body.itemCode,
        req.body.creatureId,
        req.body.statuses
    );

    data = await withState(req.user.id, data);

    res.json({
        success: true,
        data
    });
});

exports.squad = asyncHandler(async (req, res) => {
    let data = await inventory.squad(
        req.user.id,
        req.params.id,
        req.body.active
    );

    data = await withState(req.user.id, data);

    res.json({
        success: true,
        data
    });
});

exports.heal = asyncHandler(async (req, res) => {
    let data = await inventory.healAll(req.user.id);

    data = await withState(req.user.id, data);

    res.json({
        success: true,
        data
    });
});

exports.shop = asyncHandler(async (req, res) => {
    let data = await inventory.shop(
        req.user.id,
        req.body.itemCode,
        req.body.quantity
    );

    data = await withState(req.user.id, data);

    res.json({
        success: true,
        data
    });
});

exports.discard = asyncHandler(async (req, res) => {
    let data = await inventory.discard(
        req.user.id,
        req.body.itemCode,
        req.body.quantity
    );

    data = await withState(req.user.id, data);

    res.json({
        success: true,
        data
    });
});

exports.catalog = asyncHandler(async (req, res) => {
    const data = await inventory.catalog();

    res.json({
        success: true,
        data
    });
});
