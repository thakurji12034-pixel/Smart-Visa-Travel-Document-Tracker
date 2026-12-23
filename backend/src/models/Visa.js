import mongoose from 'mongoose';

const visaSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    encryptedVisaId: {
      cipherText: { type: String, required: true, select: false },
      iv: { type: String, required: true, select: false },
      authTag: { type: String, required: true, select: false },
    },
    maskedLast3: { type: String, required: true },
    destinationCode: { type: String, required: true, uppercase: true, trim: true, index: true },
    destinationName: { type: String, required: true, trim: true },
    isSchengen: { type: Boolean, default: false },
    visaType: { type: String, required: true, trim: true, default: 'Tourist' },
    entryType: { type: String, enum: ['single', 'multiple'], default: 'multiple' },
    validFrom: { type: Date, required: true },
    validUntil: { type: Date, required: true, index: true },
    maxStayDays: { type: Number, min: 1, max: 3650, default: 90 },
    isDemoSample: { type: Boolean, default: false },
    notes: { type: String, trim: true, default: '', maxlength: 500 },
  },
  { timestamps: true }
);

visaSchema.index({ user: 1, validUntil: 1 });

export default mongoose.model('Visa', visaSchema);
