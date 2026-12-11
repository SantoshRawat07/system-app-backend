import { z } from 'zod';

const str = (max = 200) => z.string().trim().max(max);
const req = (label, max = 200) => z.string({ required_error: `${label} is required` }).trim().min(1, `${label} is required`).max(max);
const email = z.string().trim().toLowerCase().email('Enter a valid email address').max(150);
const phone = z.string().trim().regex(/^[0-9]{10}$/, 'Phone number must be exactly 10 digits');
const password = z.string().min(8, 'Password must be at least 8 characters').max(100)
  .regex(/[A-Za-z]/, 'Password needs a letter').regex(/[0-9]/, 'Password needs a number');
const objectId = z.string().regex(/^[a-f\d]{24}$/i, 'Invalid id');
const optId = z.preprocess((v) => (v === '' || v === 'null' || v === undefined ? null : v), objectId.nullable());
const bool = z.preprocess((v) => (v === 'true' ? true : v === 'false' ? false : v), z.boolean());
const status = z.enum(['active', 'inactive']);

export const customerRegister = z.object({
  fullName: req('Full name', 100), email, phone, password, confirmPassword: z.string(),
  address: req('Address', 250),
  memberId: optId.optional().default(null),
  referrerNo: z.string().trim().toUpperCase().max(30).optional().default(''),
}).refine((d) => d.password === d.confirmPassword, { path: ['confirmPassword'], message: 'Passwords do not match' });

export const memberAddCustomer = z.object({
  fullName: req('Full name', 100), email, phone, password, address: req('Address', 250),
});

export const login = z.object({ identifier: req('Email or phone', 150).refine((v) => (v.includes('@') ? email.safeParse(v).success : /^[0-9]{10}$/.test(v)), 'Enter an email or a 10-digit phone number'), password: z.string().min(1, 'Password is required'), remember: bool.optional().default(false) });
export const forgot = z.object({ identifier: req('Email or phone', 150) });
export const reset = z.object({ token: req('Token', 200), password });
export const changePassword = z.object({ currentPassword: z.string().min(1), newPassword: password });

export const customerProfile = z.object({ fullName: req('Full name', 100), phone, address: req('Address', 250), email: email.optional() });
export const adminCustomerUpdate = z.object({
  fullName: req('Full name', 100).optional(), email: email.optional(), phone: phone.optional(), address: str(250).optional(),
  status: status.optional(), memberId: optId.optional(),
});
export const adminCustomerCreate = customerRegister.innerType().extend({ status: status.optional() }).refine((d) => d.password === d.confirmPassword, { path: ['confirmPassword'], message: 'Passwords do not match' });

export const member = z.object({
  fullName: req('Full name', 100), email: email.or(z.literal('')).optional().default(''), phone: phone.or(z.literal('')).optional().default(''),
  designation: req('Designation', 100), designationNe: str(100).optional().default(''),
  bio: str(600).optional().default(''), bioNe: str(600).optional().default(''),
  joiningDate: z.coerce.date().optional(), status: status.optional().default('active'),
  shareKitta: z.coerce.number({ invalid_type_error: 'Enter the number of shares' }).int('Shares must be a whole number').min(0, 'Shares cannot be negative').max(1_000_000_000, 'Too many shares').optional(),
  password: z.preprocess((v) => (v === '' || v === null ? undefined : v), password.optional()),
  bridgeId: optId.optional(),
  removePhoto: z.string().optional(), isPublic: bool.optional().default(true), showContact: bool.optional().default(false), order: z.coerce.number().int().optional().default(0),
});
export const memberUpdate = member.partial();
export const shareholdingUpdate = z.object({ totalShares: z.coerce.number({ invalid_type_error: 'Enter a number' }).int('Must be a whole number').min(1, 'Must be at least 1').max(1_000_000_000, 'Too large') });

