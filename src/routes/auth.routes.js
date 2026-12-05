
const router = require('express').Router();
const { body } = require('express-validator');

const validate = require('../middlewares/validate.middleware');
const authController = require('../controllers/auth.controller');

// Registro
router.post(
    '/auth/register',
    [
        body('email').isEmail(),
        body('password').isLength({ min: 8 }),
        body('name').isLength({ min: 3, max: 40 }),
        body('skin').optional().matches(/^[a-zA-Z0-9_-]{1,60}$/),
        validate
    ],
    authController.register
);

// Inicio de sesión
router.post(
    '/auth/login',
    [
        body('email').isEmail(),
        body('password').notEmpty(),
        validate
    ],
    authController.login
);

module.exports = router;
