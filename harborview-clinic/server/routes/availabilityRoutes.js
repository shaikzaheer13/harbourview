const router = require('express').Router();
const { getMine, updateMine } = require('../controllers/availabilityController');
const { protect, authorize } = require('../middleware/auth');
const { availabilityRules } = require('../middleware/validators');

router.use(protect, authorize('doctor'));
router.get('/me', getMine);
router.put('/me', availabilityRules, updateMine);

module.exports = router;
