const Promotion = require('../models/Promotion');
const Ticket = require('../models/Ticket');
const { validationResult } = require('express-validator');

// @desc    Get active promotions
// @route   GET /api/v1/promotions/active
// @access  Public
exports.getActivePromotions = async (req, res, next) => {
  try {
    const currentDate = new Date();
    const { applicableTo } = req.query || {};

    const query = {
      isActive: true,
      startDate: { $lte: currentDate },
      endDate: { $gte: currentDate }
    };
    if (applicableTo) {
      query.$or = [
        { 'metadata.category': applicableTo },
        { applicableTo: applicableTo },
        { 'applicableTo.category': applicableTo }
      ];
    }

    const promotions = await Promotion.find(query).sort({ startDate: 1 });

    res.status(200).json({
      success: true,
      count: promotions.length,
      data: promotions
    });
  } catch (err) {
    next(err);
  }
};

exports.getPromotions = async (req, res, next) => {
  try {
    const { status, type, applicableTo, page = 1, limit = 10 } = req.query;

    const now = new Date();
    const query = {};
    if (type) query.type = type;
    if (applicableTo) {
      query.$or = [
        { 'metadata.category': applicableTo },
        { applicableTo: applicableTo },
        { 'applicableTo.category': applicableTo }
      ];
    }

    if (status && status !== 'all') {
      if (status === 'active') {
        query.isActive = true;
        query.startDate = { $lte: now };
        query.endDate = { $gte: now };
      } else if (status === 'expired') {
        query.endDate = { $lt: now };
      } else if (status === 'upcoming') {
        query.startDate = { $gt: now };
      }
    }
    const pageNum = parseInt(page);
    const lim = parseInt(limit);
    const promotions = await Promotion.find(query)
      .sort({ startDate: -1, createdAt: -1 })
      .limit(lim)
      .skip((pageNum - 1) * lim);
    const count = await Promotion.countDocuments(query);
    res.status(200).json({
      success: true,
      count: promotions.length,
      total: count,
      totalPages: Math.ceil(count / lim),
      currentPage: pageNum,
      data: promotions
    });
  } catch (err) {
    next(err);
  }
};

exports.getActivePromotions = async (req, res, next) => {
try {
const now = new Date();
const query = {
isActive: true,
startDate: { $lte: now },
endDate: { $gte: now }
};
// Filter out promotions that have reached max uses
const allPromotions = await Promotion.find(query)
.sort({ startDate: -1, createdAt: -1 });
// Filter promotions that haven't reached max uses
const promotions = allPromotions.filter(promo => {
if (promo.maxUses && promo.currentUses >= promo.maxUses) {
return false;
}
return true;
});
res.status(200).json({
success: true,
count: promotions.length,
data: promotions
});
} catch (err) {
next(err);
}
};
exports.getPromotionById = async (req, res, next) => {
try {
const promotion = await Promotion.findById(req.params.id);
if (!promotion) {
return res.status(404).json({
success: false,
message: 'Promotion not found'
});
}
res.status(200).json({
success: true,
data: promotion
});
} catch (err) {
next(err);
}
};

exports.createPromotion = async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, errors: errors.array() });
    }
    // Chuẩn hóa payload
    const body = { ...req.body };

    if (!body.type && body.discountType) {
      body.type = body.discountType === 'percentage' ? 'percent' : body.discountType;
    }
    if (typeof body.value === 'undefined' && typeof body.discountValue !== 'undefined') {
      body.value = body.discountValue;
    }
    if (typeof body.minOrderAmount === 'undefined' && typeof body.minPurchase !== 'undefined') {
      body.minOrderAmount = body.minPurchase;
    }
    if (typeof body.maxUses === 'undefined' && typeof body.usageLimit !== 'undefined' && body.usageLimit !== 'unlimited') {
      body.maxUses = Number(body.usageLimit) || undefined;
    }
    // Map applicableTo (string) -> metadata.category để lưu ổn định
    if (typeof body.applicableTo === 'string' && body.applicableTo.trim()) {
      body.metadata = body.metadata || {};
      body.metadata.category = body.applicableTo.trim();
    }

    if (req.user && req.user.id) {
      body.createdBy = body.createdBy || req.user.id;
      body.updatedBy = req.user.id;
    }
    const promotion = await Promotion.create(body);
    res.status(201).json({ success: true, data: promotion });
  } catch (err) {
    next(err);
  }
};

exports.updatePromotion = async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, errors: errors.array() });
    }
    let promotion = await Promotion.findById(req.params.id);
    if (!promotion) {
      return res.status(404).json({ success: false, message: 'Promotion not found' });
    }
    if (req.body.code && req.body.code !== promotion.code) {
      return res.status(400).json({ success: false, message: 'Promotion code cannot be changed' });
    }
    const update = { ...req.body };

    if (!update.type && update.discountType) {
      update.type = update.discountType === 'percentage' ? 'percent' : update.discountType;
    }
    if (typeof update.value === 'undefined' && typeof update.discountValue !== 'undefined') {
      update.value = update.discountValue;
    }
    if (typeof update.minOrderAmount === 'undefined' && typeof update.minPurchase !== 'undefined') {
      update.minOrderAmount = update.minPurchase;
    }
    if (typeof update.maxUses === 'undefined' && typeof update.usageLimit !== 'undefined' && update.usageLimit !== 'unlimited') {
      update.maxUses = Number(update.usageLimit) || undefined;
    }
    // Map applicableTo (string) -> metadata.category
    if (typeof update.applicableTo === 'string' && update.applicableTo.trim()) {
      update.metadata = update.metadata || {};
      update.metadata.category = update.applicableTo.trim();
    }

    if (req.user && req.user.id) {
      update.updatedBy = req.user.id;
    }
    promotion = await Promotion.findByIdAndUpdate(req.params.id, update, { new: true, runValidators: true });
    res.status(200).json({ success: true, data: promotion });
  } catch (err) {
    next(err);
  }
};

