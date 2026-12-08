import Admin from '../models/Admin.js';
import Customer from '../models/Customer.js';
import { verifyToken } from '../utils/token.js';
import { unauthorized, forbidden } from '../utils/ApiError.js';

const extract = (req) => {
  const h = req.headers.authorization || '';
  return h.startsWith('Bearer ') ? h.slice(7) : null;
};

// Role-based authentication. Admin tokens can never access customer routes and vice-versa.
export const protect = (role) => async (req, _res, next) => {
  const token = extract(req);
  if (!token) throw unauthorized('Authentication required');
  let payload;
  try { payload = verifyToken(token); } catch { throw unauthorized('Invalid or expired token'); }
  if (payload.role !== role) throw forbidden('You do not have access to this resource');
  const Model = role === 'admin' ? Admin : Customer;
  const user = await Model.findById(payload.sub);
  if (!user) throw unauthorized('Account not found');
  if (user.status !== 'active') throw forbidden('Account is deactivated');
  req.user = user;
  req.role = role;
  next();
};
export const protectAdmin = protect('admin');
export const protectCustomer = protect('customer');
