const asyncHandler = require('../utils/async-handler');
const capture = require('../services/capture.service');

exports.capture = asyncHandler(async (req, res) => {
    const data = await capture.capture(
        req.user.id,
        req.params.id,
        req.body.itemCode
    );

    res.json({
        success: true,
        data
    });
});