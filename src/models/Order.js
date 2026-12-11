import mongoose from 'mongoose';

// One buyer ordering one product. Name, unit and price are copied so later edits do not change old orders.
const schema = new mongoose.Schema(
  {
    productId: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
    buyerId: { type: mongoose.Schema.Types.ObjectId, ref: 'Customer', required: true, index: true },
    sellerId: { type: mongoose.Schema.Types.ObjectId, ref: 'Customer', default: null, index: true },
    name: String,
    unit: String,
    price: Number,
    quantity: { type: Number, required: true, min: 1 },
    total: Number, // products only
    delivery: { type: Boolean, default: false },
    deliveryCharge: { type: Number, default: 0 },
    status: { type: String, enum: ['pending', 'completed', 'rejected', 'cancelled'], default: 'pending', index: true },
  },
  { timestamps: true }
);

export default mongoose.model('Order', schema);
