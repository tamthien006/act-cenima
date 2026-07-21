import express from 'express';
import { protect, admin } from '../middleware/authMiddleware.js';
import * as ctrl from '../controllers/userPaymentProfileController.js';

const router = express.Router();

// GET /api/v1/users/:id/payment-methods
router.get('/:id/payment-methods', protect, ctrl.getPaymentMethods);
// PUT /api/v1/users/:id/payment-methods
router.put('/:id/payment-methods', protect, ctrl.updatePaymentMethods);

// GET /api/v1/users/:id/banks
router.get('/:id/banks', protect, ctrl.getBanks);
// PUT /api/v1/users/:id/banks
router.put('/:id/banks', protect, ctrl.updateBanks);

export default router;
