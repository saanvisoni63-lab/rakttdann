import express from 'express';
import {
  listTestimonials,
  getMyTestimonials,
  createTestimonial,
} from '../controllers/testimonialController.js';
import { protect } from '../middleware/authMiddleware.js';
import { validate } from '../middleware/validate.js';
import { testimonialValidator } from '../validators/index.js';

const router = express.Router();

router.get('/', listTestimonials);
router.get('/mine', protect, getMyTestimonials);
router.post('/', protect, testimonialValidator, validate, createTestimonial);

export default router;
