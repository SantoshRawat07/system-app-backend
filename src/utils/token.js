import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';

export const signToken = (user, role, remember = false) =>
  jwt.sign({ sub: String(user._id), role }, env.jwtSecret, { expiresIn: remember ? env.jwtRememberExpires : env.jwtExpires });
export const verifyToken = (t) => jwt.verify(t, env.jwtSecret);
