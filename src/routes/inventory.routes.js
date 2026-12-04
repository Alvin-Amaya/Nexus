
const router = require('express').Router();
const { body } = require('express-validator');

const validate = require('../middlewares/validate.middleware');
const inventoryController = require('../controllers/inventory.controller');

router.get(
    '/inventory',
    inventoryController.inventory
);

router.post(
    '/inventory/use',
    [
        body('itemCode').isString().notEmpty(),
        validate
    ],
    inventoryController.useItem
);

router.post(
    '/inventory/buy',
    [
        body('itemCode').isString().notEmpty(),
        body('quantity').optional().isInt({ min: 1, max: 99 }),
        validate
    ],
    inventoryController.shop
);

router.post(
    '/healing/restore',
    inventoryController.heal
);

router.patch(
    '/creatures/:id/squad',
    [
        body('active').isBoolean(),
        validate
    ],
    inventoryController.squad
);

module.exports = router;
