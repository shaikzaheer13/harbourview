const mongoose = require('mongoose');
const { body, param, query, validationResult } = require('express-validator');
const AppError = require('../utils/AppError');
const { DAYS, STATUSES, TIME_RE } = require('../utils/constants');
const { isValidDateStr } = require('../utils/dates');

const validate = (req, res, next) => {
  const errors = validationResult(req);
  if (errors.isEmpty()) return next();
  const details = errors.array().map((e) => ({ field: e.path, message: e.msg }));
  next(new AppError(details[0].message, 400, details));
};

const toArray = (v) =>
  Array.isArray(v) ? v.map((x) => String(x).trim()).filter(Boolean)
  : typeof v === 'string' ? v.split(',').map((s) => s.trim()).filter(Boolean)
  : [];

// `required` false => the field may be omitted (used by update endpoints)
const f = (chain, required) => (required ? chain : chain.optional());

const passwordRule = (field, required = true) =>
  f(body(field), required)
    .isString().withMessage('Password is required')
    .isLength({ min: 8, max: 72 }).withMessage('Password must be 8–72 characters')
    .matches(/[A-Za-z]/).withMessage('Password must contain a letter')
    .matches(/\d/).withMessage('Password must contain a number');

const phoneRule = body('phone').optional({ values: 'falsy' }).trim()
  .matches(/^[0-9+\-\s()]{7,20}$/).withMessage('Enter a valid phone number');
const addressRule = body('address').optional().trim().isLength({ max: 200 }).withMessage('Address is too long');

const idParam = [param('id').isMongoId().withMessage('Invalid id'), validate];

const registerRules = [
  body('name').trim().isLength({ min: 2, max: 80 }).withMessage('Name must be 2–80 characters'),
  body('email').trim().toLowerCase().isEmail().withMessage('A valid email is required'),
  passwordRule('password'),
  phoneRule,
  addressRule,
  validate,
];

const loginRules = [
  body('email').trim().toLowerCase().isEmail().withMessage('A valid email is required'),
  body('password').isString().notEmpty().withMessage('Password is required'),
  validate,
];

const profileRules = [
  body('name').optional().trim().isLength({ min: 2, max: 80 }).withMessage('Name must be 2–80 characters'),
  phoneRule,
  addressRule,
  passwordRule('newPassword', false),
  body('currentPassword').if(body('newPassword').exists()).isString().notEmpty()
    .withMessage('Current password is required to set a new one'),
  validate,
];

const doctorFields = (create) => [
  f(body('specialization'), create).custom((v) => mongoose.isValidObjectId(v)).withMessage('Select a valid specialization'),
  body('qualifications').optional().customSanitizer(toArray),
  body('experience').optional().isInt({ min: 0, max: 70 }).withMessage('Experience must be 0–70 years').toInt(),
  body('consultationFee').optional().isFloat({ min: 0, max: 100000 }).withMessage('Fee must be a positive number').toFloat(),
  body('description').optional().trim().isLength({ max: 1000 }).withMessage('Description is too long'),
  body('profileImage').optional({ values: 'falsy' }).trim().isURL({ require_protocol: true })
    .withMessage('Profile image must be a full URL (https://...)'),
  body('availableDays').optional().customSanitizer(toArray)
    .custom((a) => a.every((d) => DAYS.includes(d))).withMessage('Invalid working day'),
  body('timeSlots').optional().customSanitizer(toArray)
    .custom((a) => a.every((t) => TIME_RE.test(t))).withMessage('Time slots must look like 09:30 (24-hour HH:mm)'),
];

const doctorCreateRules = [
  body('name').trim().isLength({ min: 2, max: 80 }).withMessage('Name must be 2–80 characters'),
  body('email').trim().toLowerCase().isEmail().withMessage('A valid email is required'),
  passwordRule('password'),
  phoneRule,
  addressRule,
  ...doctorFields(true),
  validate,
];

const doctorUpdateRules = [
  body('name').optional().trim().isLength({ min: 2, max: 80 }).withMessage('Name must be 2–80 characters'),
  passwordRule('password', false),
  phoneRule,
  addressRule,
  ...doctorFields(false),
  validate,
];

// Doctor editing their own profile (specialization is admin-managed)
const doctorSelfRules = [
  body('name').optional().trim().isLength({ min: 2, max: 80 }).withMessage('Name must be 2–80 characters'),
  phoneRule,
  ...doctorFields(false).slice(1),
  validate,
];

const availabilityRules = [
  body('availableDays').customSanitizer(toArray).custom((a) => a.every((d) => DAYS.includes(d))).withMessage('Invalid working day'),
  body('timeSlots').customSanitizer(toArray).custom((a) => a.every((t) => TIME_RE.test(t))).withMessage('Time slots must look like 09:30 (24-hour HH:mm)'),
  validate,
];

const dateQueryRule = [
  param('id').isMongoId().withMessage('Invalid id'),
  query('date').custom(isValidDateStr).withMessage('date must be YYYY-MM-DD'),
  validate,
];

const appointmentRules = [
  body('doctorId').isMongoId().withMessage('Select a doctor'),
  body('date').custom(isValidDateStr).withMessage('Select a valid date (YYYY-MM-DD)'),
  body('time').matches(TIME_RE).withMessage('Select a valid time slot'),
  body('reason').trim().isLength({ min: 3, max: 500 }).withMessage('Reason must be 3–500 characters'),
  validate,
];

const statusRules = [
  param('id').isMongoId().withMessage('Invalid id'),
  body('status').isIn(STATUSES).withMessage(`Status must be one of: ${STATUSES.join(', ')}`),
  validate,
];

const specializationRules = [
  body('name').trim().isLength({ min: 2, max: 80 }).withMessage('Name must be 2–80 characters'),
  body('description').optional().trim().isLength({ max: 300 }).withMessage('Description is too long'),
  validate,
];

const adminUserUpdateRules = [
  param('id').isMongoId().withMessage('Invalid id'),
  body('role').optional().isIn(['patient', 'admin']).withMessage('Role must be patient or admin'),
  body('isActive').optional().isBoolean().withMessage('isActive must be true or false').toBoolean(),
  validate,
];

const doctorStatusRules = [
  param('id').isMongoId().withMessage('Invalid id'),
  body('isActive').isBoolean().withMessage('isActive must be true or false').toBoolean(),
  validate,
];

module.exports = {
  validate, idParam, registerRules, loginRules, profileRules, doctorCreateRules, doctorUpdateRules,
  doctorSelfRules, availabilityRules, dateQueryRule, appointmentRules, statusRules,
  specializationRules, adminUserUpdateRules, doctorStatusRules,
};
