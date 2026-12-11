import mongoose from 'mongoose';
import CompanySettings from '../models/CompanySettings.js';
import Withdrawal from '../models/Withdrawal.js';
import Purchase from '../models/Purchase.js';
import Customer from '../models/Customer.js';
import { badRequest, conflict, notFound } from '../utils/ApiError.js';
import { esc } from '../utils/regex.js';
import Member from '../models/Member.js';
import { shareholding } from '../utils/company.js';
import MemberRecord from '../models/MemberRecord.js';
import { accruedSplit, savingsInterest, bonusOverview, memberEarningsAll, customerBonusSummary, getBonusSettings, round2, splitWithdrawal } from '../utils/bonus.js';
import { fmtDate } from '../utils/dates.js';

// ---------- Customer
export async function myBonus(req, res) {
  const s = await getBonusSettings();
  const summary = await customerBonusSummary(req.user._id, s);
  const preview = summary.available > 0 ? splitWithdrawal(summary.available, s, !!(req.user.memberId || req.user.referredBy)) : null;
  res.json({ success: true, bonus: summary, preview });
}

export async function myWithdrawals(req, res) {
  const items = await Withdrawal.find({ customerId: req.user._id }).sort({ createdAt: -1 }).limit(50)
    .select('grossAmount customerAmount companyAmount memberAmount status createdAt processedAt note').lean();
  res.json({ success: true, items });
}

export async function requestWithdrawal(req, res) {
  const c = req.user;
  const s = await getBonusSettings();
  const sum = await customerBonusSummary(c._id, s);
  if (!sum.canWithdraw) {
    if (sum.reason === 'pending') throw conflict('You already have a withdrawal request waiting for approval');
    if (sum.reason === 'none') throw badRequest('You have no bonus available to withdraw');
    throw badRequest(`You can withdraw again on ${fmtDate(sum.nextEligibleAt)}`, { nextEligibleAt: sum.nextEligibleAt });
  }
  const hasIntro = !!(c.memberId || c.referredBy); // introducer = the member who brought the customer, or the customer whose number they joined with
  const split = splitWithdrawal(sum.available, s, hasIntro);
  let w;
  try {
    w = await Withdrawal.create({
      customerId: c._id, memberId: c.memberId || null, referrerId: c.referredBy || null, grossAmount: sum.available, ...split,
      rates: { customer: s.customerShare, company: s.companyShare, member: hasIntro ? s.memberShare : 0 },
    });
  } catch (e) {
    if (e.code === 11000) throw conflict('You already have a withdrawal request waiting for approval');
    throw e;
  }
  res.status(201).json({ success: true, withdrawal: w, bonus: await customerBonusSummary(c._id, s) });
}

// ---------- Admin
export async function listWithdrawals(req, res) {
  const { status, q, page = 1, limit = 20 } = req.query;
  const f = {};
  if (['pending', 'paid', 'rejected'].includes(status)) f.status = status;
  if (q) {
    const r = new RegExp(esc(String(q).trim()), 'i');
    f.customerId = { $in: await Customer.find({ $or: [{ customerNo: r }, { fullName: r }, { phone: r }] }).limit(300).distinct('_id') };
  }
  const lim = Math.min(Number(limit) || 20, 100), pg = Math.max(Number(page) || 1, 1);
  const [items, total] = await Promise.all([
    Withdrawal.find(f).sort({ status: -1, createdAt: -1 }).skip((pg - 1) * lim).limit(lim).populate('customerId', 'customerNo fullName phone').populate('referrerId', 'fullName customerNo').populate('memberId', 'fullName memberCode').lean(),
    Withdrawal.countDocuments(f),
  ]);
  res.json({ success: true, total, page: pg, pages: Math.ceil(total / lim), items });
}

export async function processWithdrawal(req, res) {
  const w = await Withdrawal.findById(req.params.id);
  if (!w) throw notFound('Withdrawal request not found');
  if (w.status !== 'pending') throw conflict(`This request was already ${w.status}`);
  w.status = req.body.status; w.note = req.body.note; w.processedAt = new Date();
  w.processedBy = { id: req.user._id, name: req.user.fullName };
  await w.save();
  res.json({ success: true, withdrawal: w });
}

