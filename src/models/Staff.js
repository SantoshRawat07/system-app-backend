import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

// Staff members who record customer purchases. Created by the admin only (no public sign-up).
const schema = new mongoose.Schema(
  {
    fullName: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    phone: { type: String, trim: true, default: '' },
    passwordHash: { type: String, required: true, select: false },
    status: { type: String, enum: ['active', 'inactive'], default: 'active', index: true },
    lastLoginAt: Date,
  },
  { timestamps: true, toJSON: { transform: (_d, r) => { delete r.passwordHash; delete r.__v; return r; } } }
);
schema.methods.comparePassword = function (pw) { return bcrypt.compare(pw, this.passwordHash); };
schema.statics.hash = (pw) => bcrypt.hash(pw, 12);
export default mongoose.model('Staff', schema);
