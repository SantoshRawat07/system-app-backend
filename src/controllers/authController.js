import crypto from 'crypto';
import Admin from '../models/Admin.js';
import Staff from '../models/Staff.js';
import Customer from '../models/Customer.js';
import Member from '../models/Member.js';
import Purchase from '../models/Purchase.js';
import Withdrawal from '../models/Withdrawal.js';
import { getBonusSettings, round2, splitWithdrawal } from '../utils/bonus.js';
import { signToken } from '../utils/token.js';
import { badRequest, unauthorized, forbidden } from '../utils/ApiError.js';
import { fileUrl, removeUpload } from '../middleware/upload.js';
import { env, isProd } from '../config/env.js';

const customerFilter = (id) => (id.includes('@') ? { email: id.toLowerCase() } : { phone: id });

export async function registerCustomer(req, res) {
  const b = req.body;
  let memberId = null;
  if (b.memberId) {
    const m = await Member.findOne({ _id: b.memberId, status: 'active' });
    if (!m) { removeUpload(fileUrl(req.file)); throw badRequest('Selected member is not available', { memberId: 'Selected member is not available' }); }
    memberId = m._id;
  }
  // Signing up through an existing customer: they must exist, and the newcomer joins that customer's member (if any).
  let referredBy = null;
  if (b.referrerNo) {
    if (memberId) { removeUpload(fileUrl(req.file)); throw badRequest('Choose either a member or a customer', { referrerNo: 'Choose either a member or a customer' }); }
    const ref = await Customer.findOne({ customerNo: b.referrerNo, status: 'active' }).select('_id');
    if (!ref) { removeUpload(fileUrl(req.file)); throw badRequest('Customer number not found', { referrerNo: 'Customer number not found' }); }
    referredBy = ref._id;
  }
  let customer;
  try {
    customer = await Customer.create({
      fullName: b.fullName, email: b.email, phone: b.phone, address: b.address, memberId, referredBy,
      passwordHash: await Customer.hash(b.password), photo: fileUrl(req.file) || '',
    });
  } catch (e) { removeUpload(fileUrl(req.file)); throw e; }
  await customer.populate([{ path: 'memberId', select: 'fullName designation designationNe photo' }, { path: 'referredBy', select: 'fullName customerNo' }]);
  res.status(201).json({ success: true, token: signToken(customer, 'customer'), customer });
}

export async function loginCustomer(req, res) {
  const { identifier, password, remember } = req.body;
  const c = await Customer.findOne(customerFilter(identifier.trim())).select('+passwordHash');
  if (!c || !(await c.comparePassword(password))) throw unauthorized('Invalid credentials');
  if (c.status !== 'active') throw forbidden('Your account is deactivated. Please contact the company.');
  c.lastLoginAt = new Date(); await c.save();
  await c.populate([{ path: 'memberId', select: 'fullName designation designationNe photo' }, { path: 'referredBy', select: 'fullName customerNo' }]);
  res.json({ success: true, token: signToken(c, 'customer', remember), customer: c });
}

export async function loginAdmin(req, res) {
  const { identifier, password, remember } = req.body;
  const a = await Admin.findOne({ email: identifier.toLowerCase().trim() }).select('+passwordHash');
  if (!a || !(await a.comparePassword(password))) throw unauthorized('Invalid credentials');
  if (a.status !== 'active') throw forbidden('Account is deactivated');
  a.lastLoginAt = new Date(); await a.save();
  res.json({ success: true, token: signToken(a, 'admin', remember), admin: a });
}

// People who signed up through this customer's number.
export async function myReferrals(req, res) {
  const items = await Customer.find({ referredBy: req.user._id }).sort({ createdAt: -1 }).select('fullName customerNo createdAt').lean();
  const s = await getBonusSettings();
  const [stats, wd] = await Promise.all([
    Purchase.aggregate([{ $match: { status: 'active', customerId: { $in: items.map((c) => c._id) } } }, { $group: { _id: '$customerId', spent: { $sum: '$totalAmount' }, bonus: { $sum: '$bonusAmount' } } }]),
    Withdrawal.aggregate([{ $match: { referrerId: req.user._id, memberAmount: { $gt: 0 } } }, { $group: { _id: '$status', amount: { $sum: '$memberAmount' } } }]),
  ]);
  const map = Object.fromEntries(stats.map((x) => [String(x._id), x]));
  const rows = items.map((c) => { const x = map[String(c._id)] || { spent: 0, bonus: 0 }; return { ...c, spent: round2(x.spent), mine: splitWithdrawal(x.bonus, s, true).memberAmount }; });
  const by = Object.fromEntries(wd.map((w) => [w._id, w.amount]));
  res.json({ success: true, items: rows, earnings: { total: round2(rows.reduce((a, r) => a + r.mine, 0)), paid: round2(by.paid || 0), pending: round2(by.pending || 0), share: s.memberShare } });
}

