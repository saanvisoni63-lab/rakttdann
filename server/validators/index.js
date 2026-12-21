import { body, param, query } from 'express-validator';
import { BLOOD_GROUPS } from '../models/Donor.js';
import { EMERGENCY_LEVELS } from '../models/BloodRequest.js';
import { TESTIMONIAL_STATUSES } from '../models/Testimonial.js';
import { sanitizeString } from '../middleware/validate.js';

const clean = (value) => sanitizeString(value);
const str = (field) => body(field).isString().withMessage(`${field} must be text`).trim().customSanitizer(clean);
const pincode = (field = body) =>
  field('pincode')
    .matches(/^[1-9][0-9]{5}$/)
    .withMessage('Enter a valid 6-digit PIN code');
const phone = (field = body) =>
  field('phone')
    .matches(/^[0-9]{10}$/)
    .withMessage('Phone number must be exactly 10 digits');
const bloodGroup = (field = body) =>
  field('bloodGroup')
    .isIn(BLOOD_GROUPS)
    .withMessage(`Blood group must be one of: ${BLOOD_GROUPS.join(', ')}`);

const passwordRules = () => [
  body('password')
    .isString()
    .withMessage('Password is required')
    .isLength({ min: 8 })
    .withMessage('Password must be at least 8 characters')
    .matches(/[A-Z]/)
    .withMessage('Password must contain an uppercase letter')
    .matches(/[a-z]/)
    .withMessage('Password must contain a lowercase letter')
    .matches(/[0-9]/)
    .withMessage('Password must contain a number'),
];

export const registerValidator = [
  str('name').notEmpty().withMessage('Full name is required').isLength({ max: 80 }),
  body('email').isEmail().withMessage('Enter a valid email address').normalizeEmail(),
  phone(),
  ...passwordRules(),
  body('confirmPassword')
    .optional()
    .custom((value, { req }) => !value || value === req.body.password)
    .withMessage('Passwords do not match'),
  body('role').optional().isIn(['donor', 'requester']).withMessage('Invalid account type'),
  str('state').optional().notEmpty().withMessage('State is required'),
  str('city').optional().notEmpty().withMessage('City is required'),
  pincode().optional(),
  bloodGroup().optional(),
  body('dateOfBirth').optional().isISO8601().toDate().withMessage('Enter a valid date of birth'),
  body('consent').optional().isBoolean().withMessage('Consent must be accepted'),
];

export const loginValidator = [
  body('email').isEmail().withMessage('Enter a valid email address').normalizeEmail(),
  body('password').notEmpty().withMessage('Password is required'),
];

export const forgotPasswordValidator = [
  body('email').isEmail().withMessage('Enter a valid email address').normalizeEmail(),
];

export const resetPasswordValidator = [
  body('token').notEmpty().withMessage('Reset token is required'),
  ...passwordRules(),
];

export const donorValidator = [
  str('city').notEmpty().withMessage('City is required'),
  str('state').notEmpty().withMessage('State is required'),
  pincode(),
  bloodGroup(),
  body('dateOfBirth')
    .isISO8601()
    .withMessage('Enter a valid date of birth')
    .toDate()
    .custom((value) => {
      const age = (Date.now() - value.getTime()) / (365.25 * 24 * 60 * 60 * 1000);
      if (age < 18 || age > 70) throw new Error('Donors must be between 18 and 70 years old');
      return true;
    }),
  body('gender').optional().isIn(['male', 'female', 'other', 'prefer-not-to-say']),
  str('address').optional(),
  body('lastDonationDate').optional().isISO8601().toDate(),
  body('isAvailable').optional().isBoolean(),
  body('contactConsent').optional().isBoolean(),
  body('consent')
    .isBoolean()
    .withMessage('Consent is required')
    .custom((v) => v === true)
    .withMessage('You must accept the consent declaration'),
];

export const donorUpdateValidator = [
  body('bloodGroup').optional().isIn(BLOOD_GROUPS).withMessage('Invalid blood group'),
  str('city').optional(),
  str('state').optional(),
  pincode().optional(),
  body('dateOfBirth').optional().isISO8601().toDate(),
  body('gender').optional().isIn(['male', 'female', 'other', 'prefer-not-to-say']),
  str('address').optional(),
  body('lastDonationDate').optional().isISO8601().toDate(),
  body('isAvailable').optional().isBoolean(),
  body('contactConsent').optional().isBoolean(),
  body('totalDonations').optional().isInt({ min: 0 }),
  body('verificationStatus')
    .optional()
    .isIn(['pending', 'verified', 'rejected'])
    .withMessage('Invalid verification status'),
];

export const requestValidator = [
  str('patientName').notEmpty().withMessage('Patient name is required').isLength({ max: 100 }),
  bloodGroup(),
  body('unitsRequired')
    .isInt({ min: 1, max: 20 })
    .withMessage('Units required must be between 1 and 20'),
  str('hospitalName').notEmpty().withMessage('Hospital name is required'),
  str('city').notEmpty().withMessage('Hospital city is required'),
  str('state').notEmpty().withMessage('Hospital state is required'),
  pincode(),
  body('requiredDate')
    .isISO8601()
    .withMessage('Enter a valid required date')
    .toDate()
    .custom((value) => {
      const min = Date.now() - 24 * 60 * 60 * 1000;
      if (value.getTime() < min) throw new Error('Required date cannot be in the past');
      return true;
    }),
  str('contactPerson').notEmpty().withMessage('Contact person is required'),
  body('contactNumber')
    .matches(/^[0-9]{10}$/)
    .withMessage('Contact number must be exactly 10 digits'),
  body('emergencyLevel')
    .optional()
    .isIn(EMERGENCY_LEVELS)
    .withMessage('Invalid emergency level'),
  str('additionalInformation').optional().isLength({ max: 1000 }),
];

/** Stories: only the quote is accepted from clients; identity comes from the token. */
export const testimonialValidator = [
  str('quote')
    .withMessage('Story must be text')
    .isLength({ min: 10, max: 500 })
    .withMessage('Story must be between 10 and 500 characters'),
];

export const testimonialStatusValidator = [
  body('status')
    .isIn(['approved', 'rejected'])
    .withMessage('Status must be approved or rejected'),
];

export const objectIdParam = (name = 'id') =>
  param(name).isMongoId().withMessage(`Invalid ${name}`);

export const paginationValidators = [
  query('page').optional().isInt({ min: 1 }).withMessage('Page must be a positive number'),
  query('limit').optional().isInt({ min: 1, max: 100 }).withMessage('Limit must be 1–100'),
];

export const donorSearchValidators = [
  ...paginationValidators,
  query('bloodGroup').optional().isIn(BLOOD_GROUPS).withMessage('Invalid blood group'),
  query('availability')
    .optional()
    .isIn(['true', 'false', 'all'])
    .withMessage('Invalid availability filter'),
  pincode(query).optional(),
];
