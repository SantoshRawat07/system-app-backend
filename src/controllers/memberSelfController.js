import Member from '../models/Member.js';
import Customer from '../models/Customer.js';
import Purchase from '../models/Purchase.js';
import Withdrawal from '../models/Withdrawal.js';
import { accruedSplit, getBonusSettings, round2, savingsInterest, splitWithdrawal } from '../utils/bonus.js';
import { getTotalShares, percentOf } from '../utils/company.js';
import MemberRecord from '../models/MemberRecord.js';
import { downlineIds } from '../utils/team.js';
import { badRequest, notFound } from '../utils/ApiError.js';

// A logged-in member sees only their own record and the customers who joined through them.
export async function me(req, res) {
  const m = req.user;
  const [total, settings, customerCount, comm] = await Promise.all([
    getTotalShares(), getBonusSettings(),
    Customer.countDocuments({ memberId: m._id }),
    Withdrawal.aggregate([{ $match: { memberId: m._id, memberAmount: { $gt: 0 } } }, { $group: { _id: '$status', amount: { $sum: '$memberAmount' } } }]),
  ]);
  const ids = await Customer.find({ memberId: m._id }).distinct('_id');
  const acc = await accruedSplit({ customerId: { $in: ids } }, settings);
  const start = new Date(); start.setHours(0, 0, 0, 0);
  const [pm] = await Purchase.aggregate([{ $match: { status: 'active', repMemberId: m._id } }, { $group: { _id: null, mem: { $sum: '$memberAmount' }, rep: { $sum: '$repAmount' }, today: { $sum: { $cond: [{ $gte: ['$createdAt', start] }, { $add: ['$memberAmount', '$repAmount'] }, 0] } } } }]);
  const intro = splitWithdrawal(acc.total.bonus, settings, true).memberAmount, introToday = splitWithdrawal(acc.today.bonus, settings, true).memberAmount;
  res.json({
    success: true,
    member: m,
    shareholding: { shareKitta: m.shareKitta, totalShares: total, percent: percentOf(m.shareKitta, total) },
    earnings: {
      total: round2(intro + (pm?.mem || 0) + (pm?.rep || 0)), today: round2(introToday + (pm?.today || 0)), memberBonus: intro, rep: round2((pm?.mem || 0) + (pm?.rep || 0)),
      keeps: round2(((intro + (pm?.mem || 0) + (pm?.rep || 0)) * settings.memberOwnShare) / 100), ownShare: settings.memberOwnShare,
      customerSpent: acc.total.spent, customerCount, memberShare: settings.memberShare,
      memberBonusRate: settings.memberBonusRate, repRate: settings.repRate,
    },
  });
}

// Customers who joined through this member, with their purchases and the member's share of each customer's bonus.
export async function myCustomers(req, res) {
  const s = await getBonusSettings();
  const teamIds = req.query.scope === 'team' ? await downlineIds(req.user._id) : [];
  const customers = await Customer.find({ memberId: { $in: [req.user._id, ...teamIds] } }).sort({ createdAt: -1 }).select('fullName customerNo phone email status createdAt referredBy memberId').populate('memberId', 'fullName memberCode').lean();
  const stats = await Purchase.aggregate([
    { $match: { status: 'active', customerId: { $in: customers.map((c) => c._id) } } },
    { $group: { _id: '$customerId', spent: { $sum: '$totalAmount' }, bonus: { $sum: '$bonusAmount' }, rep: { $sum: '$repAmount' }, mem: { $sum: '$memberAmount' }, count: { $sum: 1 } } },
  ]);
  const map = Object.fromEntries(stats.map((x) => [String(x._id), x]));
  // Arrange the chain as a tree: customers without a referrer first, each followed by the people who joined through them.
  const byId = new Map(customers.map((c) => [String(c._id), c]));
  const kids = new Map();
  for (const c of customers) {
    const p = c.referredBy && byId.has(String(c.referredBy)) ? String(c.referredBy) : '';
    kids.set(p, [...(kids.get(p) || []), c]);
  }
  const ordered = [];
  const walk = (key, level) => { for (const c of (kids.get(key) || []).slice().reverse()) { ordered.push({ ...c, level, via: byId.get(String(c.referredBy)) ? { fullName: byId.get(String(c.referredBy)).fullName, customerNo: byId.get(String(c.referredBy)).customerNo } : null }); walk(String(c._id), level + 1); } };
  walk('', 0);
  const items = ordered.map((c) => {
    const x = map[String(c._id)] || { spent: 0, bonus: 0, rep: 0, mem: 0, count: 0 };
    const own = String(c.memberId?._id) === String(req.user._id);
    return { ...c, referredBy: undefined, memberId: undefined, own, owner: c.memberId ? { fullName: c.memberId.fullName, memberCode: c.memberId.memberCode } : null, purchaseCount: x.count, spent: round2(x.spent), bonus: round2(x.bonus), memberBonus: splitWithdrawal(x.bonus, s, true).memberAmount, rep: round2(x.mem + x.rep), mine: round2(splitWithdrawal(x.bonus, s, true).memberAmount + x.mem + x.rep) };
  }).map((i) => (i.own ? i : { ...i, memberBonus: 0, rep: 0, mine: 0 })); // a bridge sees the team's customers but earns only on their own
  res.json({ success: true, items, total: items.length, totals: { spent: round2(items.filter((i) => i.own).reduce((a, i) => a + i.spent, 0)), mine: round2(items.reduce((a, i) => a + i.mine, 0)), memberBonus: round2(items.reduce((a, i) => a + i.memberBonus, 0)), rep: round2(items.reduce((a, i) => a + i.rep, 0)) } });
}

