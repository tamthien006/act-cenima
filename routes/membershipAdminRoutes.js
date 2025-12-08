const express = require('express');
const { protect, admin } = require('../middleware/authMiddleware');
const { getMembershipOverview } = require('../controllers/membershipAdminController');

const router = express.Router();

router.get('/overview', protect, admin, getMembershipOverview);

module.exports = router;
