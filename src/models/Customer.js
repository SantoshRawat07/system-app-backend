import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import { CUSTOMER_NO_RE, newCustomerNo } from '../utils/codes.js';

const schema = new mongoose.Schema(
  {
    customerNo: { type: String, unique: true, sparse: true, match: [CUSTOMER_NO_RE, 'Invalid customer number'] },
    fullName: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    phone: { type: String, required: true, unique: true, trim: true },
    passwordHash: { type: String, required: true, select: false },
    address: { type: String, trim: true, default: '' },
    photo: { type: String, default: '' },
    memberId: { type: mongoose.Schema.Types.ObjectId, ref: 'Member', default: null, index: true },
    // Set when the customer signed up through an existing customer. That customer is their introducer and gets the introducer share of their bonus.
    referredBy: { type: mongoose.Schema.Types.ObjectId, ref: 'Customer', default: null, index: true },
    registrationType: { type: String, enum: ['member', 'customer', 'independent'], default: 'independent' },
    status: { type: String, enum: ['active', 'inactive'], default: 'active', index: true },
    resetTokenHash: { type: String, select: false },
    resetTokenExpires: { type: Date, select: false },
    lastLoginAt: Date,
  },
  { timestamps: true, toJSON: { transform: (_d, r) => { delete r.passwordHash; delete r.resetTokenHash; delete r.resetTokenExpires; delete r.__v; return r; } } }
);
schema.pre('validate', function (next) { this.registrationType = this.memberId ? 'member' : this.referredBy ? 'customer' : 'independent'; next(); });
// Every customer gets a number the first time they are saved (older accounts get one on the next save or seed run).
schema.pre('validate', async function () { if (!this.customerNo) this.customerNo = await newCustomerNo(); });
schema.methods.comparePassword = function (pw) { return bcrypt.compare(pw, this.passwordHash); };
schema.statics.hash = (pw) => bcrypt.hash(pw, 12);
export default mongoose.model('Customer', schema);
