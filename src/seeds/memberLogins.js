import fs from 'node:fs';
import crypto from 'node:crypto';
import { connectDB, disconnectDB } from '../config/db.js';
import Member from '../models/Member.js';

// Creates a login for every company member listed in data/company-members.json (and for any member that has none).
// Emails use example.com on purpose (they are not real mailboxes); change them in Admin > Members.
// Random passwords are written to data/member-logins.txt, which is git-ignored. Members that already have a login are left alone.
const OUT = new URL('../../data/member-logins.txt', import.meta.url);
const ALPHA = 'abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const pw = () => Array.from(crypto.randomBytes(10), (b) => ALPHA[b % ALPHA.length]).join('') + '@7';

await connectDB();
const lines = [];
for (const m of await Member.find({ status: 'active', loginEnabled: { $ne: true }, memberCode: { $exists: true } }).sort({ memberCode: 1 })) {
  const email = `${m.fullName.toLowerCase().replace(/[^a-z]+/g, '.').replace(/^\.|\.$/g, '')}@example.com`;
  const password = pw();
  m.email = email; m.passwordHash = await Member.hash(password); m.loginEnabled = true;
  await m.save();
  lines.push(`${m.memberCode}\t${m.fullName}\t${email}\t${password}`);
  console.log(`[member-login] ${m.memberCode}  ${m.fullName}  ${email}`);
}
if (lines.length) fs.appendFileSync(OUT, lines.join('\n') + '\n');
console.log(`[member-login] ${lines.length} account(s) created${lines.length ? ' -> backend/data/member-logins.txt' : ''}`);
await disconnectDB();
