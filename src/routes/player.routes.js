
const router = require('express').Router();
const { body } = require('express-validator');

const validate = require('../middlewares/validate.middleware');
const playerController = require('../controllers/player.controller');

router.get('/players/me', playerController.me);

router.post(
    '/players/me/move',
    [
        body('tileX').isInt(),
        body('tileY').isInt(),
        validate
    ],
    playerController.move
);

router.get('/players/me/history', playerController.history);

module.exports = router;
