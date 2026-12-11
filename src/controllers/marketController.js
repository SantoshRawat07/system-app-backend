import mongoose from 'mongoose';
import Product from '../models/Product.js';
import Order from '../models/Order.js';
import Customer from '../models/Customer.js';
import CompanySettings from '../models/CompanySettings.js';
import { round2 } from '../utils/bonus.js';
import { esc } from '../utils/regex.js';
import { badRequest, conflict, notFound } from '../utils/ApiError.js';

const SELLER = { path: 'sellerId', select: 'fullName customerNo' };
// Delivery costs a % of the products' total with a minimum amount; the admin sets both.
async function deliveryRules() {
  const s = await CompanySettings.findOne({ key: 'main' }).lean();
  return { min: s?.deliveryMin ?? 50, rate: s?.deliveryRate ?? 2 };
}
const chargeFor = (total, rules) => Math.max(rules.min, round2((total * rules.rate) / 100));
export async function getDelivery(_req, res) { res.json({ success: true, delivery: await deliveryRules() }); }
export async function updateDelivery(req, res) {
  await CompanySettings.findOneAndUpdate({ key: 'main' }, { deliveryMin: req.body.min, deliveryRate: req.body.rate }, { upsert: true });
  res.json({ success: true, delivery: await deliveryRules() });
}
// Buyers never learn who the seller is: the seller is left out of everything sent to them.
const hideSeller = ({ sellerId, ...order }) => order;

const checkId = (id) => { if (!mongoose.isValidObjectId(id)) throw badRequest('Invalid id'); };

// ---------- Public: the product list. Nothing about the seller is included.
export async function listProducts(req, res) {
  const { search = '', category = '' } = req.query;
  const inactive = await Customer.find({ status: { $ne: 'active' } }).distinct('_id');
  const q = { status: 'active', sellerId: { $nin: inactive } };
  if (category) q.category = String(category);
  if (search) q.name = new RegExp(esc(String(search)), 'i');
  res.json({ success: true, delivery: await deliveryRules(), items: await Product.find(q).sort({ createdAt: -1 }).limit(200).select('-sellerId').lean() });
}

// ---------- Selling (customer: own products; admin: company and all products)
const ownerFilter = (req) => (req.role === 'admin' ? {} : { sellerId: req.user._id });

export async function myProducts(req, res) {
  res.json({ success: true, items: await Product.find({ status: 'active', ...ownerFilter(req) }).sort({ createdAt: -1 }).populate(SELLER).lean() });
}
export async function createProduct(req, res) {
  const product = await Product.create({ ...req.body, sellerId: req.role === 'admin' ? null : req.user._id });
  res.status(201).json({ success: true, product });
}
export async function updateProduct(req, res) {
  checkId(req.params.id);
  const product = await Product.findOneAndUpdate({ _id: req.params.id, status: 'active', ...ownerFilter(req) }, req.body, { new: true, runValidators: true });
  if (!product) throw notFound('Product not found');
  res.json({ success: true, product });
}
// Removing keeps the record for old orders; waiting orders are rejected.
export async function removeProduct(req, res) {
  checkId(req.params.id);
  const product = await Product.findOneAndUpdate({ _id: req.params.id, status: 'active', ...ownerFilter(req) }, { status: 'removed' });
  if (!product) throw notFound('Product not found');
  await Order.updateMany({ productId: product._id, status: 'pending' }, { status: 'rejected' });
  res.json({ success: true });
}

// ---------- Buying
async function createOrder(buyerId, { productId, quantity, delivery }) {
  const found = await Product.findOne({ _id: productId, status: 'active' }).populate('sellerId', 'status');
  if (!found || (found.sellerId && found.sellerId.status !== 'active')) throw notFound('Product not found');
  if (String(found.sellerId?._id) === String(buyerId)) throw badRequest('A seller cannot buy their own product');
  // Taking the stock and checking there is enough happen in one step, so two buyers cannot get the same items.
  const product = await Product.findOneAndUpdate({ _id: productId, status: 'active', stock: { $gte: quantity } }, { $inc: { stock: -quantity } });
  if (!product) throw conflict(`Only ${found.stock} available`);
  const total = round2(product.price * quantity);
  return Order.create({
    productId, quantity, buyerId, sellerId: product.sellerId,
    name: product.name, unit: product.unit, price: product.price, total, delivery, deliveryCharge: delivery ? chargeFor(total, await deliveryRules()) : 0,
  });
}
export async function placeOrder(req, res) {
  const order = await createOrder(req.user._id, req.body);
  res.status(201).json({ success: true, order: hideSeller(order.toObject()) });
}

