import ContactMessage from '../models/ContactMessage.js';
import { notFound } from '../utils/ApiError.js';

export async function submit(req, res) {
  await ContactMessage.create(req.body);
  res.status(201).json({ success: true, message: 'Message received' });
}
export async function list(req, res) {
  const { status, q } = req.query;
  const f = {};
  if (['new', 'read', 'responded'].includes(status)) f.status = status;
  if (q) { const r = new RegExp(String(q).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i'); f.$or = [{ fullName: r }, { email: r }, { subject: r }]; }
  res.json({ success: true, items: await ContactMessage.find(f).sort({ createdAt: -1 }).limit(500) });
}
export async function setStatus(req, res) {
  const m = await ContactMessage.findByIdAndUpdate(req.params.id, { status: req.body.status }, { new: true });
  if (!m) throw notFound('Message not found');
  res.json({ success: true, message: m });
}
export async function remove(req, res) {
  const m = await ContactMessage.findByIdAndDelete(req.params.id);
  if (!m) throw notFound('Message not found');
  res.json({ success: true });
}
