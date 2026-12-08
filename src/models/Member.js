import mongoose from 'mongoose';

const schema = new mongoose.Schema(
  {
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
  },
  { timestamps: true, toJSON: { transform: (_d, r) => { delete r.__v; return r; } } }
);
schema.index({ fullName: 'text', designation: 'text', email: 'text' });
export default mongoose.model('Member', schema);
