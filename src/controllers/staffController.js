import Staff from '../models/Staff.js';
import Purchase from '../models/Purchase.js';
import Customer from '../models/Customer.js';
import { notFound, badRequest } from '../utils/ApiError.js';
import { esc } from '../utils/regex.js';
import { round2 } from '../utils/bonus.js';

// ---------- Admin: manage staff accounts
export async function listStaff(req, res) {
  const { q, status } = req.query;
  const f = {};
  if (['active', 'inactive'].includes(status)) f.status = status;
  if (q) { const r = new RegExp(esc(String(q)), 'i'); f.$or = [{ fullName: r }, { email: r }, { phone: r }]; }
  const items = await Staff.find(f).sort({ createdAt: -1 }).lean();
  const counts = await Purchase.aggregate([{ $match: { 'enteredBy.id': { $in: items.map((s) => s._id) }, status: 'active' } }, { $group: { _id: '$enteredBy.id', n: { $sum: 1 }, total: { $sum: '$totalAmount' } } }]);
  const map = Object.fromEntries(counts.map((c) => [String(c._id), c]));
  res.json({ success: true, items: items.map((s) => ({ ...s, passwordHash: undefined, purchaseCount: map[String(s._id)]?.n || 0, purchaseTotal: round2(map[String(s._id)]?.total || 0) })) });
}

export async function createStaff(req, res) {
  const { password, ...b } = req.body;
  const s = await Staff.create({ ...b, passwordHash: await Staff.hash(password) });
  res.status(201).json({ success: true, staff: s });
}

export async function updateStaff(req, res) {
  const s = await Staff.findById(req.params.id);
  if (!s) throw notFound('Staff account not found');
  const { password, ...b } = req.body;
  Object.assign(s, b);
  if (password) s.passwordHash = await Staff.hash(password);
  await s.save();
  res.json({ success: true, staff: s });
}

export async function deleteStaff(req, res) {
  const s = await Staff.findById(req.params.id);
  if (!s) throw notFound('Staff account not found');
  // Purchases they entered stay on record (the name is saved on each purchase).
  await s.deleteOne();
  res.json({ success: true });
}

// ---------- Staff: own account
export const meStaff = (req, res) => res.json({ success: true, staff: req.user });
export async function changeStaffPassword(req, res) {
  const s = await Staff.findById(req.user._id).select('+passwordHash');
  if (!(await s.comparePassword(req.body.currentPassword))) throw badRequest('Current password is incorrect', { currentPassword: 'Current password is incorrect' });
  s.passwordHash = await Staff.hash(req.body.newPassword); await s.save();
  res.json({ success: true, message: 'Password changed' });
}

// Staff look customers up by number, name or phone. Only what is needed to record a purchase is returned.
export async function searchCustomers(req, res) {
  const q = String(req.query.q || '').trim();
  if (q.length < 2) return res.json({ success: true, items: [] });
  const r = new RegExp(esc(q), 'i');
  const items = await Customer.find({ status: 'active', $or: [{ customerNo: r }, { fullName: r }, { phone: r }] })
    .sort({ customerNo: 1 }).limit(10).select('customerNo fullName phone photo memberId referredBy').populate('memberId', 'fullName').populate('referredBy', 'fullName customerNo');
  res.json({ success: true, items });
}
