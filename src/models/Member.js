import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import { MEMBER_CODE_RE, newMemberCode } from '../utils/codes.js';

const schema = new mongoose.Schema(
  {
    memberCode: { type: String, unique: true, sparse: true, match: [MEMBER_CODE_RE, 'Invalid member code'] },
    shareKitta: { type: Number, min: 0, default: 0, validate: { validator: Number.isInteger, message: 'Shares must be a whole number' } },
    fullName: { type: String, required: true, trim: true },
    email: { type: String, trim: true, lowercase: true, default: '' },
    phone: { type: String, trim: true, default: '' },
    photo: { type: String, default: '' },
    designation: { type: String, trim: true, default: '' },
    designationNe: { type: String, trim: true, default: '' },
    bio: { type: String, trim: true, default: '' },
    bioNe: { type: String, trim: true, default: '' },
    joiningDate: { type: Date, default: Date.now },
    status: { type: String, enum: ['active', 'inactive'], default: 'active', index: true },
    // Only publicly approved members appear on the website
    isPublic: { type: Boolean, default: true },
    showContact: { type: Boolean, default: false },
    order: { type: Number, default: 0 },
    // Members can log in to see their shares and earnings. The admin sets the password; the hash is never returned.
    // The member above this one in the chain (their "bridge"). The bridge can see this member's customers and investors.
    bridgeId: { type: mongoose.Schema.Types.ObjectId, ref: 'Member', default: null, index: true },
    passwordHash: { type: String, select: false },
    loginEnabled: { type: Boolean, default: false },
    lastLoginAt: Date,
  },
  { timestamps: true, toJSON: { transform: (_d, r) => { delete r.__v; delete r.passwordHash; return r; } } }
);
// Every member gets a code the first time they are saved; it never changes afterwards.
schema.pre('validate', async function () { if (!this.memberCode && this.fullName) this.memberCode = await newMemberCode(this.fullName); });
schema.index({ fullName: 'text', designation: 'text', email: 'text' });
schema.methods.comparePassword = function (pw) { return this.passwordHash ? bcrypt.compare(pw, this.passwordHash) : Promise.resolve(false); };
schema.statics.hash = (pw) => bcrypt.hash(pw, 12);
export default mongoose.model('Member', schema);
