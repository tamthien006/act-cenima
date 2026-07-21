import express from 'express';
const router = express.Router();
import { ask } from '../controllers/helpController.js';

// Ask help: tries FAQ first, then AI fallback
router.post('/ask', ask);

export default router;
