const Membership = require('../models/Membership');
const mongoose = require('mongoose');
require('../models/MembershipPointLog');
require('../models/UserVoucher');

// Helper: group docs by month (YYYY-MM) and count
function groupCountByMonth(docs, dateField, outKey) {
  const map = new Map();
  for (const d of docs) {
    const dt = d[dateField];
    if (!dt) continue;
    const m = new Date(dt);
    if (Number.isNaN(m.getTime())) continue;
    const key = `${m.getFullYear()}-${String(m.getMonth() + 1).padStart(2, '0')}`;
    const entry = map.get(key) || { month: key, [outKey]: 0 };
    entry[outKey] += 1;
    map.set(key, entry);
  }
  return Array.from(map.values()).sort((a, b) => (a.month > b.month ? 1 : -1));
}

// Helper: aggregate earned / redeemed points by month
async function aggregatePointsFlowByMonth() {
  const MembershipPointLog = mongoose.model('MembershipPointLog');
  const logs = await MembershipPointLog.find({}).lean();
  const map = new Map();
  for (const l of logs) {
    const dt = l.createdAt;
    if (!dt) continue;
    const m = new Date(dt);
    if (Number.isNaN(m.getTime())) continue;
    const key = `${m.getFullYear()}-${String(m.getMonth() + 1).padStart(2, '0')}`;
    const entry = map.get(key) || { month: key, earned: 0, redeemed: 0 };
    if (l.type === 'earn') entry.earned += Math.max(0, Number(l.points || 0));
    if (l.type === 'redeem') entry.redeemed += Math.max(0, Number(l.points || 0));
    map.set(key, entry);
  }
  return Array.from(map.values()).sort((a, b) => (a.month > b.month ? 1 : -1));
}

// Local thresholds (sync with Membership model)
const TIERS = [
  { id: 'Bronze', minSpent: 0 },
  { id: 'Silver', minSpent: 2_000_000 },
  { id: 'Gold', minSpent: 7_000_000 },
  { id: 'Platinum', minSpent: 10_000_000 },
  { id: 'Diamond', minSpent: 15_000_000 },
  { id: 'Ruby', minSpent: 25_000_000 }
];

function nextTierInfoWithMinSpent(spent) {
  for (const t of TIERS) {
    if (spent < t.minSpent) {
      return { nextTier: t.id, needMore: Math.max(0, t.minSpent - spent), nextTierMinSpent: t.minSpent };
    }
  }
  return { nextTier: null, needMore: 0, nextTierMinSpent: 0 };
}

// GET /api/v1/membership/admin/overview
// Admin overview for membership system
exports.getMembershipOverview = async (req, res, next) => {
  try {
    const MembershipPointLog = mongoose.model('MembershipPointLog');
    const UserVoucher = mongoose.model('UserVoucher');

    const [members, logs, userVouchers] = await Promise.all([
      Membership.find({}).lean(),
      MembershipPointLog.find({}).lean(),
      UserVoucher.find({}).lean()
    ]);

    const totalMembers = members.length;
    const totalPoints = members.reduce((sum, m) => sum + (m.points || 0), 0);

    const tierCountsMap = new Map();
    for (const m of members) {
      const tier = m.tier || 'Bronze';
      tierCountsMap.set(tier, (tierCountsMap.get(tier) || 0) + 1);
    }
    const tierCounts = Array.from(tierCountsMap.entries()).map(([tier, count]) => ({ tier, count }));

    const totalRedeemedByPoints = logs.filter((l) => l.type === 'redeem').length;

    const NEAR_THRESHOLD = 0.1; // 10% khoảng cách đến tier tiếp theo
    let nearUpgradeCount = 0;

    for (const m of members) {
      const spent = Number(m.totalSpent || 0);
      const { nextTier, needMore, nextTierMinSpent } = nextTierInfoWithMinSpent(spent);
      if (nextTier && needMore > 0 && nextTierMinSpent > 0 && needMore <= NEAR_THRESHOLD * nextTierMinSpent) {
        nearUpgradeCount += 1;
      }
    }

    const tierPie = tierCounts.map((t) => ({ tier: t.tier, value: t.count }));
    const memberGrowthByMonth = groupCountByMonth(members, 'createdAt', 'members');
    const pointsFlowByMonth = await aggregatePointsFlowByMonth();

    return res.status(200).json({
      success: true,
      data: {
        totalMembers,
        tierCounts,
        totalPoints,
        totalRedeemedByPoints,
        nearUpgradeCount,
        downgradedCount: 0,
        tierPie,
        memberGrowthByMonth,
        pointsFlowByMonth
      }
    });
  } catch (err) {
    next(err);
  }
};
