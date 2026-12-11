import { Router } from 'express';
import { validate } from '../middleware/validate.js';
import { protectAdmin, protectCustomer, protectMember, protectStaff } from '../middleware/auth.js';
import { billUpload } from '../middleware/billUpload.js';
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
import * as staff from '../controllers/staffController.js';
import * as purchase from '../controllers/purchaseController.js';
import * as bonus from '../controllers/bonusController.js';
import * as memberSelf from '../controllers/memberSelfController.js';
import * as investor from '../controllers/investorController.js';
import * as expense from '../controllers/expenseController.js';
import * as market from '../controllers/marketController.js';

const r = Router();
const img = (field = 'photo') => upload.single(field);

// ---------- Public
r.get('/public/content', pub.content);
r.get('/public/services', pub.services);
r.get('/public/members', pub.members);
r.get('/public/products', market.listProducts);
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
r.get('/customer/referrals', protectCustomer, auth.myReferrals);
r.get('/customer/bonus', protectCustomer, bonus.myBonus);
r.get('/customer/purchases', protectCustomer, purchase.myPurchases);
r.get('/customer/purchases/:id/bill', protectCustomer, purchase.getBill);
r.get('/customer/withdrawals', protectCustomer, bonus.myWithdrawals);
r.post('/customer/withdrawals', protectCustomer, bonus.requestWithdrawal);
r.get('/customer/products', protectCustomer, market.myProducts);
r.post('/customer/products', protectCustomer, validate(S.product), market.createProduct);
r.put('/customer/products/:id', protectCustomer, validate(S.product), market.updateProduct);
r.delete('/customer/products/:id', protectCustomer, market.removeProduct);
r.get('/customer/orders', protectCustomer, market.myOrders);
r.post('/customer/orders', protectCustomer, validate(S.order), market.placeOrder);
r.patch('/customer/orders/:id', protectCustomer, validate(S.orderStatus), market.setOrderStatus);

// ---------- Staff (login is separate; staff accounts are created by the admin)
r.post('/auth/staff/login', authLimiter, validate(S.login), auth.loginStaff);
const st = Router();
st.use(protectStaff);
st.get('/me', staff.meStaff);
st.put('/me/password', validate(S.changePassword), staff.changeStaffPassword);
st.get('/customers', staff.searchCustomers);
st.get('/customers/:id/purchases', purchase.customerPurchasesForStaff);
st.get('/purchases', purchase.listPurchases);
st.post('/purchases', billUpload.single('bill'), validate(S.purchase), purchase.createPurchase);
st.get('/purchases/:id/bill', purchase.getBill);
r.use('/staff', st);

// ---------- Member (shareholders log in to see their shares and the customers they brought)
r.post('/auth/member/login', authLimiter, validate(S.login), auth.loginMember);
const mb = Router();
mb.use(protectMember);
mb.get('/me', memberSelf.me);
mb.put('/me/password', validate(S.changePassword), memberSelf.changePassword);
mb.get('/customers', memberSelf.myCustomers);
mb.post('/customers', validate(S.memberAddCustomer), memberSelf.addCustomer);
mb.get('/team', memberSelf.team);
mb.get('/records', memberSelf.listRecords);
mb.post('/records', validate(S.memberRecord), memberSelf.createRecord);
mb.put('/records/:id', validate(S.memberRecord), memberSelf.updateRecord);
mb.delete('/records/:id', memberSelf.deleteRecord);
mb.get('/investors', investor.myInvestors);
mb.post('/investors', validate(S.investorCreate), investor.addMyInvestor);
r.use('/member', mb);

// ---------- Admin auth
r.post('/auth/admin/login', authLimiter, validate(S.login), auth.loginAdmin);

// ---------- Admin (protected, admin role only)
const a = Router();
a.use(protectAdmin);
a.get('/me', auth.meAdmin);
a.put('/me', validate(S.adminProfile), auth.updateMeAdmin);
a.put('/me/password', validate(S.changePassword), auth.changeAdminPassword);
a.get('/stats', pub.dashboardStats);

a.get('/shareholding', member.getShareholding);
a.put('/shareholding', validate(S.shareholdingUpdate), member.updateShareholding);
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

a.get('/staff', staff.listStaff);
a.post('/staff', validate(S.staffCreate), staff.createStaff);
a.put('/staff/:id', validate(S.staffUpdate), staff.updateStaff);
a.delete('/staff/:id', staff.deleteStaff);

a.get('/purchases', purchase.listPurchases);
a.post('/purchases', billUpload.single('bill'), validate(S.purchase), purchase.createPurchase);
a.post('/purchases/:id/void', validate(S.voidPurchase), purchase.voidPurchase);
a.get('/purchases/:id/bill', purchase.getBill);
a.get('/customers/:id/bonus', bonus.customerBonusForAdmin);
a.get('/withdrawals', bonus.listWithdrawals);
a.patch('/withdrawals/:id', validate(S.withdrawalProcess), bonus.processWithdrawal);
a.get('/investors', investor.listInvestors);
a.post('/investors', validate(S.investorCreate), investor.createInvestor);
a.put('/investors/:id', validate(S.investorUpdate), investor.updateInvestor);
a.delete('/investors/:id', investor.deleteInvestor);
a.get('/investors/:id/payouts', investor.listPayouts);
a.post('/investors/:id/payouts', validate(S.investorPayout), investor.addPayout);
a.get('/profit-distribution', bonus.profitDistribution);
a.get('/expenses', expense.getExpenses);
a.get('/products', market.myProducts);
a.post('/products', validate(S.product), market.createProduct);
a.put('/products/:id', validate(S.product), market.updateProduct);
a.delete('/products/:id', market.removeProduct);
a.get('/delivery', market.getDelivery);
a.put('/delivery', validate(S.deliverySettings), market.updateDelivery);
a.get('/orders', market.allOrders);
a.post('/orders', validate(S.adminOrder), market.adminCreateOrder);
a.put('/orders/:id', validate(S.adminOrderUpdate), market.adminUpdateOrder);
a.delete('/orders/:id', market.adminDeleteOrder);
a.put('/expenses', validate(S.expenses), expense.updateExpenses);
a.get('/member-savings', bonus.memberSavings);
a.get('/member-savings/:id', bonus.memberSavingsOf);
a.get('/bonus/stats', bonus.bonusStats);
a.get('/bonus/by-customer', bonus.bonusByCustomer);
a.get('/bonus/settings', bonus.getSettings);
a.put('/bonus/settings', validate(S.bonusSettings), bonus.updateSettings);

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
