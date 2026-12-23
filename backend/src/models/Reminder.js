import mongoose from 'mongoose';

const reminderSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    documentType: {
      type: String,
      enum: ['passport', 'visa', 'insurance', 'vaccination', 'trip', 'test'],
      required: true,
    },
    documentId: { type: String, required: true },
    documentLabel: { type: String, required: true },
    thresholdDays: { type: Number, required: true },
    alertType: {
      type: String,
      enum: ['pre_expiry', 'expired', 'overstay', 'destination_compliance', 'test_email'],
      required: true,
    },
    channel: { type: String, enum: ['email', 'in_app'], required: true },
    deliveryStatus: {
      type: String,
      enum: ['pending', 'sent', 'failed'],
      default: 'pending',
      index: true,
    },
    attempts: { type: Number, default: 0 },
    error: { type: String, default: '' },
    sentAt: { type: Date, default: null },
    recipientEmail: { type: String, default: '' },
    uniqueKey: { type: String, required: true, unique: true, index: true },
  },
  { timestamps: true }
);

export default mongoose.model('Reminder', reminderSchema);
