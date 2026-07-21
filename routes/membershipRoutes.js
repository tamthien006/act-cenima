import express from 'express';
import { protect } from '../middleware/authMiddleware.js';
import { getMyMembership, getMyPointHistory } from '../controllers/membershipController.js';

const router = express.Router();

router.get('/me', protect, getMyMembership);
router.get('/history', protect, getMyPointHistory);

export default router;
