import mongoose from 'mongoose';

// Atomic sequence counters used for customer numbers and member codes.
const Counter = mongoose.model('Counter', new mongoose.Schema({ _id: String, seq: { type: Number, default: 0 } }, { versionKey: false }));

export const FIRST_NUMBER = 100;

// Returns 100, 101, 102 ... for each key; safe when several requests arrive at once.
export async function nextNumber(key) {
  for (let attempt = 0; ; attempt++) {
    try {
      const c = await Counter.findOneAndUpdate({ _id: key }, { $inc: { seq: 1 } }, { upsert: true, new: true });
      return FIRST_NUMBER - 1 + c.seq;
    } catch (e) {
      if (e.code === 11000 && attempt < 3) continue; // two first-time requests raced to create the counter
      throw e;
    }
  }
}
