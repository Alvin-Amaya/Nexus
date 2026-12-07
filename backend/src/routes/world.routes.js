
const router = require('express').Router();

const worldController = require('../controllers/world.controller');
const playerController = require('../controllers/player.controller');

router.get('/world/maps', worldController.maps);

router.get('/maps/:id', worldController.map);

router.get('/world/portals', playerController.portals);

router.post(
    '/world/portals/:id/activate',
    playerController.activatePortal
);

module.exports = router;
