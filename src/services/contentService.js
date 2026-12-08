import CompanyContent from '../models/CompanyContent.js';
import { defaultContent } from '../utils/defaultContent.js';

const isObj = (v) => v && typeof v === 'object' && !Array.isArray(v);
// Stored values override defaults; arrays replace wholesale.
export const deepMerge = (base, over) => {
  if (!isObj(base) || !isObj(over)) return over === undefined ? base : over;
  const out = { ...base };
  for (const k of Object.keys(over)) out[k] = k in base ? deepMerge(base[k], over[k]) : over[k];
  return out;
};

export async function getContent() {
  const doc = await CompanyContent.findOne({ key: 'main' }).lean();
  return deepMerge(defaultContent, doc?.data || {});
}

export async function saveContent(patch) {
  const doc = (await CompanyContent.findOne({ key: 'main' })) || new CompanyContent({ key: 'main', data: {} });
  doc.data = deepMerge(doc.data || {}, patch);
  doc.markModified('data');
  await doc.save();
  return getContent();
}
