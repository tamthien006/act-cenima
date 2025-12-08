const express = require('express');
const router = express.Router();
const { listFaqs, createFaq, updateFaq, deleteFaq } = require('../controllers/faqController');

// Public search
router.get('/', listFaqs);

// Admin protected in real app; here keep open or add middleware later
router.post('/', createFaq);
router.put('/:id', updateFaq);
router.delete('/:id', deleteFaq);

module.exports = router;
