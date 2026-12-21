import express from 'express';
import {
  createRequest,
  getRequests,
  trackRequest,
  getRequestById,
  updateRequestStatus,
  updateRequest,
  getPublicRequests,
} from '../controllers/requestController.js';
import { protect } from '../middleware/authMiddleware.js';
import { validate } from '../middleware/validate.js';
import {
  requestValidator,
  objectIdParam,
  paginationValidators,
} from '../validators/index.js';
import { param } from 'express-validator';

const router = express.Router();

// Public, limited tracking and recent-request feeds.
router.get('/track/:requestId', param('requestId').notEmpty(), validate, trackRequest);
router.get('/public', paginationValidators, validate, getPublicRequests);

router.use(protect);

router.post('/', requestValidator, validate, createRequest);
router.get('/', paginationValidators, validate, getRequests);
router.get('/:id', objectIdParam(), validate, getRequestById);
router.put('/:id', objectIdParam(), validate, updateRequest);
router.patch('/:id/status', objectIdParam(), validate, updateRequestStatus);

export default router;
