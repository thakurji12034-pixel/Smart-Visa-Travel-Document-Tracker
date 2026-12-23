import mongoose from 'mongoose';

const passportSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    label: { type: String, trim: true, default: 'Primary Passport', maxlength: 120 },
    encryptedNumber: {
      cipherText: { type: String, required: true, select: false },
      iv: { type: String, required: true, select: false },
      authTag: { type: String, required: true, select: false },
    },
    maskedLast3: { type: String, required: true },
    issuingCountryCode: { type: String, required: true, uppercase: true, trim: true, default: 'IN' },
    issuingCountryName: { type: String, required: true, trim: true, default: 'India' },
    issueDate: { type: Date, required: true },
    expiryDate: { type: Date, required: true, index: true },
    blankPagesRemaining: { type: Number, min: 0, max: 100, default: 12 },
    isDemoSample: { type: Boolean, default: false },
    notes: { type: String, trim: true, default: '', maxlength: 500 },
  },
  { timestamps: true }
);

passportSchema.index({ user: 1, expiryDate: 1 });

export default mongoose.model('Passport', passportSchema);
