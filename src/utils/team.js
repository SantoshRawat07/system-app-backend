import Member from '../models/Member.js';
import { badRequest } from './ApiError.js';

// Every member below this one in the bridge chain (children, grandchildren, ...). Guards against loops.
export async function downlineIds(memberId) {
  const seen = new Set([String(memberId)]);
  let frontier = [memberId];
  const out = [];
  while (frontier.length) {
    const kids = await Member.find({ bridgeId: { $in: frontier } }).select('_id').lean();
    frontier = [];
    for (const k of kids) if (!seen.has(String(k._id))) { seen.add(String(k._id)); out.push(k._id); frontier.push(k._id); }
  }
  return out;
}

// A bridge must be another member and must not create a loop (a member cannot sit below their own downline).
export async function assertBridge(memberId, bridgeId) {
  if (!bridgeId) return;
  if (memberId && String(memberId) === String(bridgeId)) throw badRequest('A member cannot be their own bridge', { bridgeId: 'A member cannot be their own bridge' });
  if (!(await Member.exists({ _id: bridgeId }))) throw badRequest('Bridge member not found', { bridgeId: 'Bridge member not found' });
  if (memberId && (await downlineIds(memberId)).some((id) => String(id) === String(bridgeId))) throw badRequest('That member is below this one in the chain', { bridgeId: 'That member is below this one in the chain' });
}
