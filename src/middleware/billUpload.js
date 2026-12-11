import multer from 'multer';
import path from 'path';
import fs from 'fs';
import crypto from 'crypto';
import { badRequest } from '../utils/ApiError.js';

// Bills are private financial documents: they live outside the public /uploads folder
// and are only served through authenticated routes.
export const BILL_DIR = path.resolve('private-uploads', 'bills');
fs.mkdirSync(BILL_DIR, { recursive: true });

const ALLOWED = { 'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp', 'application/pdf': '.pdf' };

export const billUpload = multer({
  storage: multer.diskStorage({
    destination: BILL_DIR,
    filename: (_req, file, cb) => cb(null, `${Date.now()}-${crypto.randomBytes(8).toString('hex')}${ALLOWED[file.mimetype]}`),
  }),
  limits: { fileSize: 5 * 1024 * 1024, files: 1 },
  fileFilter: (_req, file, cb) => (ALLOWED[file.mimetype] ? cb(null, true) : cb(badRequest('Bill must be a JPG, PNG, WEBP image or a PDF'))),
});

// The browser-reported type can be faked, so check the file's first bytes too.
export function looksLikeBill(file) {
  const fd = fs.openSync(file.path, 'r'); const b = Buffer.alloc(12); fs.readSync(fd, b, 0, 12, 0); fs.closeSync(fd);
  const isPdf = b.subarray(0, 4).toString('latin1') === '%PDF';
  const isJpg = b[0] === 0xff && b[1] === 0xd8;
  const isPng = b.subarray(1, 4).toString('latin1') === 'PNG';
  const isWebp = b.subarray(0, 4).toString('latin1') === 'RIFF' && b.subarray(8, 12).toString('latin1') === 'WEBP';
  return { 'application/pdf': isPdf, 'image/jpeg': isJpg, 'image/png': isPng, 'image/webp': isWebp }[file.mimetype] === true;
}
export const removeBill = (name) => { if (name) fs.promises.unlink(path.join(BILL_DIR, path.basename(name))).catch(() => {}); };
