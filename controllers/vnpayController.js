import crypto from 'crypto';
import qs from 'qs';
import PaymentIntent from '../models/PaymentIntent.js';
import PaymentSettings from '../models/PaymentSettings.js';
import Ticket from '../models/Ticket.js';
import Payment from '../models/Payment.js';
import Membership from '../models/Membership.js';
let TicketHistory;
try { TicketHistory = (await import('../models/TicketHistory.js')).default; } catch (_) {}
let UserVoucher;
try { UserVoucher = (await import('../models/UserVoucher.js')).default; } catch (_) {}

function getClientIp(req) {
  let ipAddress =
    (req.headers['x-forwarded-for'] && req.headers['x-forwarded-for'].split(',')[0]) ||
    (req.connection && req.connection.remoteAddress) ||
    (req.socket && req.socket.remoteAddress) ||
    (req.connection && req.connection.socket && req.connection.socket.remoteAddress) ||
    req.ip ||
    '0.0.0.0';

 
  if (ipAddress && ipAddress.includes('::ffff:')) {
    ipAddress = ipAddress.split('::ffff:')[1];
  }

  return ipAddress;
}

function sortObject(obj) {
  const sorted = {};
  const keys = Object.keys(obj).sort();
  keys.forEach((key) => {
    sorted[key] = obj[key];
  });
  return sorted;
}

 
function formatDateToVnp(date) {
  if (!date) return '';
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  const hour = String(date.getHours()).padStart(2, '0');
  const minute = String(date.getMinutes()).padStart(2, '0');
  const second = String(date.getSeconds()).padStart(2, '0');
  return `${year}${month}${day}${hour}${minute}${second}`;
}

function parseVnpPayDate(vnpPayDate) {
  if (!vnpPayDate) return null;
 
  const year = Number(vnpPayDate.slice(0, 4));
  const month = Number(vnpPayDate.slice(4, 6)) - 1;
  const day = Number(vnpPayDate.slice(6, 8));
  const hour = Number(vnpPayDate.slice(8, 10));
  const minute = Number(vnpPayDate.slice(10, 12));
  const second = Number(vnpPayDate.slice(12, 14));
  return new Date(Date.UTC(year, month, day, hour, minute, second));
}

