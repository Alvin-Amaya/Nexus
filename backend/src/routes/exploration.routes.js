
const router = require('express').Router();
const { body } = require('express-validator');
const validate = require('../middlewares/validate.middleware');

const explorationController = require('../controllers/exploration.controller');

router.post(
    '/exploration/explore',
    explorationController.explore
);

// Encuentro con una criatura visible en el mapa (Nexus_Creatures).
router.post(
    '/exploration/encounters',
    [body('speciesCode').isString().isLength({ min: 1, max: 40 }), validate],
    explorationController.encounterCreature
);

router.post('/exploration/final-boss', explorationController.finalBoss);

router.get(
    '/encounters/:id',
    explorationController.encounter
);

router.post(
    '/encounters/:id/escape',
    explorationController.escape
);

module.exports = router;
