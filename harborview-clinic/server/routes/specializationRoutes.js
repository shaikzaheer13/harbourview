const router = require('express').Router();
const c = require('../controllers/specializationController');
const { protect, authorize } = require('../middleware/auth');
const { specializationRules, idParam } = require('../middleware/validators');

router.get('/', c.list); // public (used by doctor search filters)
router.post('/', protect, authorize('admin'), specializationRules, c.create);
router.put('/:id', protect, authorize('admin'), idParam, specializationRules, c.update);
router.delete('/:id', protect, authorize('admin'), idParam, c.remove);

module.exports = router;
