const router = require('express').Router();
const c = require('../controllers/appointmentController');
const { protect, authorize } = require('../middleware/auth');
const v = require('../middleware/validators');

router.use(protect);
router.post('/', authorize('patient'), v.appointmentRules, c.create);
router.get('/', c.list); // automatically scoped: patient = own, doctor = own, admin = all
router.get('/:id', v.idParam, c.getOne);
router.patch('/:id/status', v.statusRules, c.updateStatus);

module.exports = router;
