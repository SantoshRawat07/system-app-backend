import mongoose from 'mongoose';

// A person who invests money with the company. Members bring investors; the admin confirms them and records the payouts.
const schema = new mongoose.Schema(
  {
    fullName: { type: String, required: true, trim: true, maxlength: 100 },
    phone: { type: String, trim: true, default: '' },
    email: { type: String, trim: true, lowercase: true, default: '' },
    address: { type: String, trim: true, default: '', maxlength: 250 },
    amount: { type: Number, default: 0, min: 0 },
    investedAt: { type: Date, default: Date.now },
    note: { type: String, trim: true, default: '', maxlength: 500 },
    broughtBy: { type: mongoose.Schema.Types.ObjectId, ref: 'Member', required: true, index: true },
    status: { type: String, enum: ['pending', 'active', 'closed'], default: 'pending', index: true },
    createdBy: { role: String, id: mongoose.Schema.Types.ObjectId },
  },
  { timestamps: true, toJSON: { transform: (_d, r) => { delete r.__v; return r; } } }
);
export default mongoose.model('Investor', schema);
