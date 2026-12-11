import path from 'path';
import Purchase from '../models/Purchase.js';
import Customer from '../models/Customer.js';
import { BILL_DIR, looksLikeBill, removeBill } from '../middleware/billUpload.js';
import { badRequest, conflict, forbidden, notFound } from '../utils/ApiError.js';
import { esc } from '../utils/regex.js';
import { bonusFor, customerBonusSummary, getBonusSettings, round2 } from '../utils/bonus.js';

const DAY = 24 * 60 * 60 * 1000;
const CUSTOMER_FIELDS = 'customerNo fullName phone memberId';

// What a customer may see about their own purchase (not who entered it).
const forCustomer = (p) => ({ _id: p._id, items: p.items, totalAmount: p.totalAmount, billNo: p.billNo, hasBill: !!p.billFile, purchasedAt: p.purchasedAt, note: p.note, bonusRate: p.bonusRate, bonusAmount: p.bonusAmount, status: p.status, createdAt: p.createdAt });
const forStaff = (p) => ({ ...p, billFile: undefined, hasBill: !!p.billFile });

// Staff and admins record purchases through the same function; the route decides who is calling.
export async function createPurchase(req, res) {
  const b = req.body, file = req.file;
  const fail = (e) => { if (file) removeBill(file.filename); throw e; };
  if (file && !looksLikeBill(file)) fail(badRequest('The file is not a valid bill', { bill: 'The file is not a valid JPG, PNG, WEBP or PDF' }));

  const customer = await Customer.findById(b.customerId);
  if (!customer || customer.status !== 'active') fail(badRequest('Customer not found or not active', { customerId: 'Choose an active customer' }));

  const items = b.items.map((i) => ({ name: i.name, price: round2(i.price), qty: i.qty }));
  let total;
  if (items.length) total = round2(items.reduce((sum, i) => sum + round2(i.price * i.qty), 0));
  else {
    if (!b.totalAmount) fail(badRequest('Add the products, or enter the total amount with a bill', { items: 'Add at least one product, or enter the total amount and upload the bill' }));
    if (!file) fail(badRequest('Upload the bill when no products are listed', { bill: 'Upload the bill when no products are listed' }));
    total = round2(b.totalAmount);
  }
  if (total > 10_000_000) fail(badRequest('Total is too large', { items: 'Total cannot be more than 1,00,00,000' }));

  const when = b.purchasedAt || new Date();
  if (when.getTime() > Date.now() + DAY) fail(badRequest('Date cannot be in the future', { purchasedAt: 'Date cannot be in the future' }));
  if (when.getTime() < Date.now() - 400 * DAY) fail(badRequest('Date is too old', { purchasedAt: 'Purchases older than a year cannot be added' }));

  const s = await getBonusSettings();
  let p;
  try {
    p = await Purchase.create({
      customerId: customer._id, items, totalAmount: total, billNo: b.billNo || undefined, billFile: file?.filename || '', purchasedAt: when, note: b.note,
      bonusRate: s.bonusRate, bonusAmount: bonusFor(total, s.bonusRate),
      repMemberId: customer.memberId || null, memberRate: customer.memberId ? s.memberBonusRate : 0, memberAmount: customer.memberId ? bonusFor(total, s.memberBonusRate) : 0, repRate: customer.memberId ? s.repRate : 0, repAmount: customer.memberId ? bonusFor(total, s.repRate) : 0,
      enteredBy: { role: req.role, id: req.user._id, name: req.user.fullName },
    });
  } catch (e) {
    if (file) removeBill(file.filename);
    if (e.code === 11000) throw conflict('This bill number has already been entered', { billNo: 'This bill number has already been entered' });
    throw e;
  }
  res.status(201).json({ success: true, purchase: { ...p.toJSON(), billFile: undefined, hasBill: !!p.billFile }, customer: { _id: customer._id, customerNo: customer.customerNo, fullName: customer.fullName } });
}

