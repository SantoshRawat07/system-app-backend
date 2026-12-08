import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

const schema = new mongoose.Schema(
  {
    fullName: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    phone: { type: String, required: true, unique: true, trim: true },
    passwordHash: { type: String, required: true, select: false },
    address: { type: String, trim: true, default: '' },
    photo: { type: String, default: '' },
    memberId: { type: mongoose.Schema.Types.ObjectId, ref: 'Member', default: null, index: true },
    registrationType: { type: String, enum: ['member', 'independent'], default: 'independent' },
    status: { type: String, enum: ['active', 'inactive'], default: 'active', index: true },
    resetTokenHash: { type: String, select: false },
    resetTokenExpires: { type: Date, select: false },
    lastLoginAt: Date,
  },
  { timestamps: true, toJSON: { transform: (_d, r) => { delete r.passwordHash; delete r.resetTokenHash; delete r.resetTokenExpires; delete r.__v; return r; } } }
);
schema.pre('validate', function (next) { this.registrationType = this.memberId ? 'member' : 'independent'; next(); });
schema.methods.comparePassword = function (pw) { return bcrypt.compare(pw, this.passwordHash); };
schema.statics.hash = (pw) => bcrypt.hash(pw, 12);
export default mongoose.model('Customer', schema);
