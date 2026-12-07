
const router = require('express').Router();
const { body } = require('express-validator');

const validate = require('../middlewares/validate.middleware');
const battleController = require('../controllers/battle.controller');

router.post(
    '/battles',
    [
        body('encounterId').isInt(),
        body('creatureId').optional().isInt(),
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
        body('action').isIn(['attack', 'magic', 'item', 'defend', 'flee']),
        body('itemCode').optional().isString().isLength({ max: 60 }),
        body('actorId').optional().isString().isLength({ max: 20 }),
        body('targetId').optional().isString().isLength({ max: 20 }),
        validate
    ],
    battleController.battleAction
);

module.exports = router;
