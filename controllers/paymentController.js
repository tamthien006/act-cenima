import Payment from '../models/Payment.js';
import Ticket from '../models/Ticket.js';
import Schedule from '../models/Schedule.js';
import { validationResult } from 'express-validator';

export const processPayment = async (req, res, next) => {
  try {
    const { ticketId, paymentMethod, paymentDetails } = req.body;
    const userId = req.user.id;
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ 
        success: false,
        errors: errors.array() 
      });
    }
    const ticket = await Ticket.findById(ticketId);
    if (!ticket) {
      return res.status(404).json({
        success: false,
        message: 'Ticket not found'
      });
    }
    // Resolve owner user id from different possible fields
    const ownerRaw = ticket.userId || ticket.user || (ticket.userId && ticket.userId._id) || (ticket.user && ticket.user._id);
    const ownerId = ownerRaw ? String(ownerRaw) : null;
    if (ownerId && ownerId !== userId && req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to pay for this ticket'
      });
    }
    if (ticket.status !== 'pending') {
      return res.status(400).json({
        success: false,
        message: `Ticket is ${ticket.status} and cannot be paid for`
      });
    }
    if (ticket.expiresAt < new Date()) {
      return res.status(400).json({
        success: false,
        message: 'Ticket reservation has expired. Please select your seats again.'
      });
    }
    // Tính số tiền thanh toán từ vé (ưu tiên totalAmount/finalPrice/totalPrice/subtotal)
    const paymentAmount =
      ticket.totalAmount ||
      ticket.finalPrice ||
      ticket.totalPrice ||
      ticket.subtotal ||
      0;
    if (!paymentAmount || paymentAmount <= 0) {
      return res.status(400).json({
        success: false,
        message: 'Invalid payment amount for this ticket'
      });
    }

    // Map paymentMethod từ client sang field method trong Payment
    let method = paymentMethod;
    if (paymentMethod === 'credit_card') method = 'card';
    if (!method) method = 'app';

    // userId trong Payment luôn lấy từ chủ vé (ownerId) hoặc user hiện tại
    const paymentUserId = ownerId || userId;

    const payment = new Payment({
      ticketId: ticket._id,
      userId: paymentUserId,
      amount: paymentAmount,
      method,
      status: 'completed',
      paymentDetails: {
        rawResponse: paymentDetails || {},
        accountInfo: paymentDetails && paymentDetails.cardNumber
          ? `****-****-****-${String(paymentDetails.cardNumber).slice(-4)}`
          : undefined,
        provider: paymentMethod
      }
    });
    ticket.status = 'confirmed';
    ticket.paymentId = payment._id;
    ticket.confirmedAt = new Date();
    await payment.save();
    await ticket.save();
    return res.status(201).json({
      success: true,
      data: {
        paymentId: payment._id,
        amount: payment.amount,
        currency: payment.currency,
        status: payment.status,
        ticket: {
          id: ticket._id,
          movie: ticket.movieId,
          schedule: ticket.scheduleId,
          seats: ticket.seats.map(s => s.code),
          combos: ticket.combos
        }
      },
      message: 'Payment processed successfully'
    });
  } catch (err) {
    return next(err);
  }
};
export const getPaymentHistory = async (req, res, next) => {
try {
const { userId, ticketId, status, startDate, endDate, page = 1, limit = 10 } = req.query;
const query = {};
if (userId) {
if (req.user.role === 'admin' || req.user.id === userId) {
query.userId = userId;
} else {
return res.status(403).json({
success: false,
message: 'Not authorized to view these payments'
});
}
} else if (req.user.role !== 'admin') {
query.userId = req.user.id;
}
if (ticketId) {
query.ticketId = ticketId;
}
if (status) {
query.status = status;
}
if (startDate || endDate) {
query.paidAt = {};
if (startDate) query.paidAt.$gte = new Date(startDate);
if (endDate) {
const end = new Date(endDate);
end.setHours(23, 59, 59, 999);
query.paidAt.$lte = end;
}
}
const payments = await Payment.find(query)
.populate('userId', 'name email')
.populate({
path: 'ticketId',
select: 'movieId scheduleId seats combos',
populate: [
{ path: 'movieId', select: 'title posterUrl' },
{ path: 'scheduleId', select: 'startTime endTime' }
]
})
.sort({ paidAt: -1 })
.limit(limit * 1)
.skip((page - 1) * limit)
.lean();
const count = await Payment.countDocuments(query);
const formattedPayments = payments.map(payment => ({
_id: payment._id,
amount: payment.amount,
currency: payment.currency,
status: payment.status,
paymentMethod: payment.paymentMethod,
paidAt: payment.paidAt,
user: payment.userId,
ticket: {
_id: payment.ticketId._id,
movie: payment.ticketId.movieId,
schedule: payment.ticketId.scheduleId,
seats: payment.ticketId.seats,
combos: payment.ticketId.combos
}
}));
res.status(200).json({
success: true,
count: formattedPayments.length,
total: count,
totalPages: Math.ceil(count / limit),
currentPage: parseInt(page),
data: formattedPayments
});
} catch (err) {
next(err);
}
};
export const getPaymentById = async (req, res, next) => {
  try {
    const payment = await Payment.findById(req.params.id)
      .populate('userId', 'name email')
      .populate({
        path: 'ticketId',
        select: 'movieId scheduleId seats combos',
        populate: [
          { path: 'movieId', select: 'title posterUrl' },
          { path: 'scheduleId', select: 'startTime endTime' }
        ]
      });
    if (!payment) {
      return res.status(404).json({
        success: false,
        message: 'Payment not found'
      });
    }
    if (payment.userId._id.toString() !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to view this payment'
      });
    }
    const formattedPayment = {
      _id: payment._id,
      amount: payment.amount,
      currency: payment.currency,
      status: payment.status,
      paymentMethod: payment.paymentMethod,
      paidAt: payment.paidAt,
      user: payment.userId,
      ticket: {
        _id: payment.ticketId._id,
        movie: payment.ticketId.movieId,
        schedule: payment.ticketId.scheduleId,
        seats: payment.ticketId.seats,
        combos: payment.ticketId.combos
      },
      paymentDetails: {
        cardNumber: req.user.role === 'admin'
          ? payment.paymentDetails.cardNumber
          : payment.paymentDetails.cardNumber?.replace(/\d(?=\d{4})/g, '*'),
        ...Object.fromEntries(
          Object.entries(payment.paymentDetails)
            .filter(([key]) => key !== 'cardNumber' && key !== 'cvv' && key !== 'expiryDate')
        )
      }
    };
    return res.status(200).json({
      success: true,
      data: formattedPayment
    });
  } catch (err) {
    return next(err);
  }
};

