import express from 'express';
const router = express.Router();
import { listFaqs, createFaq, updateFaq, deleteFaq } from '../controllers/faqController.js';

// Public search
router.get('/', listFaqs);

// Admin protected in real app; here keep open or add middleware later
router.post('/', createFaq);
router.put('/:id', updateFaq);
router.delete('/:id', deleteFaq);

export default router;
