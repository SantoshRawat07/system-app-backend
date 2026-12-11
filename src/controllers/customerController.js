import Customer from '../models/Customer.js';
import Member from '../models/Member.js';
import { notFound, badRequest } from '../utils/ApiError.js';
import { removeUpload, fileUrl } from '../middleware/upload.js';

const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const POP = [{ path: 'memberId', select: 'fullName designation designationNe photo email phone status' }, { path: 'referredBy', select: 'fullName customerNo' }];

export async function listCustomers(req, res) {
  const { q, status, registrationType, memberId, page = 1, limit = 20 } = req.query;
  const f = {};
  if (['active', 'inactive'].includes(status)) f.status = status;
  if (['member', 'customer', 'independent'].includes(registrationType)) f.registrationType = registrationType;
  if (memberId && /^[a-f\d]{24}$/i.test(memberId)) f.memberId = memberId;
  if (q) { const r = new RegExp(esc(String(q)), 'i'); f.$or = [{ fullName: r }, { email: r }, { phone: r }, { customerNo: r }]; }
  const lim = Math.min(Number(limit) || 20, 100), pg = Math.max(Number(page) || 1, 1);
  const [items, total] = await Promise.all([
    Customer.find(f).populate(POP).sort({ createdAt: -1 }).skip((pg - 1) * lim).limit(lim),
    Customer.countDocuments(f),
  ]);
  res.json({ success: true, total, page: pg, pages: Math.ceil(total / lim), items });
}

export async function getCustomer(req, res) {
  const c = await Customer.findById(req.params.id).populate(POP);
  if (!c) throw notFound('Customer not found');
  res.json({ success: true, customer: c });
}

export async function createCustomer(req, res) {
  const b = req.body;
  if (b.memberId && !(await Member.exists({ _id: b.memberId }))) throw badRequest('Member not found', { memberId: 'Member not found' });
  const c = await Customer.create({ ...b, passwordHash: await Customer.hash(b.password), photo: fileUrl(req.file) || '' });
  await c.populate(POP);
  res.status(201).json({ success: true, customer: c });
}

export async function updateCustomer(req, res) {
  const c = await Customer.findById(req.params.id);
  if (!c) throw notFound('Customer not found');
  const b = req.body;
  if (b.memberId !== undefined && b.memberId !== null && !(await Member.exists({ _id: b.memberId }))) throw badRequest('Member not found', { memberId: 'Member not found' });
  Object.assign(c, b); // registrationType re-derived from memberId on validate
  await c.save();
  await c.populate(POP);
  res.json({ success: true, customer: c });
}

export async function deleteCustomer(req, res) {
  const c = await Customer.findById(req.params.id);
  if (!c) throw notFound('Customer not found');
  removeUpload(c.photo);
  await c.deleteOne();
  res.json({ success: true });
}
