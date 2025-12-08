const express = require('express');
const router = express.Router();
const helpController = require('../controllers/helpController');

// Ask help: tries FAQ first, then AI fallback
router.post('/ask', helpController.ask);

module.exports = router;
