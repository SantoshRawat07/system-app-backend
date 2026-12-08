import mongoose from 'mongoose';

const schema = new mongoose.Schema(
  {
    titleEn: { type: String, required: true, trim: true },
    titleNe: { type: String, required: true, trim: true },
    descriptionEn: { type: String, trim: true, default: '' },
    descriptionNe: { type: String, trim: true, default: '' },
    detailsEn: { type: String, trim: true, default: '' },
    detailsNe: { type: String, trim: true, default: '' },
    icon: { type: String, default: 'ShoppingBasket' },
    image: { type: String, default: '' },
    order: { type: Number, default: 0 },
    enabled: { type: Boolean, default: true, index: true },
  },
  { timestamps: true, toJSON: { transform: (_d, r) => { delete r.__v; return r; } } }
);
export default mongoose.model('Service', schema);
