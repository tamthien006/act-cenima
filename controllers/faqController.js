import Faq from '../models/Faq.js';

// List + search
export const listFaqs = async (req, res, next) => {
  try {
    const { query = '', page = 1, limit = 10 } = req.query;
    const q = String(query || '').trim();
    const pg = Math.max(1, parseInt(page));
    const lim = Math.max(1, Math.min(100, parseInt(limit)));

    let items = [];
    let total = 0;

    if (!q) {
      items = await Faq.find({})
        .sort({ updatedAt: -1 })
        .skip((pg - 1) * lim)
        .limit(lim)
        .lean();
      total = await Faq.countDocuments({});
    } else {
      // Phase 1: text-only search
      items = await Faq.find({ $text: { $search: q } }, { score: { $meta: 'textScore' } })
        .sort({ score: { $meta: 'textScore' }, updatedAt: -1 })
        .skip((pg - 1) * lim)
        .limit(lim)
        .lean()
        .catch(() => []);
      total = await Faq.countDocuments({ $text: { $search: q } }).catch(() => 0);

      // Phase 2: fallback to regex if no text hits
      if (!items || items.length === 0) {
        const regexFilter = {
          $or: [
            { question: { $regex: q, $options: 'i' } },
            { tags: { $elemMatch: { $regex: q, $options: 'i' } } }
          ]
        };
        items = await Faq.find(regexFilter)
          .sort({ updatedAt: -1 })
          .skip((pg - 1) * lim)
          .limit(lim)
          .lean();
        total = await Faq.countDocuments(regexFilter);
      }
    }

    res.status(200).json({ success: true, data: items, total, currentPage: pg });
  } catch (err) { next(err); }
};

// Create
export const createFaq = async (req, res, next) => {
  try {
    const body = { ...req.body };
    if (req.user?.id) { body.createdBy = req.user.id; body.updatedBy = req.user.id; }
    const item = await Faq.create(body);
    res.status(201).json({ success: true, data: item });
  } catch (err) { next(err); }
};

// Update
export const updateFaq = async (req, res, next) => {
  try {
    const { id } = req.params;
    const body = { ...req.body };
    if (req.user?.id) { body.updatedBy = req.user.id; }
    const item = await Faq.findByIdAndUpdate(id, body, { new: true });
    if (!item) return res.status(404).json({ success: false, message: 'FAQ not found' });
    res.status(200).json({ success: true, data: item });
  } catch (err) { next(err); }
};

// Delete
export const deleteFaq = async (req, res, next) => {
  try {
    const { id } = req.params;
    const item = await Faq.findById(id);
    if (!item) return res.status(404).json({ success: false, message: 'FAQ not found' });
    await item.deleteOne();
    res.status(200).json({ success: true, data: {} });
  } catch (err) { next(err); }
};