// A member can sign a customer up under their own code; the customer keeps their own login.
export async function addCustomer(req, res) {
  const b = req.body;
  const c = await Customer.create({ fullName: b.fullName, email: b.email, phone: b.phone, address: b.address, memberId: req.user._id, passwordHash: await Customer.hash(b.password) });
  res.status(201).json({ success: true, customer: { _id: c._id, fullName: c.fullName, customerNo: c.customerNo, email: c.email, phone: c.phone } });
}

export async function changePassword(req, res) {
  const m = await Member.findById(req.user._id).select('+passwordHash');
  if (!(await m.comparePassword(req.body.currentPassword))) throw badRequest('Current password is incorrect', { currentPassword: 'Current password is incorrect' });
  m.passwordHash = await Member.hash(req.body.newPassword); await m.save();
  res.json({ success: true, message: 'Password changed' });
}

// Members below this one in the bridge chain, with how many customers each has.
export async function team(req, res) {
  const ids = await downlineIds(req.user._id);
  const [members, counts] = await Promise.all([
    Member.find({ _id: { $in: ids } }).select('fullName memberCode designation designationNe photo status bridgeId').lean(),
    Customer.aggregate([{ $match: { memberId: { $in: ids } } }, { $group: { _id: '$memberId', n: { $sum: 1 } } }]),
  ]);
  const map = Object.fromEntries(counts.map((c) => [String(c._id), c.n]));
  const bridge = req.user.bridgeId ? await Member.findById(req.user.bridgeId).select('fullName memberCode') : null;
  res.json({ success: true, bridge, items: members.map((m) => ({ ...m, customerCount: map[String(m._id)] || 0, direct: String(m.bridgeId) === String(req.user._id) })) });
}

// ---------- Savings records (the member's own notes)
export async function listRecords(req, res) {
  const items = await MemberRecord.find({ memberId: req.user._id }).sort({ date: -1, createdAt: -1 }).lean();
  const totals = {};
  for (const r of items) totals[r.kind] = round2((totals[r.kind] || 0) + r.amount);
  const s = await getBonusSettings();
  res.json({ success: true, items, totals, interest: { ...savingsInterest(totals.money || 0, s), base: totals.money || 0, rate: s.savingsInterestRate, memberShare: s.savingsMemberShare } });
}
export async function createRecord(req, res) {
  res.status(201).json({ success: true, record: await MemberRecord.create({ ...req.body, memberId: req.user._id }) });
}
export async function updateRecord(req, res) {
  const r = await MemberRecord.findOne({ _id: req.params.id, memberId: req.user._id });
  if (!r) throw notFound('Record not found');
  Object.assign(r, req.body); await r.save();
  res.json({ success: true, record: r });
}
export async function deleteRecord(req, res) {
  const r = await MemberRecord.findOneAndDelete({ _id: req.params.id, memberId: req.user._id });
  if (!r) throw notFound('Record not found');
  res.json({ success: true });
}
