import MembershipTier from '../models/MembershipTier.js';

// GET /api/v1/membership/admin/tiers
export const listTiers = async (req, res, next) => {
  try {
    const tiers = await MembershipTier.find({}).sort({ minSpent: 1, order: 1 }).lean();
    res.status(200).json({ success: true, data: tiers });
  } catch (err) {
    next(err);
  }
};

// POST /api/v1/membership/admin/tiers
export const createTier = async (req, res, next) => {
  try {
    const body = req.body || {};
    const tier = await MembershipTier.create({
      id: body.id,
      label: body.label || body.id,
      color: body.color,
      minSpent: body.minSpent,
      discount: body.discount,
      benefits: body.benefits,
      order: body.order,
      status: body.status || 'active'
    });
    res.status(201).json({ success: true, data: tier });
  } catch (err) {
    next(err);
  }
};

// PUT /api/v1/membership/admin/tiers/:id
export const updateTier = async (req, res, next) => {
  try {
    const id = req.params.id;
    const body = req.body || {};
    const tier = await MembershipTier.findOneAndUpdate(
      { id },
      {
        label: body.label || body.id || id,
        color: body.color,
        minSpent: body.minSpent,
        discount: body.discount,
        benefits: body.benefits,
        order: body.order,
        status: body.status
      },
      { new: true, runValidators: true }
    );
    if (!tier) {
      return res.status(404).json({ success: false, message: 'Tier not found' });
    }
    res.status(200).json({ success: true, data: tier });
  } catch (err) {
    next(err);
  }
};

// DELETE /api/v1/membership/admin/tiers/:id
export const deleteTier = async (req, res, next) => {
  try {
    const id = req.params.id;
    const tier = await MembershipTier.findOneAndDelete({ id });
    if (!tier) {
      return res.status(404).json({ success: false, message: 'Tier not found' });
    }
    res.status(200).json({ success: true, data: null });
  } catch (err) {
    next(err);
  }
};