export const processRefund = async (req, res, next) => {
  const session = await Payment.startSession();
  session.startTransaction();
  try {
    const { reason } = req.body;
    const reasonText = (reason || '').trim();
    if (!reasonText) {
      await session.abortTransaction();
      session.endSession();
      return res.status(400).json({
        success: false,
        message: 'Lý do hoàn tiền là bắt buộc'
      });
    }

    const payment = await Payment.findById(req.params.id).session(session);
    if (!payment) {
      await session.abortTransaction();
      session.endSession();
      return res.status(404).json({
        success: false,
        message: 'Payment not found'
      });
    }
    if (payment.status !== 'completed') {
      await session.abortTransaction();
      session.endSession();
      return res.status(400).json({
        success: false,
        message: `Payment is ${payment.status} and cannot be refunded`
      });
    }

    const ticket = await Ticket.findById(payment.ticketId).session(session);
    if (!ticket) {
      await session.abortTransaction();
      session.endSession();
      return res.status(404).json({
        success: false,
        message: 'Ticket not found'
      });
    }

    // Không cho hoàn tiền nếu vé đã bị hủy/đã hoàn tiền trước đó
    if (['cancelled', 'refunded'].includes(ticket.status)) {
      await session.abortTransaction();
      session.endSession();
      return res.status(400).json({
        success: false,
        message: 'Vé đã bị hủy hoặc hoàn tiền, không thể hoàn tiền thêm lần nữa'
      });
    }

    const schedule = await Schedule.findById(ticket.scheduleId).session(session);
    const hoursUntilShow = (schedule.startTime - new Date()) / (1000 * 60 * 60);
    if (hoursUntilShow < 2) {
      await session.abortTransaction();
      session.endSession();
      return res.status(400).json({
        success: false,
        message: 'Cannot refund ticket within 2 hours of showtime'
      });
    }

    payment.status = 'refunded';
    payment.refundedAt = new Date();
    payment.refundReason = reasonText || 'Requested by admin';
    payment.refundedBy = req.user.id;

    ticket.status = 'refunded';
    ticket.cancellationReason = reasonText;
    ticket.cancelledAt = new Date();
    ticket.cancelledBy = req.user.id;

    await payment.save({ session });
    await ticket.save({ session });
    await session.commitTransaction();
    session.endSession();

    return res.status(200).json({
      success: true,
      data: {
        paymentId: payment._id,
        amount: payment.amount,
        status: payment.status,
        refundedAt: payment.refundedAt,
        ticketId: ticket._id
      },
      message: 'Refund processed successfully. The amount will be credited back within 5-7 business days.'
    });
  } catch (err) {
    await session.abortTransaction();
    session.endSession();
    return next(err);
  }
};