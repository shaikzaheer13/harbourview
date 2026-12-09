const router = require('express').Router();
const c = require('../controllers/doctorController');
const { protect, authorize } = require('../middleware/auth');
const v = require('../middleware/validators');

// Public
router.get('/', c.listDoctors);

// Admin (declared before '/:id' so these paths are not treated as ids)
router.get('/admin/all', protect, authorize('admin'), c.adminListDoctors);
router.post('/', protect, authorize('admin'), v.doctorCreateRules, c.createDoctor);

// Doctor (self)
router.get('/me', protect, authorize('doctor'), c.getMyProfile);
router.put('/me', protect, authorize('doctor'), v.doctorSelfRules, c.updateMyProfile);

// Public by id
router.get('/:id', v.idParam, c.getDoctor);
router.get('/:id/availability', v.dateQueryRule, c.getAvailability);

// Admin by id
router.put('/:id', protect, authorize('admin'), v.idParam, v.doctorUpdateRules, c.updateDoctor);
router.patch('/:id/status', protect, authorize('admin'), v.doctorStatusRules, c.setDoctorStatus);
router.delete('/:id', protect, authorize('admin'), v.idParam, c.deleteDoctor);

module.exports = router;
