import mongoose from 'mongoose';

export const PRODUCT_CATEGORIES = ['grocery', 'vegetables', 'dairy', 'household', 'personal', 'other'];
export const PRODUCT_UNITS = ['kg', 'litre', 'packet', 'piece', 'dozen'];

// A household item for sale. sellerId null means the company itself sells it.
const schema = new mongoose.Schema(
  {
    sellerId: { type: mongoose.Schema.Types.ObjectId, ref: 'Customer', default: null, index: true },
    name: { type: String, required: true, trim: true, maxlength: 120 },
    category: { type: String, enum: PRODUCT_CATEGORIES, default: 'grocery' },
    unit: { type: String, enum: PRODUCT_UNITS, default: 'kg' },
    price: { type: Number, required: true, min: 0.01 },
    stock: { type: Number, required: true, min: 0 },
    description: { type: String, default: '', maxlength: 500 },
    status: { type: String, enum: ['active', 'removed'], default: 'active', index: true },
  },
  { timestamps: true }
);

export default mongoose.model('Product', schema);
