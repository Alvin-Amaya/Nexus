
const router = require('express').Router();

const creatureController = require('../controllers/creature.controller');
const { body } = require('express-validator');
const validate = require('../middlewares/validate.middleware');

router.get(
    '/creatures/catalog',
    creatureController.creatures
);

router.get('/creatures/collection', creatureController.creatureCollection);
router.patch('/creatures/:id/nickname', [body('nickname').optional({ nullable: true }).isString().isLength({ min: 1, max: 80 }), validate], creatureController.rename);
router.delete('/creatures/:id', creatureController.release);
router.post('/creatures/:id/level-up', creatureController.levelUp);
router.post('/creatures/:id/heal', creatureController.heal);

// Integraciones externas
router.get(
    '/integrations/creatures/:name',
    creatureController.externalCreature
);

module.exports = router;