export const service = z.object({
  titleEn: req('English title', 120), titleNe: req('Nepali title', 120),
  descriptionEn: str(500).optional().default(''), descriptionNe: str(500).optional().default(''),
  detailsEn: str(3000).optional().default(''), detailsNe: str(3000).optional().default(''),
  removeImage: z.string().optional(), icon: str(50).optional().default('ShoppingBasket'), order: z.coerce.number().int().optional().default(0), enabled: bool.optional().default(true),
});
export const serviceUpdate = service.partial();

export const contactMessage = z.object({
  fullName: req('Full name', 100), email, phone: phone.or(z.literal('')).optional().default(''),
  subject: req('Subject', 150), message: req('Message', 3000).refine((v) => v.length >= 10, 'Message is too short'),
});
export const messageStatus = z.object({ status: z.enum(['new', 'read', 'responded']) });

export const adminProfile = z.object({ fullName: req('Full name', 100), email });
export const content = z.record(z.any());

// ---------- Staff, purchases and bonus
const money = (label) => z.coerce.number({ invalid_type_error: `${label} must be a number` }).positive(`${label} must be more than 0`).max(10_000_000, `${label} is too large`);
const blankToUndefined = (v) => (v === '' || v === null ? undefined : v);
// Multipart forms send the product list as a JSON string.
const jsonList = (schema, max, msg) => z.preprocess((v) => {
  if (v === undefined || v === null || v === '') return [];
  if (typeof v !== 'string') return v;
  try { return JSON.parse(v); } catch { return 'invalid'; }
}, z.array(schema, { invalid_type_error: 'Products are not valid' }).max(max, msg));

export const purchaseItem = z.object({
  name: req('Product name', 120),
  price: money('Price'),
  qty: z.coerce.number({ invalid_type_error: 'Quantity must be a number' }).int('Quantity must be a whole number').min(1, 'Quantity must be at least 1').max(100000, 'Quantity is too large').default(1),
});
export const purchase = z.object({
  customerId: objectId,
  items: jsonList(purchaseItem, 100, 'At most 100 products per purchase'),
  totalAmount: z.preprocess(blankToUndefined, money('Total amount').optional()),
  billNo: z.preprocess(blankToUndefined, str(60).optional()),
  purchasedAt: z.preprocess(blankToUndefined, z.coerce.date({ invalid_type_error: 'Enter a valid date' }).optional()),
  note: str(300).optional().default(''),
});
export const voidPurchase = z.object({ reason: req('Reason', 200).refine((v) => v.length >= 3, 'Give a short reason') });

export const staffCreate = z.object({ fullName: z.preprocess(blankToUndefined, str(100).optional()), email, phone: phone.or(z.literal('')).optional().default(''), password })
  .transform((d) => ({ ...d, fullName: d.fullName || d.email.split('@')[0] }));
export const staffUpdate = z.object({
  fullName: z.preprocess(blankToUndefined, str(100).optional()), email: email.optional(), phone: phone.or(z.literal('')).optional(),
  status: status.optional(), password: z.preprocess(blankToUndefined, password.optional()),
});

export const withdrawalProcess = z.object({ status: z.enum(['paid', 'rejected']), note: str(300).optional().default('') });
export const bonusSettings = z.object({
  bonusRate: z.coerce.number().min(0, 'Cannot be negative').max(100, 'At most 100'),
  customerShare: z.coerce.number().min(0).max(100), companyShare: z.coerce.number().min(0).max(100), memberShare: z.coerce.number().min(0).max(100),
  memberBonusRate: z.coerce.number().min(0, 'Cannot be negative').max(100, 'At most 100').optional().default(0),
  memberOwnShare: z.coerce.number().min(0, 'Cannot be negative').max(100, 'At most 100').optional().default(70),
  savingsInterestRate: z.coerce.number().min(0).max(100).optional().default(1.5),
  savingsMemberShare: z.coerce.number().min(0).max(100).optional().default(70),
  profitShareholderPart: z.coerce.number().min(0).max(100).optional().default(50),
  investorOwnShare: z.coerce.number().min(0).max(100).optional().default(70),
  investorBridgeShare: z.coerce.number().min(0).max(100).optional().default(11),
  repRate: z.coerce.number().min(0, 'Cannot be negative').max(100, 'At most 100').optional().default(1),
  withdrawalMonths: z.coerce.number().int('Whole months only').min(1, 'At least 1 month').max(24, 'At most 24 months'),
}).refine((d) => Math.abs(d.customerShare + d.companyShare + d.memberShare - 100) < 0.001, { path: ['customerShare'], message: 'Customer, company and member shares must add up to 100%' });

