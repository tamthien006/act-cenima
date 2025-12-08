const express = require('express');
const { protect, admin } = require('../middleware/authMiddleware');
const { listTiers, createTier, updateTier, deleteTier } = require('../controllers/membershipTierAdminController');

const router = express.Router();

router.use(protect, admin);

router.get('/', listTiers);
router.post('/', createTier);
router.put('/:id', updateTier);
router.delete('/:id', deleteTier);

module.exports = router;
