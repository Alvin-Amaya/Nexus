
const router = require('express').Router();
const { body } = require('express-validator');

const validate = require('../middlewares/validate.middleware');
const battleController = require('../controllers/battle.controller');

router.post(
    '/battles',
    [
        body('encounterId').isInt(),
        body('creatureId').isInt(),
        validate
    ],
    battleController.startBattle
);

router.get(
    '/battles/active',
    battleController.activeBattle
);

router.post(
    '/battles/:id/actions',
    [
        body('action').isIn(['attack', 'defend', 'flee']),
        validate
    ],
    battleController.battleAction
);

module.exports = router;
