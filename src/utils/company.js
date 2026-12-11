import CompanySettings, { DEFAULT_TOTAL_SHARES } from '../models/CompanySettings.js';
import Member from '../models/Member.js';
import { badRequest } from './ApiError.js';

export const getTotalShares = async () => (await CompanySettings.findOne({ key: 'main' }).lean())?.totalShares ?? DEFAULT_TOTAL_SHARES;
export const percentOf = (kitta, total) => (total > 0 ? Math.round(((kitta || 0) / total) * 10000) / 100 : 0);

export async function shareholding() {
  const total = await getTotalShares();
  const [row] = await Member.aggregate([{ $group: { _id: null, allocated: { $sum: '$shareKitta' }, holders: { $sum: { $cond: [{ $gt: ['$shareKitta', 0] }, 1, 0] } } } }]);
  const allocated = row?.allocated || 0;
  return { totalShares: total, allocated, remaining: total - allocated, percentAllocated: percentOf(allocated, total), holders: row?.holders || 0, over: allocated > total };
}

// Shares can never be raised past the company's total. Lowering a holding, or editing other details
// while the register is already over-allocated, is always allowed so the problem can be fixed.
export async function assertSharesFit(newKitta, member) {
  if (newKitta === undefined || newKitta === null) return;
  const old = member?.shareKitta || 0;
  if (newKitta <= old) return;
  const total = await getTotalShares();
  const [row] = await Member.aggregate([{ $match: member?._id ? { _id: { $ne: member._id } } : {} }, { $group: { _id: null, sum: { $sum: '$shareKitta' } } }]);
  const after = (row?.sum || 0) + newKitta;
  if (after > total) {
    const free = Math.max(total - (after - newKitta), 0);
    const msg = `Total shares would be ${after.toLocaleString('en-US')} of ${total.toLocaleString('en-US')} (${percentOf(after, total)}%). At most ${free.toLocaleString('en-US')} kitta can still be given.`;
    throw badRequest(msg, { shareKitta: msg });
  }
}
