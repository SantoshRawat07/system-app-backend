import mongoose from 'mongoose';
import CompanySettings, { BONUS_DEFAULTS } from '../models/CompanySettings.js';
import Purchase from '../models/Purchase.js';
import Withdrawal from '../models/Withdrawal.js';
import InvestorPayout from '../models/InvestorPayout.js';
import MemberRecord from '../models/MemberRecord.js';

export const round2 = (n) => Math.round((Number(n) + Number.EPSILON) * 100) / 100;

export async function getBonusSettings() {
  const s = (await CompanySettings.findOne({ key: 'main' }).lean()) || {};
  return Object.fromEntries(Object.keys(BONUS_DEFAULTS).map((k) => [k, s[k] ?? BONUS_DEFAULTS[k]]));
}

export const bonusFor = (total, rate) => round2((total * rate) / 100);

// The customer's share and the member's share are rounded; the company keeps the remainder, so the parts always add up exactly.
// A customer who joined without a member has no member share: that part stays with the company.
export function splitWithdrawal(gross, s, hasMember) {
  const customerAmount = round2((gross * s.customerShare) / 100);
  const memberAmount = hasMember ? round2((gross * s.memberShare) / 100) : 0;
  return { customerAmount, memberAmount, companyAmount: round2(gross - customerAmount - memberAmount) };
}

// What every purchase's bonus is worth to each party, counted when the purchase is made (not only when withdrawn).
// match: extra Purchase filter. Returns totals overall and for today (server's local day).
export async function accruedSplit(match = {}, s) {
  s = s || (await getBonusSettings());
  const start = new Date(); start.setHours(0, 0, 0, 0);
  const rows = await Purchase.aggregate([
    { $match: { status: 'active', ...match } },
    { $lookup: { from: 'customers', localField: 'customerId', foreignField: '_id', as: 'c' } },
    { $group: { _id: { today: { $gte: ['$createdAt', start] }, hasMember: { $gt: [{ $ifNull: [{ $arrayElemAt: ['$c.memberId', 0] }, null] }, null] }, hasRef: { $gt: [{ $ifNull: [{ $arrayElemAt: ['$c.referredBy', 0] }, null] }, null] } }, bonus: { $sum: '$bonusAmount' }, spent: { $sum: '$totalAmount' } } },
  ]);
  const out = { today: { spent: 0, bonus: 0, customer: 0, company: 0, referrer: 0, member: 0 }, total: { spent: 0, bonus: 0, customer: 0, company: 0, referrer: 0, member: 0 } };
  for (const r of rows) {
    const sp = splitWithdrawal(r.bonus, s, r._id.hasMember || r._id.hasRef);
    for (const k of r._id.today ? ['today', 'total'] : ['total']) {
      const o = out[k]; o.spent += r.spent; o.bonus += r.bonus; o.customer += sp.customerAmount; o.company += sp.companyAmount; if (r._id.hasMember) o.member += sp.memberAmount; else o.referrer += sp.memberAmount;
    }
  }
  // Everything a member earns: the introducer share of their customers' bonus (above) plus Bajar Pratinidhi (and any member-bonus % set), paid on the purchase itself.
  const [dm] = await Purchase.aggregate([{ $match: { status: 'active', ...match } }, { $group: { _id: null, total: { $sum: { $add: ['$memberAmount', '$repAmount'] } }, today: { $sum: { $cond: [{ $gte: ['$createdAt', start] }, { $add: ['$memberAmount', '$repAmount'] }, 0] } } } }]);
  out.total.member += dm?.total || 0; out.today.member += dm?.today || 0;
  // The member keeps memberOwnShare % of what they earn; the rest is the company's.
  for (const o of Object.values(out)) {
    o.memberKeeps = (o.member * s.memberOwnShare) / 100;
    o.companyFromMembers = o.member - o.memberKeeps;
    o.companyProfit = o.company + o.companyFromMembers;
  }
  for (const o of Object.values(out)) for (const k of Object.keys(o)) o[k] = round2(o[k]);
  return out;
}

// Totals for the admin cards: bonus per party plus how many customers have bought and earned bonus.
export async function bonusOverview() {
  const [acc, ids] = await Promise.all([accruedSplit(), Purchase.distinct('customerId', { status: 'active' })]);
  // The company's part of investor profit counts towards company profit too.
  const start = new Date(); start.setHours(0, 0, 0, 0);
  const [inv] = await InvestorPayout.aggregate([{ $group: { _id: null, total: { $sum: '$companyAmount' }, today: { $sum: { $cond: [{ $gte: ['$createdAt', start] }, '$companyAmount', 0] } } } }]);
  const invTotal = round2(inv?.total || 0), invToday = round2(inv?.today || 0);
  const savCompany = await savingsCompanyTotal();
  const total = { ...acc.total, investorCompany: invTotal, savingsCompany: savCompany, companyProfit: round2(acc.total.companyProfit + invTotal + savCompany) };
  const today = { ...acc.today, investorCompany: invToday, companyProfit: round2(acc.today.companyProfit + invToday) };
  return { ...total, today, customers: ids.length };
}

