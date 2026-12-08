import { Router } from 'express';
import { validate } from '../middleware/validate.js';
import { protectAdmin, protectCustomer } from '../middleware/auth.js';
import { upload } from '../middleware/upload.js';
import { authLimiter, contactLimiter } from '../middleware/rateLimit.js';
import * as S from '../validators/schemas.js';
import * as auth from '../controllers/authController.js';
import * as member from '../controllers/memberController.js';
import * as customer from '../controllers/customerController.js';
import * as service from '../controllers/serviceController.js';
import * as content from '../controllers/contentController.js';
import * as contact from '../controllers/contactController.js';
import * as pub from '../controllers/publicController.js';

const r = Router();
const img = (field = 'photo') => upload.single(field);

// ---------- Public
r.get('/public/content', pub.content);
r.get('/public/services', pub.services);
r.get('/public/members', pub.members);
r.get('/public/member-options', pub.memberOptions);
r.post('/contact', contactLimiter, validate(S.contactMessage), contact.submit);

// ---------- Customer auth
r.post('/auth/customer/register', authLimiter, img(), validate(S.customerRegister), auth.registerCustomer);
r.post('/auth/customer/login', authLimiter, validate(S.login), auth.loginCustomer);
r.post('/auth/customer/forgot-password', authLimiter, validate(S.forgot), auth.forgotPassword);
r.post('/auth/customer/reset-password', authLimiter, validate(S.reset), auth.resetPassword);
r.get('/customer/me', protectCustomer, auth.meCustomer);
r.put('/customer/me', protectCustomer, img(), validate(S.customerProfile), auth.updateMeCustomer);
r.put('/customer/me/password', protectCustomer, validate(S.changePassword), auth.changeCustomerPassword);

// ---------- Admin auth
r.post('/auth/admin/login', authLimiter, validate(S.login), auth.loginAdmin);

// ---------- Admin (protected, admin role only)
const a = Router();
a.use(protectAdmin);
a.get('/me', auth.meAdmin);
a.put('/me', validate(S.adminProfile), auth.updateMeAdmin);
a.put('/me/password', validate(S.changePassword), auth.changeAdminPassword);
a.get('/stats', pub.dashboardStats);

a.get('/members', member.listMembers);
a.post('/members', img(), validate(S.member), member.createMember);
a.get('/members/:id', member.getMember);
a.put('/members/:id', img(), validate(S.memberUpdate), member.updateMember);
a.delete('/members/:id', member.deleteMember);

a.get('/customers', customer.listCustomers);
a.post('/customers', img(), validate(S.adminCustomerCreate), customer.createCustomer);
a.get('/customers/:id', customer.getCustomer);
a.put('/customers/:id', validate(S.adminCustomerUpdate), customer.updateCustomer);
a.delete('/customers/:id', customer.deleteCustomer);

a.get('/services', service.listServices);
a.post('/services', img('image'), validate(S.service), service.createService);
a.put('/services/:id', img('image'), validate(S.serviceUpdate), service.updateService);
a.patch('/services/:id/toggle', service.toggleService);
a.delete('/services/:id', service.deleteService);

a.get('/content', content.getAdminContent);
a.put('/content', validate(S.content), content.updateContent);
a.post('/content/image/:target', img('image'), content.uploadImage);

a.get('/messages', contact.list);
a.patch('/messages/:id', validate(S.messageStatus), contact.setStatus);
a.delete('/messages/:id', contact.remove);

r.use('/admin', a);
export default r;
