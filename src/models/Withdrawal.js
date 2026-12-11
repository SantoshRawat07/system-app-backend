import mongoose from 'mongoose';

// A request to withdraw the customer's whole available bonus. The money split is fixed when it is requested.
const schema = new mongoose.Schema(
  {
    customerId: { type: mongoose.Schema.Types.ObjectId, ref: 'Customer', required: true },
    memberId: { type: mongoose.Schema.Types.ObjectId, ref: 'Member', default: null, index: true },
    // Introducer who earns the member share: a member, or the existing customer whose number the customer joined with.
    referrerId: { type: mongoose.Schema.Types.ObjectId, ref: 'Customer', default: null, index: true },
    grossAmount: { type: Number, required: true, min: 0.01 },
    customerAmount: { type: Number, required: true },
    companyAmount: { type: Number, required: true },
    memberAmount: { type: Number, required: true },
    rates: { customer: Number, company: Number, member: Number },
    status: { type: String, enum: ['pending', 'paid', 'rejected'], default: 'pending', index: true },
    processedAt: Date,
    processedBy: { id: mongoose.Schema.Types.ObjectId, name: String },
    note: { type: String, default: '', maxlength: 300 },
  },
  { timestamps: true, toJSON: { transform: (_d, r) => { delete r.__v; return r; } } }
);
// A customer can only have one open request at a time (also stops double-clicks and parallel requests).
schema.index({ customerId: 1 }, { unique: true, partialFilterExpression: { status: 'pending' } });
schema.index({ customerId: 1, createdAt: -1 });
export default mongoose.model('Withdrawal', schema);
