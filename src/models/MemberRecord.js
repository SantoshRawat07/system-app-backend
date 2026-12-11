import mongoose from 'mongoose';

// A member's own notes about savings: money, land, food or anything else. Records only; the app does not hold money.
const schema = new mongoose.Schema(
  {
    memberId: { type: mongoose.Schema.Types.ObjectId, ref: 'Member', required: true, index: true },
    kind: { type: String, enum: ['money', 'land', 'food', 'other'], default: 'money' },
    title: { type: String, required: true, trim: true, maxlength: 120 },
    amount: { type: Number, default: 0, min: 0 },
    date: { type: Date, default: Date.now },
    note: { type: String, trim: true, default: '', maxlength: 500 },
  },
  { timestamps: true, toJSON: { transform: (_d, r) => { delete r.__v; return r; } } }
);
export default mongoose.model('MemberRecord', schema);
