import fs from 'node:fs';
import { connectDB, disconnectDB } from '../config/db.js';
import Member from '../models/Member.js';
import Customer from '../models/Customer.js';
import { shareholding } from '../utils/company.js';

const FILE = new URL('../../data/company-members.json', import.meta.url);

// Gives every customer a number (oldest first). Safe to run repeatedly.
export async function backfillCustomerNumbers() {
  const todo = await Customer.find({ customerNo: { $exists: false } }).sort({ createdAt: 1 });
  for (const c of todo) { await c.save(); console.log(`[codes] ${c.customerNo}  ${c.fullName}`); }
  return todo.length;
}

// Adds or updates the company's members and their shares from data/company-members.json.
// Existing members are matched by name and keep their other details. Safe to run repeatedly.
export async function seedCompanyMembers() {
  const { members } = JSON.parse(fs.readFileSync(FILE, 'utf8'));
  for (const [i, m] of members.entries()) {
    let doc = await Member.findOne({ $expr: { $eq: [{ $toLower: '$fullName' }, m.fullName.toLowerCase()] } });
    if (!doc) doc = new Member({ fullName: m.fullName, designation: 'Member', designationNe: 'सदस्य', isPublic: false, order: i + 1 });
    doc.shareKitta = m.shareKitta;
    await doc.save();
    console.log(`[members] ${doc.memberCode}  ${doc.fullName}  ${doc.shareKitta} kitta`);
  }
  // Demo profiles from the first setup are hidden and deactivated (not deleted).
  const demo = await Member.updateMany({ fullName: /^Sample Member /, status: 'active' }, { $set: { status: 'inactive', isPublic: false } });
  if (demo.modifiedCount) console.log(`[members] ${demo.modifiedCount} demo members deactivated`);
}

if (process.argv[1]?.endsWith('companyMembers.js')) {
  await connectDB();
  await seedCompanyMembers();
  await backfillCustomerNumbers();
  console.log('[shares]', await shareholding());
  await disconnectDB();
}
