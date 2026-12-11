import { bonusOverview } from '../utils/bonus.js';
import Member from '../models/Member.js';
import Service from '../models/Service.js';
import Customer from '../models/Customer.js';
import ContactMessage from '../models/ContactMessage.js';
import { getContent } from '../services/contentService.js';

export const content = async (_req, res) => res.json({ success: true, content: await getContent() });
export const services = async (_req, res) => res.json({ success: true, items: await Service.find({ enabled: true }).sort({ order: 1, createdAt: 1 }) });

// Only active + publicly approved members. Contact details only when the member opted in.
export async function members(_req, res) {
  const list = await Member.find({ status: 'active', isPublic: true }).sort({ order: 1, joiningDate: 1 }).lean();
  res.json({
    success: true,
    items: list.map((m) => ({
      _id: m._id, fullName: m.fullName, designation: m.designation, designationNe: m.designationNe, bio: m.bio, bioNe: m.bioNe, photo: m.photo,
      ...(m.showContact ? { email: m.email, phone: m.phone } : {}),
    })),
  });
}
// Dropdown for customer registration: id + name + post only.
export async function memberOptions(_req, res) {
  const list = await Member.find({ status: 'active' }).sort({ fullName: 1 }).select('fullName designation designationNe photo').lean();
  res.json({ success: true, items: list });
}

export async function dashboardStats(_req, res) {
  const bonus = await bonusOverview();
  const [totalCustomers, independent, totalMembers, activeMembers, totalServices, activeServices, newMessages, recent, recentMessages] = await Promise.all([
    Customer.countDocuments(), Customer.countDocuments({ registrationType: 'independent' }),
    Member.countDocuments(), Member.countDocuments({ status: 'active' }),
    Service.countDocuments(), Service.countDocuments({ enabled: true }),
    ContactMessage.countDocuments({ status: 'new' }),
    Customer.find().sort({ createdAt: -1 }).limit(6).populate('memberId', 'fullName'),
    ContactMessage.find().sort({ createdAt: -1 }).limit(5),
  ]);
  res.json({ success: true, stats: { totalCustomers, memberCustomers: totalCustomers - independent, independentCustomers: independent, totalMembers, activeMembers, totalServices, activeServices, newMessages, bonus }, recentCustomers: recent, recentMessages });
}