export async function bonusStats(_req, res) {
  const [[p], wd] = await Promise.all([
    Purchase.aggregate([{ $match: { status: 'active' } }, { $group: { _id: null, spent: { $sum: '$totalAmount' }, earned: { $sum: '$bonusAmount' }, count: { $sum: 1 } } }]),
    Withdrawal.aggregate([{ $group: { _id: '$status', n: { $sum: 1 }, gross: { $sum: '$grossAmount' }, customer: { $sum: '$customerAmount' }, company: { $sum: '$companyAmount' }, member: { $sum: '$memberAmount' } } }]),
  ]);
  const by = Object.fromEntries(wd.map((w) => [w._id, w]));
  const earned = round2(p?.earned || 0);
  const accrued = await accruedSplit();
  const overview = await bonusOverview();
  // Bajar Pratinidhi is paid directly on each sale; member bonus is the rest of what members earn from them.
  const [[direct], [sold]] = await Promise.all([
    Purchase.aggregate([{ $match: { status: 'active' } }, { $group: { _id: null, v: { $sum: { $add: ['$repAmount', '$memberAmount'] } } } }]),
    Purchase.aggregate([{ $match: { status: 'active' } }, { $unwind: '$items' }, { $group: { _id: null, qty: { $sum: '$items.qty' } } }]),
  ]);
  const repBonus = round2(direct?.v || 0);
  res.json({
    success: true,
    stats: {
      accrued, overview,
      repBonus, memberBonus: round2(overview.member - repBonus), productsSold: sold?.qty || 0,
      purchaseCount: p?.count || 0, totalSpent: round2(p?.spent || 0), bonusEarned: earned,
      notYetRequested: round2(earned - (by.pending?.gross || 0) - (by.paid?.gross || 0)),
      pending: { count: by.pending?.n || 0, amount: round2(by.pending?.gross || 0) },
      paid: { count: by.paid?.n || 0, amount: round2(by.paid?.gross || 0), customers: round2(by.paid?.customer || 0), company: round2(by.paid?.company || 0), members: round2(by.paid?.member || 0) },
    },
  });
}

// One row per customer: what they bought, the bonus it earned, and who gets which part (member named).
export async function bonusByCustomer(_req, res) {
  const s = await getBonusSettings();
  const rows = await Purchase.aggregate([
    { $match: { status: 'active' } },
    { $group: { _id: '$customerId', spent: { $sum: '$totalAmount' }, bonus: { $sum: '$bonusAmount' }, rep: { $sum: '$repAmount' }, mem: { $sum: '$memberAmount' }, count: { $sum: 1 } } },
    { $sort: { bonus: -1 } }, { $limit: 500 },
    { $lookup: { from: 'customers', localField: '_id', foreignField: '_id', as: 'c' } },
    { $set: { c: { $arrayElemAt: ['$c', 0] } } },
    { $lookup: { from: 'members', localField: 'c.memberId', foreignField: '_id', as: 'm' } },
    { $set: { m: { $arrayElemAt: ['$m', 0] } } },
    { $lookup: { from: 'customers', localField: 'c.referredBy', foreignField: '_id', as: 'ref' } },
    { $set: { ref: { $arrayElemAt: ['$ref', 0] } } },
  ]);
  const items = rows.map((r) => {
    const sp = splitWithdrawal(r.bonus, s, !!(r.m || r.ref));
    return {
      customerId: r._id, customerName: r.c?.fullName || '—', customerNo: r.c?.customerNo || '',
      memberName: r.m?.fullName || '', memberCode: r.m?.memberCode || '', referrerName: r.ref?.fullName || '', referrerNo: r.ref?.customerNo || '',
      purchaseCount: r.count, spent: round2(r.spent), bonus: round2(r.bonus),
      customer: sp.customerAmount, company: sp.companyAmount, referrer: r.m ? 0 : sp.memberAmount, memberBonus: r.m ? sp.memberAmount : 0, rep: round2((r.mem || 0) + (r.rep || 0)), member: round2((r.m ? sp.memberAmount : 0) + (r.mem || 0) + (r.rep || 0)),
    };
  });
  const sum = (k) => round2(items.reduce((a, i) => a + i[k], 0));
  res.json({ success: true, items, totals: { spent: sum('spent'), bonus: sum('bonus'), customer: sum('customer'), company: sum('company'), referrer: sum('referrer'), member: sum('member'), memberBonus: sum('memberBonus'), rep: sum('rep') } });
}

