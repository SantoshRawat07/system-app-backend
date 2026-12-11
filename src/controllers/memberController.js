import { accruedSplit } from '../utils/bonus.js';
import Member from '../models/Member.js';
import Customer from '../models/Customer.js';
import { notFound } from '../utils/ApiError.js';
import { fileUrl, removeUpload } from '../middleware/upload.js';
import CompanySettings from '../models/CompanySettings.js';
import Withdrawal from '../models/Withdrawal.js';
import { assertSharesFit, getTotalShares, percentOf, shareholding } from '../utils/company.js';
import { badRequest } from '../utils/ApiError.js';
import { assertBridge } from '../utils/team.js';
import { COMPANY_CODE } from '../utils/codes.js';

const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export async function listMembers(req, res) {
  const { q, status, page = 1, limit = 50 } = req.query;
  const filter = {};
  if (status === 'active' || status === 'inactive') filter.status = status;
  if (q) { const r = new RegExp(esc(String(q)), 'i'); filter.$or = [{ fullName: r }, { email: r }, { phone: r }, { designation: r }, { memberCode: r }]; }
  const lim = Math.min(Number(limit) || 50, 200), skip = (Math.max(Number(page), 1) - 1) * lim;
  const [items, total] = await Promise.all([Member.find(filter).sort({ order: 1, createdAt: -1 }).skip(skip).limit(lim).populate('bridgeId', 'fullName memberCode').lean(), Member.countDocuments(filter)]);
  const counts = await Customer.aggregate([{ $match: { memberId: { $in: items.map((m) => m._id) } } }, { $group: { _id: '$memberId', n: { $sum: 1 } } }]);
  const map = Object.fromEntries(counts.map((c) => [String(c._id), c.n]));
  const sh = await shareholding();
  res.json({ success: true, total, shareholding: sh, items: items.map((m) => ({ ...m, percent: percentOf(m.shareKitta, sh.totalShares), customerCount: map[String(m._id)] || 0 })) });
}

export async function getShareholding(_req, res) {
  res.json({ success: true, companyCode: COMPANY_CODE, shareholding: await shareholding() });
}

export async function updateShareholding(req, res) {
  const { totalShares } = req.body;
  const { allocated } = await shareholding();
  if (totalShares < allocated) {
    const msg = `Total shares cannot be less than the ${allocated.toLocaleString('en-US')} already given to members.`;
    throw badRequest(msg, { totalShares: msg });
  }
  await CompanySettings.findOneAndUpdate({ key: 'main' }, { totalShares }, { upsert: true });
  res.json({ success: true, companyCode: COMPANY_CODE, shareholding: await shareholding() });
}

export async function getMember(req, res) {
  const m = await Member.findById(req.params.id).lean();
  if (!m) throw notFound('Member not found');
  const customers = await Customer.find({ memberId: m._id }).sort({ createdAt: -1 }).select('fullName email phone status createdAt');
  const total = await getTotalShares();
  // Commission this member has earned from the bonus withdrawals of the customers who joined through them.
  const comm = await Withdrawal.aggregate([{ $match: { memberId: m._id, memberAmount: { $gt: 0 } } }, { $group: { _id: '$status', amount: { $sum: '$memberAmount' }, n: { $sum: 1 } } }]);
  const by = Object.fromEntries(comm.map((c) => [c._id, c]));
  const commission = { pending: Math.round((by.pending?.amount || 0) * 100) / 100, paid: Math.round((by.paid?.amount || 0) * 100) / 100 };
  const acc = await accruedSplit({ customerId: { $in: customers.map((c) => c._id) } });
  commission.earnedTotal = acc.total.member; commission.earnedToday = acc.today.member;
  commission.customerSpent = acc.total.spent;
  res.json({ success: true, member: { ...m, percent: percentOf(m.shareKitta, total) }, customers, commission });
}

async function loginFields(body, member) {
  const { password, ...rest } = body;
  if (!password) return rest;
  const email = (rest.email ?? member?.email ?? '').toLowerCase();
  if (!email) throw badRequest('An email is needed for the member to log in', { email: 'An email is needed for the member to log in' });
  const clash = await Member.findOne({ email, loginEnabled: true, ...(member ? { _id: { $ne: member._id } } : {}) }).select('_id');
  if (clash) throw badRequest('Another member already logs in with this email', { email: 'Another member already logs in with this email' });
  return { ...rest, passwordHash: await Member.hash(password), loginEnabled: true };
}

export async function createMember(req, res) {
  let data;
  try { await assertSharesFit(req.body.shareKitta, null); await assertBridge(null, req.body.bridgeId); data = await loginFields(req.body, null); } catch (e) { removeUpload(fileUrl(req.file)); throw e; }
  const m = await Member.create({ ...data, photo: fileUrl(req.file) || '' });
  res.status(201).json({ success: true, member: m });
}

export async function updateMember(req, res) {
  const m = await Member.findById(req.params.id);
  if (!m) { removeUpload(fileUrl(req.file)); throw notFound('Member not found'); }
  let data;
  try { await assertSharesFit(req.body.shareKitta, m); await assertBridge(m._id, req.body.bridgeId); data = await loginFields(req.body, m); } catch (e) { removeUpload(fileUrl(req.file)); throw e; }
  const { memberCode: _ignored, ...changes } = data;
  Object.assign(m, changes);
  if (req.file) { removeUpload(m.photo); m.photo = fileUrl(req.file); }
  if (req.body.removePhoto === 'true') { removeUpload(m.photo); m.photo = ''; }
  await m.save();
  res.json({ success: true, member: m });
}

export async function deleteMember(req, res) {
  const m = await Member.findById(req.params.id);
  if (!m) throw notFound('Member not found');
  // Customers keep their account but become independent.
  const r = await Customer.updateMany({ memberId: m._id }, { $set: { memberId: null, registrationType: 'independent' } });
  removeUpload(m.photo);
  await m.deleteOne();
  res.json({ success: true, unlinkedCustomers: r.modifiedCount });
}
