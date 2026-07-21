import express from 'express';
const router = express.Router();
import { protect, admin, staff } from '../middleware/authMiddleware.js';
import {
  createSupportRequest,
  getMySupportRequests,
  getAllSupportRequests,
  replySupportRequest
} from '../controllers/supportController.js';

// User creates a support request
router.post('/', protect, createSupportRequest);

// User fetches own support requests
router.get('/my', protect, getMySupportRequests);

// Admin/staff: list all support requests
router.get('/admin', protect, staff, getAllSupportRequests);

// Admin/staff: reply to a support request
router.post('/:id/reply', protect, staff, replySupportRequest);

export default router;
