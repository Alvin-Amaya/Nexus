const asyncHandler = require('../utils/async-handler');
const auth = require('../services/auth.service');

exports.register = asyncHandler(async (req, res) => {
    const data = await auth.register(req.body);

    res.status(201).json({
        success: true,
        data
    });
});

exports.login = asyncHandler(async (req, res) => {
    const data = await auth.login(req.body);

    res.json({
        success: true,
        data
    });
});