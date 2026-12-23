import mongoose from 'mongoose';

const renewalLogSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    documentType: { type: String, enum: ['passport', 'visa', 'insurance', 'vaccination'], required: true },
    documentId: { type: mongoose.Schema.Types.ObjectId, required: true },
    documentTitle: { type: String, required: true },
    previousExpiryDate: { type: Date, default: null },
    newExpiryDate: { type: Date, required: true },
    note: { type: String, trim: true, default: 'Renewed document record' },
  },
  { timestamps: true }
);

export default mongoose.model('RenewalLog', renewalLogSchema);
