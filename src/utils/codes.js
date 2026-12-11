import { nextNumber } from '../models/Counter.js';

export const COMPANY_CODE = 'ABRP';
export const CUSTOMER_NO_RE = new RegExp(`^${COMPANY_CODE}-C-[0-9]{3,}$`);
export const MEMBER_CODE_RE = new RegExp(`^${COMPANY_CODE}-M-[A-Z][0-9]{3,}$`);

// ABRP-C-100, ABRP-C-101 ... for customers ("C" = customer).
export const newCustomerNo = async () => `${COMPANY_CODE}-C-${await nextNumber('customer')}`;

// ABRP-M-H100 ... first letter of the member's name, then a number that starts at 100 for each letter.
export const memberLetter = (name) => (String(name || '').match(/[A-Za-z]/)?.[0] || 'M').toUpperCase();
export const newMemberCode = async (name) => {
  const letter = memberLetter(name);
  return `${COMPANY_CODE}-M-${letter}${await nextNumber(`member:${letter}`)}`;
};
