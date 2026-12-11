import mongoose from 'mongoose';

// Private company figures (not part of the public website content).
export const DEFAULT_TOTAL_SHARES = 50000;
export const BONUS_DEFAULTS = { bonusRate: 2, customerShare: 70, companyShare: 19, memberShare: 11, withdrawalMonths: 3, repRate: 1, memberBonusRate: 0, memberOwnShare: 70, profitShareholderPart: 50, savingsInterestRate: 1.5, savingsMemberShare: 70, investorOwnShare: 70, investorBridgeShare: 11 };
// Company expense heads as % of product sales; the admin can edit them.
export const DEFAULT_EXPENSES = [
  { nameNe: 'ढुवानी', nameEn: 'Transport', percent: 2 },
  { nameNe: 'घर भाडा', nameEn: 'House rent', percent: 2 },
  { nameNe: 'कर्मचारी', nameEn: 'Staff', percent: 2 },
  { nameNe: 'लगानी', nameEn: 'Investment', percent: 2, rep: true },
  { nameNe: 'लगानी बोनस', nameEn: 'Investment bonus', percent: 1.5, child: true, rep: true },
  { nameNe: 'कम्पनी बचत', nameEn: 'Company saving', percent: 0.5, child: true, rep: false },
  { nameNe: 'ब्यवस्थापन', nameEn: 'Management', percent: 2, rep: true },
  { nameNe: 'भैपरी आउने', nameEn: 'Contingency', percent: 2, rep: true },
  { nameNe: 'सदस्य हितकोस', nameEn: 'Member welfare fund', percent: 3 },
  { nameNe: 'सदस्य बोनस', nameEn: 'Member bonus', percent: 2, child: true, rep: true, repOnAmount: true },
  { nameNe: 'व्यापार प्रतिनिधि बोनस', nameEn: 'Bepar Pratinidhi bonus', percent: 1, child: true, rep: true, repOnAmount: true },
];
export default mongoose.model('CompanySettings', new mongoose.Schema(
  {
    key: { type: String, default: 'main', unique: true },
    totalShares: { type: Number, default: DEFAULT_TOTAL_SHARES, min: 1 },
    // Purchase bonus: % of each purchase credited to the customer, and how a withdrawal is split.
    bonusRate: { type: Number, default: BONUS_DEFAULTS.bonusRate, min: 0, max: 100 },
    customerShare: { type: Number, default: BONUS_DEFAULTS.customerShare, min: 0, max: 100 },
    companyShare: { type: Number, default: BONUS_DEFAULTS.companyShare, min: 0, max: 100 },
    memberShare: { type: Number, default: BONUS_DEFAULTS.memberShare, min: 0, max: 100 },
    // Bajar Pratinidhi (market representative) commission: % of each purchase paid directly to the member whose customer bought.
    // Member bonus: % of each purchase paid directly to the member whose customer bought (together with repRate it is one member amount).
    memberBonusRate: { type: Number, default: BONUS_DEFAULTS.memberBonusRate, min: 0, max: 100 },
    // Of everything a member earns, this % is theirs; the rest goes to the company.
    memberOwnShare: { type: Number, default: BONUS_DEFAULTS.memberOwnShare, min: 0, max: 100 },
    // Investor profit: the member who brought the investor gets investorOwnShare %; the member's bridge (if any) gets investorBridgeShare % out of the company's part.
    investorOwnShare: { type: Number, default: BONUS_DEFAULTS.investorOwnShare, min: 0, max: 100 },
    investorBridgeShare: { type: Number, default: BONUS_DEFAULTS.investorBridgeShare, min: 0, max: 100 },
    // Company profit is split in two: this % goes to shareholders by share %, the rest to members by what they earned.
    profitShareholderPart: { type: Number, default: BONUS_DEFAULTS.profitShareholderPart, min: 0, max: 100 },
    // Interest worked out on a member's money savings: savingsInterestRate %, of which the member gets savingsMemberShare % and the company the rest.
    savingsInterestRate: { type: Number, default: BONUS_DEFAULTS.savingsInterestRate, min: 0, max: 100 },
    savingsMemberShare: { type: Number, default: BONUS_DEFAULTS.savingsMemberShare, min: 0, max: 100 },
    repRate: { type: Number, default: BONUS_DEFAULTS.repRate, min: 0, max: 100 },
    withdrawalMonths: { type: Number, default: BONUS_DEFAULTS.withdrawalMonths, min: 1, max: 24 },
    // Home delivery: deliveryRate % of the products' total, never less than deliveryMin.
    deliveryMin: { type: Number, default: 50, min: 0 },
    deliveryRate: { type: Number, default: 2, min: 0, max: 100 },
    // Company service charge: this % is taken off every expense head.
    expenseServiceCharge: { type: Number, default: 19, min: 0, max: 100 },
    // Bepar Pratinidhi (trade representative): this % of the after-charge amount, on heads marked rep.
    expenseRepShare: { type: Number, default: 11, min: 0, max: 100 },
    expenses: { type: [{ _id: false, nameNe: String, nameEn: String, percent: { type: Number, min: 0, max: 100 }, rep: Boolean, child: Boolean, repOnAmount: Boolean }], default: () => DEFAULT_EXPENSES },
  },
  { timestamps: true }
));
