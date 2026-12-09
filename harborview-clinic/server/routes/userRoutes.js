const router = require('express').Router();
const { getProfile, updateProfile, listUsers, updateUser } = require('../controllers/userController');
const { protect, authorize } = require('../middleware/auth');
const { profileRules, adminUserUpdateRules } = require('../middleware/validators');

router.use(protect);
router.get('/profile', getProfile);
router.put('/profile', profileRules, updateProfile);

router.get('/', authorize('admin'), listUsers);
router.patch('/:id', authorize('admin'), adminUserUpdateRules, updateUser);

module.exports = router;
