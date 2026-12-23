import mongoose from 'mongoose';

const tripSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    countryCode: { type: String, required: true, uppercase: true, trim: true },
    countryName: { type: String, required: true, trim: true },
    isSchengen: { type: Boolean, default: false, index: true },
    entryDate: { type: Date, required: true, index: true },
    exitDate: { type: Date, required: true },
    purpose: {
      type: String,
      enum: ['Tourism', 'Business', 'Study', 'Family Visit', 'Transit', 'Medical', 'Other'],
      default: 'Tourism',
    },
    visaUsedId: { type: mongoose.Schema.Types.ObjectId, ref: 'Visa', default: null },
    visaUsedLabel: { type: String, trim: true, default: '' },
    isPlanned: { type: Boolean, default: false },
    isDemoSample: { type: Boolean, default: false },
    notes: { type: String, trim: true, default: '', maxlength: 500 },
  },
  { timestamps: true }
);

export default mongoose.model('Trip', tripSchema);