// Company profit split into a shareholders part (by share %) and a members part (by what each member earned).
export async function profitDistribution(_req, res) {
  const s = await getBonusSettings();
  const [ov, earn, members, sh] = await Promise.all([bonusOverview(), memberEarningsAll(s), Member.find({ status: 'active' }).sort({ memberCode: 1 }).select('fullName memberCode shareKitta photo').lean(), shareholding()]);
  const profit = ov.companyProfit;
  const part1 = round2((profit * s.profitShareholderPart) / 100), part2 = round2(profit - part1);
  const allocated = members.reduce((a, m) => a + m.shareKitta, 0);
  const totalEarn = members.reduce((a, m) => { const e = earn.get(String(m._id)); return a + (e ? e.direct + e.intro + e.investor : 0); }, 0);
  const items = members.map((m) => {
    const e = earn.get(String(m._id)) || { direct: 0, intro: 0, investor: 0 };
    const earned = round2(e.direct + e.intro + e.investor);
    const shareAmount = allocated ? round2((part1 * m.shareKitta) / allocated) : 0;
    const perfAmount = totalEarn ? round2((part2 * earned) / totalEarn) : 0;
    return { _id: m._id, fullName: m.fullName, memberCode: m.memberCode, photo: m.photo, shareKitta: m.shareKitta, percent: allocated ? Math.round((m.shareKitta / allocated) * 10000) / 100 : 0, earned, earnPercent: totalEarn ? Math.round((earned / totalEarn) * 10000) / 100 : 0, shareAmount, perfAmount, total: round2(shareAmount + perfAmount) };
  });
  const sum = (k) => round2(items.reduce((a, i) => a + i[k], 0));
  res.json({ success: true, settings: { shareholderPart: s.profitShareholderPart, membersPart: round2(100 - s.profitShareholderPart) }, profit, part1, part2, allocated, totalShares: sh.totalShares, items, totals: { earned: sum('earned'), shareAmount: sum('shareAmount'), perfAmount: sum('perfAmount'), total: sum('total') }, undistributed: round2(profit - sum('total')) });
}

// Admin: every member's savings records, and the interest worked out on their money savings.
export async function memberSavings(_req, res) {
  const s = await getBonusSettings();
  const [members, rows] = await Promise.all([
    Member.find({ status: 'active' }).sort({ memberCode: 1 }).select('fullName memberCode photo').lean(),
    MemberRecord.aggregate([{ $group: { _id: { m: '$memberId', k: '$kind' }, v: { $sum: '$amount' }, n: { $sum: 1 } } }]),
  ]);
  const by = {};
  for (const r of rows) { const o = (by[String(r._id.m)] ||= { money: 0, land: 0, food: 0, other: 0, count: 0 }); o[r._id.k] = round2(r.v); o.count += r.n; }
  const items = members.map((m) => { const t = by[String(m._id)] || { money: 0, land: 0, food: 0, other: 0, count: 0 }; return { ...m, ...t, ...savingsInterest(t.money, s) }; });
  const sum = (k) => round2(items.reduce((a, i) => a + i[k], 0));
  res.json({ success: true, rate: s.savingsInterestRate, memberShare: s.savingsMemberShare, items, totals: { money: sum('money'), land: sum('land'), food: sum('food'), other: sum('other'), interest: sum('interest'), member: sum('member'), company: sum('company') } });
}
export async function memberSavingsOf(req, res) {
  if (!mongoose.isValidObjectId(req.params.id)) throw badRequest('Invalid member');
  res.json({ success: true, items: await MemberRecord.find({ memberId: req.params.id }).sort({ date: -1, createdAt: -1 }).lean() });
}

export async function getSettings(_req, res) { res.json({ success: true, settings: await getBonusSettings() }); }
export async function updateSettings(req, res) {
  await CompanySettings.findOneAndUpdate({ key: 'main' }, req.body, { upsert: true });
  res.json({ success: true, settings: await getBonusSettings() });
}

// One customer's purchases and bonus, for the admin customer page.
export async function customerBonusForAdmin(req, res) {
  if (!mongoose.isValidObjectId(req.params.id)) throw badRequest('Invalid customer');
  const [summary, purchases, withdrawals] = await Promise.all([
    customerBonusSummary(req.params.id),
    Purchase.find({ customerId: req.params.id }).sort({ purchasedAt: -1, createdAt: -1 }).limit(10).lean(),
    Withdrawal.find({ customerId: req.params.id }).sort({ createdAt: -1 }).limit(10).lean(),
  ]);
  res.json({ success: true, bonus: summary, purchases: purchases.map((p) => ({ ...p, billFile: undefined, hasBill: !!p.billFile })), withdrawals });
}
