import { connectDB, disconnectDB } from '../config/db.js';
import Member from '../models/Member.js';
import Customer from '../models/Customer.js';
import Service from '../models/Service.js';
import CompanyContent from '../models/CompanyContent.js';
import ContactMessage from '../models/ContactMessage.js';
import { defaultServices } from '../utils/defaultContent.js';
import { ensureAdmin } from './ensureAdmin.js';
import { backfillCustomerNumbers } from './companyMembers.js';

// Idempotent. Seeds the admin (from env), default services, and optionally demo members.
export async function seedAll({ reset = false, demo = false } = {}) {
  if (reset) await Promise.all([Member, Customer, Service, CompanyContent, ContactMessage].map((M) => M.deleteMany({})));
  await ensureAdmin();
  await backfillCustomerNumbers();
  if (!(await Service.countDocuments())) { await Service.insertMany(defaultServices); console.log('[seed] sample services added'); }
  if (!(await CompanyContent.countDocuments())) await CompanyContent.create({ key: 'main', data: {} });
  if (demo && !(await Member.countDocuments())) {
    await Member.insertMany([
      { fullName: 'Sample Member One', designation: 'Chairperson', designationNe: 'अध्यक्ष', bio: 'Demo profile – replace from the admin dashboard.', bioNe: 'डेमो प्रोफाइल – एडमिन ड्यासबोर्डबाट बदल्नुहोस्।', order: 1 },
      { fullName: 'Sample Member Two', designation: 'Manager', designationNe: 'व्यवस्थापक', bio: 'Demo profile – replace from the admin dashboard.', bioNe: 'डेमो प्रोफाइल – एडमिन ड्यासबोर्डबाट बदल्नुहोस्।', order: 2 },
      { fullName: 'Sample Member Three', designation: 'Coordinator', designationNe: 'संयोजक', bio: 'Demo profile – replace from the admin dashboard.', bioNe: 'डेमो प्रोफाइल – एडमिन ड्यासबोर्डबाट बदल्नुहोस्।', order: 3 },
    ]);
    console.log('[seed] demo members added');
  }
}

if (process.argv[1] && process.argv[1].endsWith('seed.js')) {
  await connectDB();
  await seedAll({ reset: process.argv.includes('--reset'), demo: true });
  await disconnectDB();
}
