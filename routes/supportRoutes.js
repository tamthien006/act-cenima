const express = require('express');
const router = express.Router();
const { protect, admin, staff } = require('../middleware/authMiddleware');
const supportController = require('../controllers/supportController');

// User creates a support request
router.post('/', protect, supportController.createSupportRequest);

// User fetches own support requests
router.get('/my', protect, supportController.getMySupportRequests);

// Admin/staff: list all support requests
router.get('/admin', protect, staff, supportController.getAllSupportRequests);

// Admin/staff: reply to a support request
router.post('/:id/reply', protect, staff, supportController.replySupportRequest);

module.exports = router;
