import { z } from 'zod';

const str = (max = 200) => z.string().trim().max(max);
const req = (label, max = 200) => z.string({ required_error: `${label} is required` }).trim().min(1, `${label} is required`).max(max);
const email = z.string().trim().toLowerCase().email('Enter a valid email address').max(150);
const phone = z.string().trim().regex(/^\+?[0-9\s\-]{7,15}$/, 'Enter a valid phone number');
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
}).refine((d) => d.password === d.confirmPassword, { path: ['confirmPassword'], message: 'Passwords do not match' });

export const login = z.object({ identifier: req('Email or phone', 150), password: z.string().min(1, 'Password is required'), remember: bool.optional().default(false) });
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
  removePhoto: z.string().optional(), isPublic: bool.optional().default(true), showContact: bool.optional().default(false), order: z.coerce.number().int().optional().default(0),
});
export const memberUpdate = member.partial();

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
