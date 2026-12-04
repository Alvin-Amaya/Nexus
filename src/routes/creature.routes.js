
const router = require('express').Router();

const creatureController = require('../controllers/creature.controller');

router.get(
    '/creatures/catalog',
    creatureController.creatures
);

router.get(
    '/creatures/collection',
    creatureController.creatureCollection
);

// Integraciones externas
router.get(
    '/integrations/creatures/:name',
    creatureController.externalCreature
);

module.exports = router;
