
const router = require('express').Router();

const captureController = require('../controllers/capture.controller');


router.post(
    '/encounters/:id/capture',
    captureController.capture
);

module.exports = router;