// Admin sees every purchase; staff see only the ones they entered.
export async function listPurchases(req, res) {
  const { q, customerId, staffId, status, from, to, page = 1, limit = 20 } = req.query;
  const f = {};
  if (req.role === 'staff') f['enteredBy.id'] = req.user._id;
  else if (staffId && /^[a-f0-9]{24}$/i.test(staffId)) f['enteredBy.id'] = staffId;
  if (['active', 'void'].includes(status)) f.status = status;
  if (customerId && /^[a-f0-9]{24}$/i.test(customerId)) f.customerId = customerId;
  if (from || to) { f.purchasedAt = {}; if (from) f.purchasedAt.$gte = new Date(from); if (to) f.purchasedAt.$lte = new Date(new Date(to).getTime() + DAY - 1); }
  if (q) {
    const r = new RegExp(esc(String(q).trim()), 'i');
    const ids = await Customer.find({ $or: [{ customerNo: r }, { fullName: r }, { phone: r }] }).limit(300).distinct('_id');
    f.$or = [{ customerId: { $in: ids } }, { billNo: r }, { 'items.name': r }];
  }
  const lim = Math.min(Number(limit) || 20, 100), pg = Math.max(Number(page) || 1, 1);
  const [items, total, [sum]] = await Promise.all([
    Purchase.find(f).sort({ purchasedAt: -1, createdAt: -1 }).skip((pg - 1) * lim).limit(lim).populate('customerId', CUSTOMER_FIELDS).lean(),
    Purchase.countDocuments(f),
    Purchase.aggregate([{ $match: { ...f, status: 'active' } }, { $group: { _id: null, amount: { $sum: '$totalAmount' }, bonus: { $sum: '$bonusAmount' } } }]),
  ]);
  const hide = req.role === 'staff';
  res.json({
    success: true, total, page: pg, pages: Math.ceil(total / lim), totals: { amount: round2(sum?.amount || 0), bonus: hide ? undefined : round2(sum?.bonus || 0) },
    items: items.map((p) => { const v = forStaff(p); if (hide) delete v.bonusAmount; return v; }),
  });
}

export async function voidPurchase(req, res) {
  const p = await Purchase.findById(req.params.id);
  if (!p) throw notFound('Purchase not found');
  if (p.status === 'void') throw badRequest('This purchase is already cancelled');
  const sum = await customerBonusSummary(p.customerId);
  if (round2(sum.totalEarned - sum.pending - sum.withdrawn - p.bonusAmount) < 0) {
    throw conflict('The bonus from this purchase has already been withdrawn or requested. Reject the withdrawal request first.');
  }
  p.status = 'void'; p.voidedAt = new Date(); p.voidReason = req.body.reason;
  await p.save();
  res.json({ success: true, purchase: forStaff(p.toJSON()) });
}

// ---------- Customer: own purchases
export async function myPurchases(req, res) {
  const { page = 1, limit = 10 } = req.query;
  const lim = Math.min(Number(limit) || 10, 50), pg = Math.max(Number(page) || 1, 1);
  const f = { customerId: req.user._id, status: 'active' };
  const [items, total] = await Promise.all([Purchase.find(f).sort({ purchasedAt: -1, createdAt: -1 }).skip((pg - 1) * lim).limit(lim).lean(), Purchase.countDocuments(f)]);
  res.json({ success: true, total, page: pg, pages: Math.ceil(total / lim), items: items.map(forCustomer) });
}

// ---------- Staff: recent purchases of one customer (to avoid entering the same bill twice)
export async function customerPurchasesForStaff(req, res) {
  if (!/^[a-f0-9]{24}$/i.test(req.params.id)) throw badRequest('Invalid customer');
  const items = await Purchase.find({ customerId: req.params.id, status: 'active' }).sort({ purchasedAt: -1, createdAt: -1 }).limit(15).lean();
  res.json({ success: true, items: items.map((p) => ({ ...forStaff(p), bonusAmount: undefined, enteredBy: undefined })) });
}

// ---------- Bill download (authenticated; bills are never publicly reachable)
export async function getBill(req, res) {
  const p = await Purchase.findById(req.params.id).select('customerId billFile enteredBy');
  if (!p || !p.billFile) throw notFound('No bill uploaded for this purchase');
  if (req.role === 'customer' && String(p.customerId) !== String(req.user._id)) throw forbidden('You do not have access to this bill');
  if (req.role === 'staff' && String(p.enteredBy?.id) !== String(req.user._id)) throw forbidden('You can only open bills you uploaded');
  res.set({ 'Cache-Control': 'private, no-store', 'Content-Disposition': 'inline' });
  res.sendFile(path.join(BILL_DIR, path.basename(p.billFile)), (err) => { if (err && !res.headersSent) res.status(404).json({ success: false, message: 'Bill file not found' }); });
}
