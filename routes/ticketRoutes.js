import express from 'express';
import { check } from 'express-validator';
import { protect, admin, staff } from '../middleware/authMiddleware.js';
import {
  getTickets,
  bookTickets,
  getUserTickets,
  cancelTicket,
  changeSeats,
  applyVoucher,
  addCombo,
  getMyTickets,
  checkinByQrCode
} from '../controllers/ticketController.js';
import Ticket from '../models/Ticket.js';
import Payment from '../models/Payment.js';

const router = express.Router();

// Inline mark as paid handler to avoid export mismatch
const markPaidHandler = async (req, res, next) => {
  try {
    const method = req.body?.method || 'cash';
    const ticket = await Ticket.findById(req.params.id);
    if (!ticket) {
      return res.status(404).json({ success: false, message: 'Ticket not found' });
    }
    if (ticket.status === 'cancelled') {
      return res.status(400).json({ success: false, message: 'Cancelled ticket cannot be paid' });
    }
    ticket.payment = ticket.payment || {};
    ticket.payment.method = method;
    ticket.payment.status = 'completed';

    ticket.payment.paidAt = new Date();
    ticket.paymentStatus = 'completed';
    ticket.status = 'confirmed';
    // Ensure no pending TTL cleanup remains
    ticket.pendingExpiresAt = undefined;
    await ticket.save();

    // Create a Payment record for dashboard revenue if not exists
    try {
      const existingPayment = await Payment.findOne({ ticketId: ticket._id, status: { $in: ['completed', 'success'] } });
      if (!existingPayment) {
        await Payment.create({
          ticketId: ticket._id,
          userId: ticket.user,
          amount: ticket.totalAmount || 0,
          method,
          status: 'completed'
        });
      }
    } catch (payErr) {
      // Log creation failure but don't block response
      console.error('Không thể tạo bản ghi thanh toán cho vé:', payErr?.message || payErr);
    }
    return res.status(200).json({ success: true, data: ticket });
  } catch (err) {
    next(err);
  }
};

// Inline update status handler (staff/admin)
const updateStatusHandler = async (req, res, next) => {
  try {
    const role = req.user?.role;
    if (!['admin', 'staff'].includes(role)) {
      return res.status(403).json({ success: false, message: 'Không có quyền cập nhật trạng thái vé' });
    }
    const { status } = req.body || {};
    const allowed = ['pending', 'confirmed', 'cancelled', 'refunded', 'expired'];
    if (!status || !allowed.includes(status)) {
      return res.status(400).json({ success: false, message: 'Trạng thái không hợp lệ' });
    }
    const ticket = await Ticket.findById(req.params.id);
    if (!ticket) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy vé' });
    }

    // Không cho chỉnh sửa trạng thái nếu vé đã hủy / hoàn tiền / hết hạn
    if (['cancelled', 'refunded', 'expired'].includes(String(ticket.status || '').toLowerCase())) {
      return res.status(400).json({
        success: false,
        message: 'Vé đã ở trạng thái cuối (đã hủy / hoàn tiền / hết hạn), không thể sửa thêm'
      });
    }

    ticket.status = status;

    if (status === 'confirmed') {
      ticket.paymentStatus = 'completed';
      ticket.payment = ticket.payment || {};
      if (ticket.payment.status !== 'completed') {
        ticket.payment.status = 'completed';
        ticket.payment.paidAt = ticket.payment.paidAt || new Date();
      }
    }
    await ticket.save();
    return res.status(200).json({ success: true, data: ticket });
  } catch (err) {
    next(err);
  }
};

// List tickets (staff/admin)
router.get('/', protect, staff, getTickets);

// Lấy vé theo token (không cần userId)
router.get('/me', protect, getMyTickets);

// Check-in bằng qrCode chuẩn của vé (dùng cho cổng check-in nhân viên)
router.post('/checkin', protect, staff, checkinByQrCode);

router.post(
  '/book',
  [
    protect,
    [
      check('scheduleId', 'Schedule ID is required').not().isEmpty(),
      check('seatNumbers', 'At least one seat is required').isArray({ min: 1 })
    ]
  ],
  bookTickets
);

// Alias for booking to support frontend calling POST /tickets
router.post(
  '/',
  [
    protect,
    [
      check('scheduleId', 'Schedule ID is required').not().isEmpty(),
      check('seatNumbers', 'At least one seat is required').isArray({ min: 1 })
    ]
  ],
  bookTickets
);

router.get('/users/:userId/tickets', protect, getUserTickets);
router.put('/:id/cancel', protect, cancelTicket);
router.put(
  '/:id/change-seats',
  [
    protect,
    [
      check('newSeats', 'At least one seat is required').isArray({ min: 1 })
    ]
  ],
  changeSeats
);

// Mark ticket as paid
router.put('/:id/paid', protect, staff, markPaidHandler);

router.put(
  '/:id/apply-voucher',
  [
    protect,
    [
      check('voucherCode', 'Voucher code is required').not().isEmpty()
    ]
  ],
  applyVoucher
);

router.put(
  '/:id/apply-combo',
  [
    protect,
    [
      check('comboId', 'Combo ID is required').not().isEmpty(),
      check('quantity', 'Quantity must be at least 1').optional().isInt({ min: 1 })
    ]
  ],
  addCombo
);

export default router;