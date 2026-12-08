import Admin from '../models/Admin.js';
import { env } from '../config/env.js';

// Creates the initial admin from environment variables (never from a public endpoint).
export async function ensureAdmin() {
  if (!env.adminEmail || !env.adminPassword) return;
  const exists = await Admin.findOne({ email: env.adminEmail.toLowerCase() });
  if (exists) return;
  await Admin.create({ fullName: env.adminName, email: env.adminEmail, passwordHash: await Admin.hash(env.adminPassword) });
  console.log(`[setup] Initial admin created: ${env.adminEmail}`);
}
