import Member from '../models/Member.js';
import Customer from '../models/Customer.js';
import { notFound } from '../utils/ApiError.js';
import { fileUrl, removeUpload } from '../middleware/upload.js';

const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export async function listMembers(req, res) {
  const { q, status, page = 1, limit = 50 } = req.query;
  const filter = {};
  if (status === 'active' || status === 'inactive') filter.status = status;
  if (q) { const r = new RegExp(esc(String(q)), 'i'); filter.$or = [{ fullName: r }, { email: r }, { phone: r }, { designation: r }]; }
  const lim = Math.min(Number(limit) || 50, 200), skip = (Math.max(Number(page), 1) - 1) * lim;
  const [items, total] = await Promise.all([Member.find(filter).sort({ order: 1, createdAt: -1 }).skip(skip).limit(lim).lean(), Member.countDocuments(filter)]);
  const counts = await Customer.aggregate([{ $match: { memberId: { $in: items.map((m) => m._id) } } }, { $group: { _id: '$memberId', n: { $sum: 1 } } }]);
  const map = Object.fromEntries(counts.map((c) => [String(c._id), c.n]));
  res.json({ success: true, total, items: items.map((m) => ({ ...m, customerCount: map[String(m._id)] || 0 })) });
}

export async function getMember(req, res) {
  const m = await Member.findById(req.params.id).lean();
  if (!m) throw notFound('Member not found');
  const customers = await Customer.find({ memberId: m._id }).sort({ createdAt: -1 }).select('fullName email phone status createdAt');
  res.json({ success: true, member: m, customers });
}

export async function createMember(req, res) {
  const m = await Member.create({ ...req.body, photo: fileUrl(req.file) || '' });
  res.status(201).json({ success: true, member: m });
}

export async function updateMember(req, res) {
  const m = await Member.findById(req.params.id);
  if (!m) { removeUpload(fileUrl(req.file)); throw notFound('Member not found'); }
  Object.assign(m, req.body);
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