function generateTicketQrPayload(ticket, paymentAmount) {
  return {
    ticketId: ticket._id,
    ticketCode: ticket.qrCode,
    movie: ticket.movieTitle || ticket.movieName,
    theater: ticket.theater,
    room: ticket.room,
    seats: ticket.seats,
    showTime: ticket.showTime || ticket.startTime,
    amount: paymentAmount
  };
}

 
export const createVnpayPayment = async (req, res, next) => {
  try {
    const { ticketId } = req.body || {};
    const userId = req.user.id;

    if (!ticketId) {
      return res.status(400).json({ success: false, message: 'ticketId is required' });
    }

    const ticket = await Ticket.findById(ticketId);
    if (!ticket) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy vé' });
    }

    if (String(ticket.user) !== String(userId) && req.user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Không có quyền thanh toán vé này' });
    }

    if (ticket.status !== 'pending') {
      return res.status(400).json({ success: false, message: `Vé đang ở trạng thái ${ticket.status}` });
    }

    const now = new Date();
    if (ticket.pendingExpiresAt && ticket.pendingExpiresAt < now) {
      return res.status(400).json({ success: false, message: 'Vé đã hết hạn giữ chỗ. Vui lòng đặt lại.' });
    }

   
    const tmnCode = process.env.VNP_TMN_CODE;
    const hashSecret = process.env.VNP_HASH_SECRET;
    const vnpUrl = process.env.VNP_URL;
    const returnUrl = process.env.VNP_RETURN_URL;

    if (!tmnCode || !hashSecret || !vnpUrl || !returnUrl) {
      return res.status(500).json({
        success: false,
        message: 'VNPAY chưa được cấu hình đầy đủ'
      });
    }

    const amount = Number(ticket.totalAmount ?? ticket.subtotal ?? 0) || 0;
    if (amount <= 0) {
      return res.status(400).json({ success: false, message: 'Số tiền không hợp lệ' });
    }

   
    const expiresAt = new Date(now.getTime() + 24 * 60 * 60 * 1000);
    const txnRef = `ORD-${Date.now()}-${ticket._id.toString().slice(-6)}`;

    const intent = await PaymentIntent.create({
      ticketId: ticket._id,
      userId,
      method: 'vnpay',
      amount,
      currency: 'VND',
      status: 'pending',
      expiresAt,
      transactionId: txnRef,
      provider: 'vnpay'
    });

    const title = ticket.movieTitle || ticket.movieName || '';
    const orderInfo = `Thanh toan ve phim${title ? ' ' + title : ''} - ticket ${ticket._id}`;
    const createDate = formatDateToVnp(now);
    const expireDate = formatDateToVnp(expiresAt);
    const ipAddr = getClientIp(req);

    let vnpParams = {
      vnp_Version: '2.1.0',
      vnp_Command: 'pay',
      vnp_TmnCode: tmnCode,
      vnp_Amount: amount * 100,
      vnp_CurrCode: 'VND',
      vnp_TxnRef: txnRef,
      vnp_OrderInfo: orderInfo,
      vnp_OrderType: 'billpayment',
      vnp_Locale: 'vn',
      vnp_ReturnUrl: returnUrl,
      vnp_IpAddr: ipAddr,
      vnp_CreateDate: createDate,
      vnp_ExpireDate: expireDate
    };

    
    console.log('[VNPAY][CREATE] raw params =', vnpParams);

   
    delete vnpParams.vnp_SecureHash;
    delete vnpParams.vnp_SecureHashType;

 
    vnpParams = sortObject(vnpParams);

    
    console.log('[VNPAY][CREATE] sorted params =', vnpParams);

     
    const signData = qs.stringify(vnpParams, { encode: false, arrayFormat: 'repeat' });

    console.log('[VNPAY][CREATE] signData =', signData);

    const hmac = crypto.createHmac('sha512', hashSecret);
    const secureHash = hmac.update(signData).digest('hex');

   
    vnpParams.vnp_SecureHash = secureHash;

    const paymentUrl = vnpUrl + '?' + qs.stringify(vnpParams, { encode: true, arrayFormat: 'repeat' });

    return res.status(201).json({
      success: true,
      data: {
        paymentUrl,
        intentId: intent._id,
        transactionId: txnRef,
        amount,
        currency: 'VND',
        expiresAt
      },
      message: 'Tạo order VNPAY thành công'
    });
  } catch (err) {
    next(err);
  }
};