// ---------- Admin: add, change and delete orders
export async function adminCreateOrder(req, res) {
  if (!(await Customer.exists({ _id: req.body.buyerId, status: 'active' }))) throw badRequest('Buyer not found');
  res.status(201).json({ success: true, order: await createOrder(req.body.buyerId, req.body) });
}

// Waiting and completed orders hold stock; rejected and cancelled ones do not.
const held = (status, quantity) => (status === 'pending' || status === 'completed' ? quantity : 0);

export async function adminUpdateOrder(req, res) {
  checkId(req.params.id);
  const old = await Order.findById(req.params.id);
  if (!old) throw notFound('Order not found');
  const { quantity, delivery, status, deliveryCharge: typed } = req.body;
  const more = held(status, quantity) - held(old.status, old.quantity);
  if (more > 0 && !(await Product.findOneAndUpdate({ _id: old.productId, status: 'active', stock: { $gte: more } }, { $inc: { stock: -more } }))) throw conflict('Not enough stock for this change');
  const total = round2(old.price * quantity);
  // A charge typed by the admin wins; otherwise it is kept, and only worked out again if the order changed.
  let deliveryCharge = 0;
  if (delivery) deliveryCharge = typed ?? (old.delivery && quantity === old.quantity ? old.deliveryCharge : chargeFor(total, await deliveryRules()));
  // Matching the old values stops two changes at once from moving the stock twice.
  const order = await Order.findOneAndUpdate({ _id: old._id, status: old.status, quantity: old.quantity }, { quantity, delivery, status, total, deliveryCharge }, { new: true });
  if (!order) {
    if (more > 0) await Product.updateOne({ _id: old.productId }, { $inc: { stock: more } });
    throw conflict('This order was just changed, try again');
  }
  if (more < 0) await Product.updateOne({ _id: old.productId }, { $inc: { stock: -more } });
  res.json({ success: true, order });
}

// Deleting a waiting order puts its items back; a completed sale has already left the shelf.
export async function adminDeleteOrder(req, res) {
  checkId(req.params.id);
  const order = await Order.findByIdAndDelete(req.params.id);
  if (!order) throw notFound('Order not found');
  if (order.status === 'pending') await Product.updateOne({ _id: order.productId }, { $inc: { stock: order.quantity } });
  res.json({ success: true });
}

const PARTY = 'fullName customerNo phone address';
export async function myOrders(req, res) {
  const find = (q) => Order.find(q).sort({ createdAt: -1 }).limit(100);
  const [bought, sold] = await Promise.all([
    find({ buyerId: req.user._id }).select('-sellerId').lean(),
    find({ sellerId: req.user._id }).populate('buyerId', PARTY).lean(),
  ]);
  res.json({ success: true, bought, sold });
}
export async function allOrders(_req, res) {
  const items = await Order.find().sort({ createdAt: -1 }).limit(200).populate('buyerId', PARTY).populate('sellerId', PARTY).lean();
  res.json({ success: true, items });
}

// The buyer may cancel; the seller (or admin) may complete or reject. Only waiting orders can change.
export async function setOrderStatus(req, res) {
  checkId(req.params.id);
  const { status } = req.body;
  const q = { _id: req.params.id, status: 'pending' };
  if (req.role !== 'admin') q[status === 'cancelled' ? 'buyerId' : 'sellerId'] = req.user._id;
  const order = await Order.findOneAndUpdate(q, { status }, { new: true });
  if (!order) throw notFound('This order cannot be changed');
  if (status !== 'completed') await Product.updateOne({ _id: order.productId }, { $inc: { stock: order.quantity } });
  res.json({ success: true, order: req.role === 'admin' ? order : hideSeller(order.toObject()) });
}
