const router = require('express').Router();
const { listPatients, myPatients, getPatient } = require('../controllers/patientController');
const { protect, authorize } = require('../middleware/auth');
const { idParam } = require('../middleware/validators');

router.use(protect);
router.get('/', authorize('admin'), listPatients);
router.get('/my', authorize('doctor'), myPatients);
router.get('/:id', authorize('admin', 'doctor'), idParam, getPatient);

module.exports = router;
