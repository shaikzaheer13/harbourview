const router = require('express').Router();
const { register, login, logout, me } = require('../controllers/authController');
const { protect } = require('../middleware/auth');
const { registerRules, loginRules } = require('../middleware/validators');

router.post('/register', registerRules, register);
router.post('/login', loginRules, login);
router.post('/logout', logout);
router.get('/me', protect, me);

module.exports = router;
