import crypto from 'crypto';
import Admin from '../models/Admin.js';
import Customer from '../models/Customer.js';
import Member from '../models/Member.js';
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
  let customer;
  try {
    customer = await Customer.create({
      fullName: b.fullName, email: b.email, phone: b.phone, address: b.address, memberId,
      passwordHash: await Customer.hash(b.password), photo: fileUrl(req.file) || '',
    });
  } catch (e) { removeUpload(fileUrl(req.file)); throw e; }
  await customer.populate('memberId', 'fullName designation designationNe photo');
  res.status(201).json({ success: true, token: signToken(customer, 'customer'), customer });
}

export async function loginCustomer(req, res) {
  const { identifier, password, remember } = req.body;
  const c = await Customer.findOne(customerFilter(identifier.trim())).select('+passwordHash');
  if (!c || !(await c.comparePassword(password))) throw unauthorized('Invalid credentials');
  if (c.status !== 'active') throw forbidden('Your account is deactivated. Please contact the company.');
  c.lastLoginAt = new Date(); await c.save();
  await c.populate('memberId', 'fullName designation designationNe photo');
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
  await req.user.populate('memberId', 'fullName designation designationNe photo email phone');
  res.json({ success: true, customer: req.user });
};
export async function updateMeCustomer(req, res) {
  const c = req.user;
  Object.assign(c, { fullName: req.body.fullName, phone: req.body.phone, address: req.body.address });
  if (req.file) { removeUpload(c.photo); c.photo = fileUrl(req.file); }
  await c.save();
  await c.populate('memberId', 'fullName designation designationNe photo email phone');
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
