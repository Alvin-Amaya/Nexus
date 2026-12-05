
const router = require('express').Router();
const { body } = require('express-validator');
const validate = require('../middlewares/validate.middleware');

const captureController = require('../controllers/capture.controller');


router.post(
    '/encounters/:id/capture',
    [body('itemCode').optional().isString().isLength({ min: 1, max: 40 }), validate],
    captureController.capture
);

module.exports = router;
