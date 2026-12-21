import express from 'express';
import {
  dashboard,
  listUsers,
  listDonors,
  listRequests,
  updateUser,
  deleteUser,
  exportCsv,
  listMessages,
  markMessageRead,
  listTestimonials,
  updateTestimonialStatus,
} from '../controllers/adminController.js';
import { updateDonorProfile } from '../controllers/donorController.js';
import { updateRequestStatus } from '../controllers/requestController.js';
import { protect, authorize } from '../middleware/authMiddleware.js';
import { validate } from '../middleware/validate.js';
import {
  objectIdParam,
  paginationValidators,
  donorUpdateValidator,
  testimonialStatusValidator,
} from '../validators/index.js';
import { body } from 'express-validator';

const router = express.Router();

router.use(protect);
router.use(authorize('admin'));

router.get('/dashboard', dashboard);
router.get('/users', paginationValidators, validate, listUsers);
router.get('/donors', paginationValidators, validate, listDonors);
router.get('/requests', paginationValidators, validate, listRequests);
router.get('/messages', paginationValidators, validate, listMessages);
router.get('/testimonials', paginationValidators, validate, listTestimonials);
router.get('/export', exportCsv);

router.patch('/messages/:id/read', objectIdParam(), validate, markMessageRead);
router.patch(
  '/testimonials/:id',
  objectIdParam(),
  testimonialStatusValidator,
  validate,
  updateTestimonialStatus,
);
router.patch('/users/:id', objectIdParam(), validate, updateUser);
router.delete('/users/:id', objectIdParam(), validate, deleteUser);
router.patch('/donors/:id', objectIdParam(), donorUpdateValidator, validate, updateDonorProfile);
router.patch(
  '/requests/:id/status',
  objectIdParam(),
  body('status').notEmpty(),
  validate,
  updateRequestStatus,
);

export default router;
