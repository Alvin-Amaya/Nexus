
const router = require('express').Router();

const explorationController = require('../controllers/exploration.controller');

router.post(
    '/exploration/explore',
    explorationController.explore
);

router.get(
    '/encounters/:id',
    explorationController.encounter
);

router.post(
    '/encounters/:id/escape',
    explorationController.escape
);

module.exports = router;
