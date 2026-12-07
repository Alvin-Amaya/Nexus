const asyncHandler = require('../utils/async-handler');

exports.health = asyncHandler(async (req, res) => {
    res.json({
        success: true,
        data: {
            status: 'ok',
            timestamp: new Date().toISOString()
        }
    });
});