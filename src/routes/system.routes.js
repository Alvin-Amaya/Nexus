
const router = require('express').Router();

const systemController = require('../controllers/system.controller');

router.get('/health', systemController.health);

module.exports = router;