const addMonths = (d, n) => { const x = new Date(d); x.setMonth(x.getMonth() + n); return x; };

export async function customerBonusSummary(customerId, settings) {
  const id = new mongoose.Types.ObjectId(String(customerId));
  const s = settings || (await getBonusSettings());
  const [[p], wd, [last]] = await Promise.all([
    Purchase.aggregate([{ $match: { customerId: id, status: 'active' } }, { $group: { _id: null, spent: { $sum: '$totalAmount' }, earned: { $sum: '$bonusAmount' }, count: { $sum: 1 }, first: { $min: '$createdAt' } } }]),
    Withdrawal.aggregate([{ $match: { customerId: id } }, { $group: { _id: '$status', gross: { $sum: '$grossAmount' }, mine: { $sum: '$customerAmount' }, n: { $sum: 1 } } }]),
    Withdrawal.find({ customerId: id, status: { $ne: 'rejected' } }).sort({ createdAt: -1 }).limit(1).select('createdAt').lean(),
  ]);
  const by = Object.fromEntries(wd.map((w) => [w._id, w]));
  const earned = round2(p?.earned || 0);
  const used = round2((by.pending?.gross || 0) + (by.paid?.gross || 0));
  const available = Math.max(round2(earned - used), 0);
  const anchor = [p?.first, last?.createdAt].filter(Boolean).sort((a, b) => b - a)[0];
  const nextEligibleAt = anchor ? addMonths(anchor, s.withdrawalMonths) : null;
  const hasPending = !!by.pending;
  let reason = null;
  if (hasPending) reason = 'pending';
  else if (available <= 0) reason = 'none';
  else if (nextEligibleAt && nextEligibleAt > new Date()) reason = 'wait';
  return {
    totalSpent: round2(p?.spent || 0), purchaseCount: p?.count || 0, totalEarned: earned,
    pending: round2(by.pending?.gross || 0), withdrawn: round2(by.paid?.gross || 0), received: round2(by.paid?.mine || 0),
    available, earnedMine: round2((earned * s.customerShare) / 100), availableMine: round2((available * s.customerShare) / 100), nextEligibleAt, canWithdraw: reason === null, reason,
    rates: { bonusRate: s.bonusRate, customerShare: s.customerShare, companyShare: s.companyShare, memberShare: s.memberShare, withdrawalMonths: s.withdrawalMonths },
  };
}

// What every member has earned through their customers and investors, used to share the performance part of company profit.
export async function memberEarningsAll(s) {
  s = s || (await getBonusSettings());
  const earn = new Map();
  const add = (id, k, v) => { if (!id) return; const key = String(id); const o = earn.get(key) || { direct: 0, intro: 0, investor: 0 }; o[k] += v; earn.set(key, o); };
  const byRep = await Purchase.aggregate([{ $match: { status: 'active', repMemberId: { $ne: null } } }, { $group: { _id: '$repMemberId', v: { $sum: { $add: ['$repAmount', '$memberAmount'] } } } }]);
  byRep.forEach((r) => add(r._id, 'direct', r.v));
  const byCust = await Purchase.aggregate([
    { $match: { status: 'active' } },
    { $lookup: { from: 'customers', localField: 'customerId', foreignField: '_id', as: 'c' } },
    { $set: { mid: { $arrayElemAt: ['$c.memberId', 0] } } }, { $match: { mid: { $ne: null } } },
    { $group: { _id: '$mid', bonus: { $sum: '$bonusAmount' } } },
  ]);
  byCust.forEach((r) => add(r._id, 'intro', splitWithdrawal(r.bonus, s, true).memberAmount));
  const own = await InvestorPayout.aggregate([{ $group: { _id: '$broughtBy', v: { $sum: '$memberAmount' } } }]);
  own.forEach((r) => add(r._id, 'investor', r.v));
  const br = await InvestorPayout.aggregate([{ $match: { bridgeId: { $ne: null } } }, { $group: { _id: '$bridgeId', v: { $sum: '$bridgeAmount' } } }]);
  br.forEach((r) => add(r._id, 'investor', r.v));
  return earn;
}

// Interest on a member's money savings: savingsInterestRate %, split between the member and the company.
export const savingsInterest = (money, s) => {
  const interest = round2((money * s.savingsInterestRate) / 100);
  const member = round2((interest * s.savingsMemberShare) / 100);
  return { interest, member, company: round2(interest - member) };
};

export async function savingsCompanyTotal(s) {
  s = s || (await getBonusSettings());
  const rows = await MemberRecord.aggregate([{ $match: { kind: 'money' } }, { $group: { _id: '$memberId', v: { $sum: '$amount' } } }]);
  return round2(rows.reduce((a, r) => a + savingsInterest(r.v, s).company, 0));
}
