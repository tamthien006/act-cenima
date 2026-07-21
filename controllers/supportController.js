import SupportRequest from '../models/SupportRequest.js';

// POST /api/v1/support
export const createSupportRequest = async (req, res, next) => {
  try {
    const { name = '', email = '', phone = '', message = '' } = req.body || {};
    const msg = String(message || '').trim();
    if (!msg) {
      return res.status(400).json({ success: false, message: 'Vui lòng nhập nội dung báo cáo' });
    }

    const doc = await SupportRequest.create({
      user: req.user ? req.user.id : undefined,
      name: name || (req.user && req.user.name) || undefined,
      email: email || (req.user && req.user.email) || undefined,
      phone: phone || (req.user && req.user.phone) || undefined,
      message: msg,
      replies: [{ from: 'user', text: msg }],
    });

    return res.status(201).json({ success: true, data: doc, message: 'Yêu cầu hỗ trợ đã được gửi' });
  } catch (err) {
    next(err);
  }
};

// GET /api/v1/support/my - list current user's requests
export const getMySupportRequests = async (req, res, next) => {
  try {
    const userId = req.user && req.user.id;
    if (!userId) {
      return res.status(401).json({ success: false, message: 'Không xác định người dùng' });
    }
    const items = await SupportRequest.find({ user: userId })
      .sort({ createdAt: -1 })
      .lean();
    return res.status(200).json({ success: true, data: items });
  } catch (err) {
    next(err);
  }
};

// GET /api/v1/support/admin - list all (for admin/staff)
export const getAllSupportRequests = async (req, res, next) => {
  try {
    const items = await SupportRequest.find()
      .sort({ createdAt: -1 })
      .lean();
    return res.status(200).json({ success: true, data: items });
  } catch (err) {
    next(err);
  }
};

// POST /api/v1/support/:id/reply - admin reply
export const replySupportRequest = async (req, res, next) => {
  try {
    const { message = '' } = req.body || {};
    const msg = String(message || '').trim();
    if (!msg) {
      return res.status(400).json({ success: false, message: 'Vui lòng nhập nội dung trả lời' });
    }
    const doc = await SupportRequest.findById(req.params.id);
    if (!doc) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy yêu cầu hỗ trợ' });
    }
    doc.replies.push({ from: 'admin', text: msg });
    doc.status = 'in_progress';
    await doc.save();
    return res.status(200).json({ success: true, data: doc, message: 'Đã gửi trả lời' });
  } catch (err) {
    next(err);
  }
};
