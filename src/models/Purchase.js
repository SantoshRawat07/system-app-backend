import mongoose from 'mongoose';

const item = new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 120 },
  price: { type: Number, required: true, min: 0.01 },
  qty: { type: Number, required: true, min: 1, default: 1, validate: { validator: Number.isInteger, message: 'Quantity must be a whole number' } },
}, { _id: false });

// One purchase a customer made from the company. The bonus is fixed at the rate that applied on the day.
const schema = new mongoose.Schema(
  {
    customerId: { type: mongoose.Schema.Types.ObjectId, ref: 'Customer', required: true, index: true },
    items: { type: [item], default: [] },
    totalAmount: { type: Number, required: true, min: 0.01 },
    billNo: { type: String, trim: true },
    billFile: { type: String, default: '' }, // private file name, served only through authenticated routes
    purchasedAt: { type: Date, default: Date.now, index: true },
    note: { type: String, trim: true, default: '', maxlength: 300 },
    bonusRate: { type: Number, required: true },
    bonusAmount: { type: Number, required: true, min: 0 },
    // Bajar Pratinidhi commission for the member who brought this customer (fixed when the purchase is recorded).
    repMemberId: { type: mongoose.Schema.Types.ObjectId, ref: 'Member', default: null, index: true },
    memberRate: { type: Number, default: 0 },
    memberAmount: { type: Number, default: 0, min: 0 },
    repRate: { type: Number, default: 0 },
    repAmount: { type: Number, default: 0, min: 0 },
    status: { type: String, enum: ['active', 'void'], default: 'active', index: true },
    voidedAt: Date,
    voidReason: { type: String, default: '' },
    enteredBy: { role: { type: String, enum: ['staff', 'admin'] }, id: mongoose.Schema.Types.ObjectId, name: String },
  },
  { timestamps: true, toJSON: { transform: (_d, r) => { delete r.__v; return r; } } }
);
// The same bill number cannot be entered twice while the earlier purchase is still valid.
schema.index({ billNo: 1 }, { unique: true, partialFilterExpression: { billNo: { $type: 'string' }, status: 'active' } });
schema.index({ 'enteredBy.id': 1, createdAt: -1 });
export default mongoose.model('Purchase', schema);
