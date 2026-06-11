const express = require('express');
const authController = require('../controllers/authController');
const authMiddleware = require('../middleware/auth');
const { authLimiter } = require('../middleware/rateLimiter');

const router = express.Router();

router.post('/login', authLimiter, ...authController.login);
router.post('/register', authLimiter, ...authController.register);
router.post('/refresh', ...authController.refresh);

// Protected routes
router.use(authMiddleware);
router.post('/logout', authController.logout);
router.post('/change-password', ...authController.changePassword);
router.get('/me', authController.me);

module.exports = router;
