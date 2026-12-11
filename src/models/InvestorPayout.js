import mongoose from 'mongoose';

// One profit amount recorded for an investor. The split is fixed when it is recorded.
const schema = new mongoose.Schema(
  {
    investorId: { type: mongoose.Schema.Types.ObjectId, ref: 'Investor', required: true, index: true },
    broughtBy: { type: mongoose.Schema.Types.ObjectId, ref: 'Member', required: true, index: true },
    bridgeId: { type: mongoose.Schema.Types.ObjectId, ref: 'Member', default: null, index: true },
    amount: { type: Number, required: true, min: 0.01 },
    memberAmount: { type: Number, required: true },
    bridgeAmount: { type: Number, required: true },
    companyAmount: { type: Number, required: true },
    rates: { member: Number, bridge: Number },
    paidAt: { type: Date, default: Date.now },
    note: { type: String, trim: true, default: '', maxlength: 300 },
  },
  { timestamps: true, toJSON: { transform: (_d, r) => { delete r.__v; return r; } } }
);
export default mongoose.model('InvestorPayout', schema);
