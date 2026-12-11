import CompanySettings, { DEFAULT_EXPENSES } from '../models/CompanySettings.js';
import Purchase from '../models/Purchase.js';
import { round2 } from '../utils/bonus.js';

// Company expense heads, each a % of product sales (active purchases).
async function report() {
  const start = new Date(); start.setHours(0, 0, 0, 0);
  const [doc, [sales]] = await Promise.all([
    CompanySettings.findOne({ key: 'main' }).lean(),
    Purchase.aggregate([{ $match: { status: 'active' } }, { $group: { _id: null, total: { $sum: '$totalAmount' }, today: { $sum: { $cond: [{ $gte: ['$createdAt', start] }, '$totalAmount', 0] } } } }]),
  ]);
  const total = round2(sales?.total || 0), today = round2(sales?.today || 0);
  const serviceCharge = doc?.expenseServiceCharge ?? 19, repShare = doc?.expenseRepShare ?? 11;
  // The service charge comes off first. The representative share (marked heads only) is taken from what is left,
  // or from the full amount on heads marked repOnAmount.
  const split = (amount, rep, onAmount) => {
    const charge = round2((amount * serviceCharge) / 100), net = round2(amount - charge);
    const repAmount = rep ? round2(((onAmount ? amount : net) * repShare) / 100) : 0;
    return { amount, charge, net, repAmount, remaining: round2(net - repAmount) };
  };
  const items = (doc?.expenses?.length ? doc.expenses : DEFAULT_EXPENSES).map(({ nameNe, nameEn, percent, rep: savedRep, child: savedChild, repOnAmount: savedOnAmount }, n) => {
    const def = DEFAULT_EXPENSES.find((d) => d.nameEn === nameEn);
    const child = n > 0 && (savedChild ?? !!def?.child);
    // Lists saved before sub-heads existed have rep: false on them, so the default applies there.
    const rep = savedChild === undefined && child ? !!def?.rep : (savedRep ?? !!def?.rep);
    const repOnAmount = savedOnAmount ?? !!def?.repOnAmount;
    return { nameNe, nameEn, percent, rep, child, repOnAmount, ...split(round2((total * percent) / 100), rep, repOnAmount), today: split(round2((today * percent) / 100), rep, repOnAmount).remaining };
  });
  const KEYS = ['percent', 'amount', 'charge', 'net', 'repAmount', 'remaining', 'today'];
  const sumOf = (rows) => Object.fromEntries(KEYS.map((k) => [k, round2(rows.reduce((a, i) => a + i[k], 0))]));
  // A head with sub-heads under it is the sum of them.
  items.forEach((head, n) => {
    if (head.child) return;
    const end = items.findIndex((i, m) => m > n && !i.child);
    const kids = items.slice(n + 1, end === -1 ? items.length : end);
    if (kids.length) Object.assign(head, sumOf(kids), { subCount: kids.length, rep: kids.some((k) => k.rep) });
  });
  return { items, sales: { total, today }, serviceCharge, repShare, totals: sumOf(items.filter((i) => !i.child)) };
}

export async function getExpenses(_req, res) { res.json({ success: true, ...(await report()) }); }
export async function updateExpenses(req, res) {
  await CompanySettings.findOneAndUpdate({ key: 'main' }, { expenses: req.body.items, expenseServiceCharge: req.body.serviceCharge, expenseRepShare: req.body.repShare }, { upsert: true });
  res.json({ success: true, ...(await report()) });
}
