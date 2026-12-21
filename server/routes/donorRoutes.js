import express from 'express';
import {
  searchDonors,
  recentDonors,
  getDonorById,
  getMyDonorProfile,
  createDonorProfile,
  updateDonorProfile,
  updateAvailability,
  getDonorContact,
  requestContact,
} from '../controllers/donorController.js';
import { protect, authorize, optionalAuth } from '../middleware/authMiddleware.js';
import { validate } from '../middleware/validate.js';
import {
  donorValidator,
  donorUpdateValidator,
  donorSearchValidators,
  objectIdParam,
} from '../validators/index.js';

const router = express.Router();

router.get('/', donorSearchValidators, validate, searchDonors);
router.get('/recent', recentDonors);
router.get('/:id', optionalAuth, objectIdParam(), validate, getDonorById);

// Everything below requires an authenticated account.
router.use(protect);

router.get('/me/profile', getMyDonorProfile);
router.patch('/availability', updateAvailability);
router.post('/', donorValidator, validate, createDonorProfile);
router.get('/:id/contact', objectIdParam(), validate, getDonorContact);
router.post('/:id/contact-request', objectIdParam(), validate, requestContact);
router.put('/:id', objectIdParam(), donorUpdateValidator, validate, updateDonorProfile);

export default router;
