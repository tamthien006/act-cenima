import express from 'express';
import { protect, admin } from '../middleware/authMiddleware.js';
import { getMembershipOverview } from '../controllers/membershipAdminController.js';

const router = express.Router();

router.get('/overview', protect, admin, getMembershipOverview);

export default router;