exports.deletePromotion = async (req, res, next) => {
  try {
    const promotion = await Promotion.findById(req.params.id);
    if (!promotion) {
      return res.status(404).json({
        success: false,
        message: 'Promotion not found'
      });
    }

    const ticketCount = await Ticket.countDocuments({ 'voucher.code': promotion.code });

    if (ticketCount > 0) {
      // Nếu đã từng được dùng trong vé: không xóa cứng, chỉ vô hiệu hóa
      promotion.isActive = false;
      if (typeof promotion.status !== 'undefined') {
        promotion.status = 'inactive';
      }
      await promotion.save();
      return res.status(200).json({
        success: true,
        message: 'Promotion has been deactivated because it has already been used in tickets.',
        data: promotion
      });
    }

    // Chưa từng dùng trong vé: cho phép xóa hẳn
    await Promotion.deleteOne({ _id: req.params.id });
    return res.status(200).json({
      success: true,
      data: {}
    });
  } catch (err) {
    next(err);
  }
};

exports.getPromotionStats = async (req, res, next) => {
  try {
    const promo = await Promotion.findById(req.params.id).lean();
    if (!promo) {
      return res.status(404).json({ success: false, message: 'Promotion not found' });
    }
    // Tickets đã xác nhận có dùng voucher code này
    const tickets = await Ticket.find({
      status: { $in: ['confirmed'] },
      'voucher.code': promo.code
    })
      .populate('user', 'name email')
      .select('user totalAmount discount createdAt')
      .lean();

    const totalUses = tickets.length;
    const totalDiscount = tickets.reduce((sum, t) => sum + (Number(t.discount || 0) || 0), 0);

    return res.status(200).json({
      success: true,
      data: {
        promotion: { id: promo._id, code: promo.code, name: promo.name },
        totalUses,
        totalDiscount,
        tickets
      }
    });
  } catch (err) {
    next(err);
  }
};

exports.getPromotionOverview = async (req, res, next) => {
  try {
    const { from, to, limit = 5 } = req.query;
    const match = {
      status: { $in: ['confirmed'] },
      'voucher.code': { $exists: true, $ne: null }
    };
    if (from || to) {
      match.createdAt = {};
      if (from) { const s = new Date(from); s.setHours(0,0,0,0); match.createdAt.$gte = s; }
      if (to) { const e = new Date(to); e.setHours(23,59,59,999); match.createdAt.$lte = e; }
    }

    const pipeline = [
      { $match: match },
      { $group: {
          _id: '$voucher.code',
          uses: { $sum: 1 },
          totalDiscount: { $sum: { $ifNull: ['$discount', 0] } },
          totalAmount: { $sum: { $ifNull: ['$totalAmount', 0] } }
        }
      },
      { $sort: { uses: -1 } },
      { $limit: Math.max(1, Math.min(50, parseInt(limit) || 5)) }
    ];

    const rows = await Ticket.aggregate(pipeline);
    // attach promotion names
    const codes = rows.map(r => r._id);
    const promos = await Promotion.find({ code: { $in: codes } }).select('code name').lean();
    const nameMap = new Map(promos.map(p => [p.code, p.name]));
    const items = rows.map(r => ({ code: r._id, name: nameMap.get(r._id) || r._id, uses: r.uses, totalDiscount: r.totalDiscount, totalAmount: r.totalAmount }));

    return res.status(200).json({ success: true, data: { items } });
  } catch (err) {
    next(err);
  }
};

exports.validatePromotion = async (req, res, next) => {
try {
const { code } = req.params;
const { userId, movieId, totalAmount } = req.query;
const promotion = await Promotion.findOne({
code,
status: 'active',
startDate: { $lte: new Date() },
endDate: { $gte: new Date() }
});
if (!promotion) {
return res.status(404).json({
success: false,
message: 'Invalid or expired promotion code'
});
}
if (userId && promotion.usageLimit === 'single') {
const usedPromo = await Ticket.findOne({
userId,
'voucher.code': code,
status: { $in: ['confirmed', 'pending'] }
});
if (usedPromo) {
return res.status(400).json({
success: false,
message: 'You have already used this promotion code'
});
}
}
if (movieId && promotion.applicableMovies && promotion.applicableMovies.length > 0) {
const isValidForMovie = promotion.applicableMovies.some(id => id.toString() === movieId);
if (!isValidForMovie) {
return res.status(400).json({
success: false,
message: 'This promotion is not valid for the selected movie'
});
}
}
if (totalAmount && promotion.minPurchase && parseFloat(totalAmount) < promotion.minPurchase) {
return res.status(400).json({
success: false,
message: `Minimum purchase of ${promotion.minPurchase} VND required to use this promotion`
});
}
const exampleAmount = 100000;
let discountAmount = 0;
if (promotion.discountType === 'percentage') {
discountAmount = (exampleAmount * promotion.discountValue) / 100;
if (promotion.maxDiscount && discountAmount > promotion.maxDiscount) {
discountAmount = promotion.maxDiscount;
}
} else {
discountAmount = Math.min(promotion.discountValue, exampleAmount);
}
res.status(200).json({
success: true,
data: {
...promotion.toObject(),
exampleDiscount: {
originalAmount: exampleAmount,
discountAmount,
finalAmount: exampleAmount - discountAmount
}
}
});
} catch (err) {
next(err);
}
};