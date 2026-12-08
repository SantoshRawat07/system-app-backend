import Service from '../models/Service.js';
import { notFound } from '../utils/ApiError.js';
import { fileUrl, removeUpload } from '../middleware/upload.js';

export const listServices = async (_req, res) => res.json({ success: true, items: await Service.find().sort({ order: 1, createdAt: 1 }) });
export async function createService(req, res) {
  const s = await Service.create({ ...req.body, image: fileUrl(req.file) || '' });
  res.status(201).json({ success: true, service: s });
}
export async function updateService(req, res) {
  const s = await Service.findById(req.params.id);
  if (!s) { removeUpload(fileUrl(req.file)); throw notFound('Service not found'); }
  Object.assign(s, req.body);
  if (req.file) { removeUpload(s.image); s.image = fileUrl(req.file); }
  if (req.body.removeImage === 'true') { removeUpload(s.image); s.image = ''; }
  await s.save();
  res.json({ success: true, service: s });
}
export async function toggleService(req, res) {
  const s = await Service.findById(req.params.id);
  if (!s) throw notFound('Service not found');
  s.enabled = !s.enabled; await s.save();
  res.json({ success: true, service: s });
}
export async function deleteService(req, res) {
  const s = await Service.findById(req.params.id);
  if (!s) throw notFound('Service not found');
  removeUpload(s.image); await s.deleteOne();
  res.json({ success: true });
}
