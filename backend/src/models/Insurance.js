import mongoose from 'mongoose';

const insuranceSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    provider: { type: String, required: true, trim: true, maxlength: 140 },
    encryptedPolicyNumber: {
      cipherText: { type: String, required: true, select: false },
      iv: { type: String, required: true, select: false },
      authTag: { type: String, required: true, select: false },
    },
    maskedLast3: { type: String, required: true },
    coverageRegion: { type: String, required: true, trim: true, default: 'Worldwide' },
    validFrom: { type: Date, required: true },
    validUntil: { type: Date, required: true, index: true },
    medicalCoverageUsd: { type: Number, min: 0, default: 50000 },
    isDemoSample: { type: Boolean, default: false },
    notes: { type: String, trim: true, default: '', maxlength: 500 },
  },
  { timestamps: true }
);

export default mongoose.model('Insurance', insuranceSchema);
