import mongoose from 'mongoose';
import Investor from '../models/Investor.js';
import InvestorPayout from '../models/InvestorPayout.js';
import Member from '../models/Member.js';
import { getBonusSettings, round2 } from '../utils/bonus.js';
import { downlineIds } from '../utils/team.js';
import { badRequest, notFound } from '../utils/ApiError.js';
import { esc } from '../utils/regex.js';

// Split of one profit amount. The member who brought the investor keeps investorOwnShare %.
// If that member has a bridge, the bridge gets investorBridgeShare % out of the company's part.
export function splitPayout(amount, s, hasBridge) {
  const memberAmount = round2((amount * s.investorOwnShare) / 100);
  const bridgeAmount = hasBridge ? round2((amount * s.investorBridgeShare) / 100) : 0;
  return { memberAmount, bridgeAmount, companyAmount: round2(amount - memberAmount - bridgeAmount) };
}

const sumPayouts = async (investorIds) => {
  const rows = await InvestorPayout.aggregate([{ $match: { investorId: { $in: investorIds } } }, { $group: { _id: '$investorId', profit: { $sum: '$amount' }, n: { $sum: 1 } } }]);
  return Object.fromEntries(rows.map((r) => [String(r._id), r]));
};

// ---------- Member side
export async function myInvestors(req, res) {
  const me = req.user;
  const team = await downlineIds(me._id);
  const ids = [me._id, ...team];
  const items = await Investor.find({ broughtBy: { $in: ids } }).sort({ createdAt: -1 }).populate('broughtBy', 'fullName memberCode').lean();
  const sums = await sumPayouts(items.map((i) => i._id));
  const [mine] = await InvestorPayout.aggregate([{ $match: { broughtBy: me._id } }, { $group: { _id: null, total: { $sum: '$memberAmount' } } }]);
  const [bridge] = await InvestorPayout.aggregate([{ $match: { bridgeId: me._id } }, { $group: { _id: null, total: { $sum: '$bridgeAmount' } } }]);
  const s = await getBonusSettings();
  res.json({
    success: true,
    items: items.map((i) => ({ ...i, own: String(i.broughtBy._id) === String(me._id), profit: round2(sums[String(i._id)]?.profit || 0) })),
    earnings: { own: round2(mine?.total || 0), bridge: round2(bridge?.total || 0), total: round2((mine?.total || 0) + (bridge?.total || 0)), ownShare: s.investorOwnShare, bridgeShare: s.investorBridgeShare, invested: round2(items.filter((i) => i.status === 'active').reduce((a, i) => a + i.amount, 0)) },
  });
}

export async function addMyInvestor(req, res) {
  const i = await Investor.create({ ...req.body, broughtBy: req.user._id, status: 'pending', createdBy: { role: 'member', id: req.user._id } });
  res.status(201).json({ success: true, investor: i });
}

// ---------- Admin side
export async function listInvestors(req, res) {
  const { q, status, memberId, page = 1, limit = 20 } = req.query;
  const f = {};
  if (['pending', 'active', 'closed'].includes(status)) f.status = status;
  if (memberId && mongoose.isValidObjectId(memberId)) f.broughtBy = memberId;
  if (q) { const r = new RegExp(esc(String(q)), 'i'); f.$or = [{ fullName: r }, { phone: r }, { email: r }]; }
  const lim = Math.min(Number(limit) || 20, 100), pg = Math.max(Number(page) || 1, 1);
  const [items, total, [t]] = await Promise.all([
    Investor.find(f).sort({ createdAt: -1 }).skip((pg - 1) * lim).limit(lim).populate({ path: 'broughtBy', select: 'fullName memberCode bridgeId', populate: { path: 'bridgeId', select: 'fullName memberCode' } }).lean(),
    Investor.countDocuments(f),
    Investor.aggregate([{ $match: { ...f, status: 'active' } }, { $group: { _id: null, amount: { $sum: '$amount' } } }]),
  ]);
  const sums = await sumPayouts(items.map((i) => i._id));
  res.json({ success: true, total, page: pg, pages: Math.ceil(total / lim), activeAmount: round2(t?.amount || 0), items: items.map((i) => ({ ...i, profit: round2(sums[String(i._id)]?.profit || 0), payouts: sums[String(i._id)]?.n || 0 })) });
}

export async function createInvestor(req, res) {
  const b = req.body;
  if (!b.broughtBy) throw badRequest('Choose the member who brought this investor', { broughtBy: 'Choose the member who brought this investor' });
  if (!(await Member.exists({ _id: b.broughtBy }))) throw badRequest('Member not found', { broughtBy: 'Member not found' });
  const i = await Investor.create({ ...b, status: b.status || 'active', createdBy: { role: 'admin', id: req.user._id } });
  res.status(201).json({ success: true, investor: i });
}

export async function updateInvestor(req, res) {
  const i = await Investor.findById(req.params.id);
  if (!i) throw notFound('Investor not found');
  if (req.body.broughtBy && !(await Member.exists({ _id: req.body.broughtBy }))) throw badRequest('Member not found', { broughtBy: 'Member not found' });
  Object.assign(i, req.body);
  await i.save();
  res.json({ success: true, investor: i });
}

export async function deleteInvestor(req, res) {
  const i = await Investor.findById(req.params.id);
  if (!i) throw notFound('Investor not found');
  if (await InvestorPayout.exists({ investorId: i._id })) throw badRequest('This investor has recorded payouts, so it cannot be deleted. Close it instead.');
  await i.deleteOne();
  res.json({ success: true });
}

export async function listPayouts(req, res) {
  const items = await InvestorPayout.find({ investorId: req.params.id }).sort({ paidAt: -1 }).limit(100).populate('broughtBy', 'fullName').populate('bridgeId', 'fullName').lean();
  res.json({ success: true, items });
}

export async function addPayout(req, res) {
  const i = await Investor.findById(req.params.id);
  if (!i) throw notFound('Investor not found');
  if (i.status !== 'active') throw badRequest('Only an active investor can have profit recorded. Confirm the investor first.');
  const m = await Member.findById(i.broughtBy).select('bridgeId');
  const s = await getBonusSettings();
  const sp = splitPayout(req.body.amount, s, !!m?.bridgeId);
  const p = await InvestorPayout.create({
    investorId: i._id, broughtBy: i.broughtBy, bridgeId: m?.bridgeId || null, amount: round2(req.body.amount), ...sp,
    rates: { member: s.investorOwnShare, bridge: m?.bridgeId ? s.investorBridgeShare : 0 }, paidAt: req.body.paidAt || new Date(), note: req.body.note,
  });
  res.status(201).json({ success: true, payout: p });
}