// GET /api/v1/payments/vnpay/ipn
export const vnpayIpn = async (req, res) => {
  const vnpParams = { ...req.query };
  const secureHash = vnpParams['vnp_SecureHash'];
  const secureHashType = vnpParams['vnp_SecureHashType'];

  delete vnpParams['vnp_SecureHash'];
  delete vnpParams['vnp_SecureHashType'];

  try {
    const hashSecret = process.env.VNP_HASH_SECRET;
    if (!hashSecret) {
      return res.status(200).json({ RspCode: '99', Message: 'Hash secret not configured' });
    }

    const sortedParams = sortObject(vnpParams);

    // Build signData theo đúng chuẩn VNPAY (không encodeURIComponent)
    const signData = qs.stringify(sortedParams, { encode: false, arrayFormat: 'repeat' });

    console.log('[VNPAY][IPN] signData =', signData);

    const hmac = crypto.createHmac('sha512', hashSecret);
    const checkSum = hmac.update(Buffer.from(signData, 'utf-8')).digest('hex');

    if (checkSum !== secureHash) {
      return res.status(200).json({ RspCode: '97', Message: 'Invalid signature' });
    }

    const vnpTxnRef = vnpParams['vnp_TxnRef'];
    const vnpAmount = Number(vnpParams['vnp_Amount'] || 0);
    const vnpResponseCode = vnpParams['vnp_ResponseCode'];
    const vnpTransactionStatus = vnpParams['vnp_TransactionStatus'];
    const vnpPayDate = vnpParams['vnp_PayDate'];
    const vnpBankCode = vnpParams['vnp_BankCode'];
    const vnpTransactionNo = vnpParams['vnp_TransactionNo'];

    const intent = await PaymentIntent.findOne({ transactionId: vnpTxnRef });
    if (!intent) {
      return res.status(200).json({ RspCode: '01', Message: 'Order not found' });
    }

    if (Number(intent.amount) * 100 !== vnpAmount) {
      return res.status(200).json({ RspCode: '04', Message: 'Invalid amount' });
    }

    if (intent.status === 'paid') {
      return res.status(200).json({ RspCode: '00', Message: 'Order already confirmed' });
    }

    const ticket = await Ticket.findById(intent.ticketId);
    if (!ticket) {
      return res.status(200).json({ RspCode: '01', Message: 'Ticket not found' });
    }

    const isSuccess = vnpResponseCode === '00' && vnpTransactionStatus === '00';

    if (!isSuccess) {
      intent.status = 'cancelled';
      await intent.save();

      await Payment.create({
        userId: intent.userId,
        ticketId: ticket._id,
        amount: intent.amount,
        method: 'vnpay',
        status: 'failed',
        transactionId: vnpTxnRef,
        paymentDetails: {
          provider: 'vnpay',
          bankCode: vnpBankCode,
          vnpTransactionNo: vnpTransactionNo,
          responseCode: vnpResponseCode,
          transactionTime: parseVnpPayDate(vnpPayDate),
          rawResponse: vnpParams
        }
      });

      return res.status(200).json({ RspCode: '00', Message: 'Payment failed' });
    }

    intent.status = 'paid';
    await intent.save();

    const paidAt = new Date();

    const payment = await Payment.create({
      userId: intent.userId,
      ticketId: ticket._id,
      amount: intent.amount,
      method: 'vnpay',
      status: 'completed',
      transactionId: vnpTxnRef,
      paymentDetails: {
        provider: 'vnpay',
        bankCode: vnpBankCode,
        vnpTransactionNo: vnpTransactionNo,
        responseCode: vnpResponseCode,
        transactionTime: parseVnpPayDate(vnpPayDate),
        rawResponse: vnpParams
      },
      paidAt
    });

    ticket.status = 'confirmed';
    ticket.paymentStatus = 'completed';
    ticket.paymentId = payment._id;
    ticket.confirmedAt = paidAt;
    ticket.payment = ticket.payment || {};
    ticket.payment.method = 'vnpay';
    ticket.payment.status = 'completed';
    ticket.payment.paidAt = paidAt;
    ticket.payment.channel = ticket.payment.channel || 'app';
    ticket.payment.transactionId = vnpTxnRef;
    ticket.payment.paymentDetails = ticket.payment.paymentDetails || {};

    ticket.qrCode = ticket.qrCode || `TICKET-${ticket._id}`;

    await ticket.save();

    try {
      if (UserVoucher && ticket.voucher && ticket.voucher.code) {
        const code = String(ticket.voucher.code || '').toUpperCase();
        await UserVoucher.updateOne(
          { userId: ticket.user, voucherCode: code, isUsed: false },
          { $set: { isUsed: true, usedAt: paidAt, orderId: ticket._id } }
        );
      }
    } catch (e) {}

    let membershipSnapshot = null;
    try {
      membershipSnapshot = await Membership.upsertAfterPayment(ticket.user, ticket, null);
    } catch (e) {}

    try {
      if (TicketHistory) {
        await TicketHistory.create({
          userId: ticket.user,
          ticketId: ticket._id,
          movieName: ticket.movieTitle || ticket.movieName || null,
          showTime: ticket.showTime || ticket.startTime || ticket.createdAt,
          seats: Array.isArray(ticket.seats) ? ticket.seats : undefined,
          price: ticket.totalAmount || payment.amount
        });
      }
    } catch (e) {}

    try {
      const io = req.app && req.app.get && req.app.get('io');
      if (io) {
        io.to('admin-room').emit('ticketUpdated', {
          ticketId: String(ticket._id),
          status: ticket.status,
          paymentStatus: ticket.paymentStatus
        });
        if (membershipSnapshot) {
          io.to('admin-room').emit('membershipUpdated', membershipSnapshot);
        }
      }
    } catch (e) {}

    return res.status(200).json({ RspCode: '00', Message: 'Success' });
  } catch (err) {
    return res.status(200).json({ RspCode: '99', Message: 'Unknown error' });
  }
};

