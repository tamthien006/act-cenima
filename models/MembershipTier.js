const mongoose = require('mongoose');

const membershipTierSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true, trim: true }, // ví dụ: Gold, VIP Black
    label: { type: String, trim: true },
    color: { type: String, default: '#fbbf24' },
    minSpent: { type: Number, required: true, min: 0 },
    discount: { type: Number, default: 0, min: 0, max: 100 },
    benefits: { type: String, default: '' },
    order: { type: Number, default: 0 },
    status: { type: String, enum: ['active', 'inactive'], default: 'active', index: true }
  },
  { timestamps: true }
);

module.exports = mongoose.model('MembershipTier', membershipTierSchema);
