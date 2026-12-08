import mongoose from 'mongoose';

// Singleton document holding all editable bilingual website content.
const schema = new mongoose.Schema(
  { key: { type: String, default: 'main', unique: true }, data: { type: mongoose.Schema.Types.Mixed, default: {} } },
  { timestamps: true, minimize: false }
);
export default mongoose.model('CompanyContent', schema);
