const asyncHandler = require('../utils/async-handler');
const { withState } = require('../utils/with-state');
const capture = require('../services/capture.service');

exports.capture = asyncHandler(async (req, res) => {
    let data = await capture.capture(
        req.user.id,
        req.params.id,
        req.body.itemCode
    );

    data = await withState(req.user.id, data);

    res.json({
        success: true,
        data
    });
});