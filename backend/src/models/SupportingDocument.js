import mongoose from 'mongoose';

const supportingDocumentSchema = new mongoose.Schema(
  {
    owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    refType: {
      type: String,
      enum: ['passport', 'visa', 'insurance', 'vaccination', 'general'],
      default: 'general',
    },
    refId: { type: mongoose.Schema.Types.ObjectId, default: null },
    title: { type: String, required: true, trim: true, maxlength: 160 },
    originalFilename: { type: String, required: true, trim: true },
    mimeType: {
      type: String,
      required: true,
      enum: ['application/pdf', 'image/jpeg', 'image/jpg', 'image/png'],
    },
    sizeBytes: { type: Number, required: true, max: 2 * 1024 * 1024 },
    encryptedData: { type: Buffer, required: true, select: false },
    iv: { type: String, required: true, select: false },
    authTag: { type: String, required: true, select: false },
  },
  { timestamps: true }
);

supportingDocumentSchema.index({ owner: 1, refType: 1, refId: 1 });

export default mongoose.model('SupportingDocument', supportingDocumentSchema);