export const expenses = z.object({
  repShare: z.coerce.number().min(0, 'Cannot be negative').max(100, 'At most 100'),
  serviceCharge: z.coerce.number().min(0, 'Cannot be negative').max(100, 'At most 100'),
  items: z.array(z.object({ nameNe: req('Nepali name', 80), nameEn: req('English name', 80), percent: z.coerce.number().min(0, 'Cannot be negative').max(100, 'At most 100'), rep: z.boolean().default(false), child: z.boolean().default(false), repOnAmount: z.boolean().default(false) })).min(1).max(30),
}).refine((d) => d.items.reduce((a, i) => a + (i.child ? 0 : i.percent), 0) <= 100.001, { path: ['items'], message: 'Expenses cannot add up to more than 100%' });

export const product = z.object({
  name: req('Product name', 120),
  category: z.enum(['grocery', 'vegetables', 'dairy', 'household', 'personal', 'other']),
  unit: z.enum(['kg', 'litre', 'packet', 'piece', 'dozen']),
  price: z.coerce.number().positive('Price must be more than 0').max(10_000_000),
  stock: z.coerce.number().int('Whole numbers only').min(0, 'Cannot be negative').max(1_000_000),
  description: str(500).optional().default(''),
});
export const order = z.object({ productId: objectId, quantity: z.coerce.number().int('Whole numbers only').min(1, 'At least 1').max(1_000_000), delivery: z.boolean().default(false) });
export const adminOrder = order.extend({ buyerId: objectId });
export const deliverySettings = z.object({ min: z.coerce.number().min(0, 'Cannot be negative').max(100_000), rate: z.coerce.number().min(0, 'Cannot be negative').max(100, 'At most 100') });
export const adminOrderUpdate = z.object({ deliveryCharge: z.number().min(0, 'Cannot be negative').max(1_000_000).optional(), quantity: z.coerce.number().int('Whole numbers only').min(1, 'At least 1').max(1_000_000), delivery: z.boolean(), status: z.enum(['pending', 'completed', 'rejected', 'cancelled']) });
export const orderStatus = z.object({ status: z.enum(['completed', 'rejected', 'cancelled']) });

export const memberRecord = z.object({
  kind: z.enum(['money', 'land', 'food', 'other']).default('money'), title: req('Title', 120),
  amount: z.coerce.number().min(0, 'Cannot be negative').max(100_000_000_000).optional().default(0),
  date: z.coerce.date().optional(), note: str(500).optional().default(''),
});
export const investorCreate = z.object({
  fullName: req('Full name', 100), phone: phone.or(z.literal('')).optional().default(''), email: email.or(z.literal('')).optional().default(''),
  address: str(250).optional().default(''), amount: z.coerce.number().min(0, 'Cannot be negative').max(100_000_000_000).optional().default(0),
  investedAt: z.coerce.date().optional(), note: str(500).optional().default(''),
  broughtBy: objectId.optional(), status: z.enum(['pending', 'active', 'closed']).optional(),
});
export const investorUpdate = investorCreate.partial();
export const investorPayout = z.object({ amount: z.coerce.number().min(0.01, 'Enter an amount').max(100_000_000_000), paidAt: z.coerce.date().optional(), note: str(300).optional().default('') });