export async function loginMember(req, res) {
  const { identifier, password, remember } = req.body;
  const m = await Member.findOne({ email: identifier.toLowerCase().trim(), loginEnabled: true }).select('+passwordHash');
  if (!m || !(await m.comparePassword(password))) throw unauthorized('Invalid credentials');
  if (m.status !== 'active') throw forbidden('Your member account is inactive. Please contact the company.');
  m.lastLoginAt = new Date(); await m.save();
  res.json({ success: true, token: signToken(m, 'member', remember), member: m });
}

export async function loginStaff(req, res) {
  const { identifier, password, remember } = req.body;
  const s = await Staff.findOne({ email: identifier.toLowerCase().trim() }).select('+passwordHash');
  if (!s || !(await s.comparePassword(password))) throw unauthorized('Invalid credentials');
  if (s.status !== 'active') throw forbidden('Your staff account is deactivated. Please contact the admin.');
  s.lastLoginAt = new Date(); await s.save();
  res.json({ success: true, token: signToken(s, 'staff', remember), staff: s });
}

// Password reset. No mail provider is bundled: in development the link is returned and logged;
// in production wire an email service into `sendResetLink`.
const sendResetLink = (who, link) => console.log(`[password-reset] ${who}: ${link}`);

export async function forgotPassword(req, res) {
  const c = await Customer.findOne(customerFilter(req.body.identifier.trim()));
  let devLink;
  if (c && c.status === 'active') {
    const raw = crypto.randomBytes(32).toString('hex');
    c.resetTokenHash = crypto.createHash('sha256').update(raw).digest('hex');
    c.resetTokenExpires = new Date(Date.now() + 30 * 60 * 1000);
    await c.save();
    const link = `${env.clientUrls[0]}/reset-password?token=${raw}`;
    sendResetLink(c.email, link);
    if (!isProd) devLink = link;
  }
  res.json({ success: true, message: 'If an account exists, reset instructions have been issued.', devLink });
}

export async function resetPassword(req, res) {
  const hash = crypto.createHash('sha256').update(req.body.token).digest('hex');
  const c = await Customer.findOne({ resetTokenHash: hash, resetTokenExpires: { $gt: new Date() } }).select('+resetTokenHash +resetTokenExpires');
  if (!c) throw badRequest('Reset link is invalid or expired');
  c.passwordHash = await Customer.hash(req.body.password);
  c.resetTokenHash = undefined; c.resetTokenExpires = undefined;
  await c.save();
  res.json({ success: true, message: 'Password updated' });
}

// ---- profile of logged-in users
export const meCustomer = async (req, res) => {
  await req.user.populate([{ path: 'memberId', select: 'fullName designation designationNe photo email phone' }, { path: 'referredBy', select: 'fullName customerNo' }]);
  res.json({ success: true, customer: req.user });
};
export async function updateMeCustomer(req, res) {
  const c = req.user;
  Object.assign(c, { fullName: req.body.fullName, phone: req.body.phone, address: req.body.address });
  if (req.file) { removeUpload(c.photo); c.photo = fileUrl(req.file); }
  await c.save();
  await c.populate([{ path: 'memberId', select: 'fullName designation designationNe photo email phone' }, { path: 'referredBy', select: 'fullName customerNo' }]);
  res.json({ success: true, customer: c });
}
export async function changeCustomerPassword(req, res) {
  const c = await Customer.findById(req.user._id).select('+passwordHash');
  if (!(await c.comparePassword(req.body.currentPassword))) throw badRequest('Current password is incorrect', { currentPassword: 'Current password is incorrect' });
  c.passwordHash = await Customer.hash(req.body.newPassword); await c.save();
  res.json({ success: true, message: 'Password changed' });
}
export const meAdmin = (req, res) => res.json({ success: true, admin: req.user });
export async function updateMeAdmin(req, res) {
  Object.assign(req.user, req.body); await req.user.save();
  res.json({ success: true, admin: req.user });
}
export async function changeAdminPassword(req, res) {
  const a = await Admin.findById(req.user._id).select('+passwordHash');
  if (!(await a.comparePassword(req.body.currentPassword))) throw badRequest('Current password is incorrect', { currentPassword: 'Current password is incorrect' });
  a.passwordHash = await Admin.hash(req.body.newPassword); await a.save();
  res.json({ success: true, message: 'Password changed' });
}
