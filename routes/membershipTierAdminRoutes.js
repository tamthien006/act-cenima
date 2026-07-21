import express from 'express';
import { protect, admin } from '../middleware/authMiddleware.js';
import { listTiers, createTier, updateTier, deleteTier } from '../controllers/membershipTierAdminController.js';

const router = express.Router();

router.use(protect, admin);

router.get('/', listTiers);
router.post('/', createTier);
router.put('/:id', updateTier);
router.delete('/:id', deleteTier);

export default router;