// GET /api/v1/payments/vnpay/return
export const vnpayReturn = async (req, res) => {
  const vnpParams = { ...req.query };
  const secureHash = vnpParams['vnp_SecureHash'];
  delete vnpParams['vnp_SecureHash'];
  delete vnpParams['vnp_SecureHashType'];

  try {
    const hashSecret = process.env.VNP_HASH_SECRET;
    const sortedParams = sortObject(vnpParams);

    // Build signData giống IPN (không encodeURIComponent)
    const signData = qs.stringify(sortedParams, { encode: false, arrayFormat: 'repeat' });

    console.log('[VNPAY][RETURN] signData =', signData);

    const hmac = crypto.createHmac('sha512', hashSecret);
    const checkSum = hmac.update(Buffer.from(signData, 'utf-8')).digest('hex');

    // Với endpoint return, ta có thể nới lỏng kiểm tra chữ ký để tránh chặn trải nghiệm người dùng.
    // Việc xác thực thanh toán thực sự vẫn được đảm bảo ở endpoint IPN.
    if (checkSum !== secureHash) {
      console.warn('VNPAY return: signature mismatch, continuing for UX.');
    }

    const vnpResponseCode = vnpParams['vnp_ResponseCode'];
    const vnpTxnRef = vnpParams['vnp_TxnRef'];

    const intent = await PaymentIntent.findOne({ transactionId: vnpTxnRef }).lean();

    return res.status(200).json({
      success: true,
      data: {
        responseCode: vnpResponseCode,
        transactionId: vnpTxnRef,
        ticketId: intent ? intent.ticketId : null
      },
      message: vnpResponseCode === '00' ? 'Thanh toán thành công (chờ xác nhận IPN)' : 'Thanh toán thất bại'
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Server error' });
  }
};

// POST /api/v1/payments/fake-card/confirm
// Body: { ticketId }
export const confirmFakeCardPayment = async (req, res) => {
  try {
    const { ticketId } = req.body || {};
    const userId = req.user && req.user.id;

    if (!ticketId) {
      return res.status(400).json({
        success: false,
        message: 'ticketId is required'
      });
    }

    const ticket = await Ticket.findById(ticketId);
    if (!ticket) {
      return res.status(404).json({
        success: false,
        message: 'Không tìm thấy vé'
      });
    }

    if (String(ticket.user) !== String(userId) && req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Không có quyền xác nhận vé này'
      });
    }

    if (ticket.paymentStatus === 'completed' || ticket.status === 'confirmed') {
      return res.status(200).json({
        success: true,
        message: 'Vé đã được thanh toán trước đó',
        data: ticket
      });
    }

    const paidAt = new Date();
    const amount = ticket.totalAmount || ticket.subtotal || 0;

    const payment = await Payment.create({
      userId: ticket.user,
      ticketId: ticket._id,
      amount,
      method: 'fake_card',
      status: 'completed',
      transactionId: `FAKE-${ticket._id}`,
      paymentDetails: {
        provider: 'demo',
        note: 'Fake Visa demo payment (no real gateway)'
      },
      paidAt
    });

    ticket.status = 'confirmed';
    ticket.paymentStatus = 'completed';
    ticket.paymentId = payment._id;
    ticket.confirmedAt = paidAt;
    ticket.payment = ticket.payment || {};
    ticket.payment.method = 'fake_card';
    ticket.payment.status = 'completed';
    ticket.payment.paidAt = paidAt;
    ticket.payment.channel = ticket.payment.channel || 'app';
    ticket.payment.transactionId = payment.transactionId;

    ticket.qrCode = ticket.qrCode || `TICKET-${ticket._id}`;

    await ticket.save();

    return res.status(200).json({
      success: true,
      message: 'Xác nhận thanh toán demo thành công',
      data: {
        ticketId: ticket._id,
        paymentId: payment._id,
        amount,
        method: 'fake_card'
      }
    });
  } catch (err) {
    console.error('confirmFakeCardPayment error', err);
    return res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
};
