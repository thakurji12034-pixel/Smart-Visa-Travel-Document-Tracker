import mongoose from 'mongoose';

const vaccinationSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    vaccineType: { type: String, required: true, trim: true, maxlength: 140 },
    certificateCode: { type: String, trim: true, default: '', maxlength: 80 },
    administeredDate: { type: Date, required: true },
    validUntil: { type: Date, default: null, index: true },
    isLifelong: { type: Boolean, default: false },
    issuingCenter: { type: String, trim: true, default: '', maxlength: 160 },
    isDemoSample: { type: Boolean, default: false },
    notes: { type: String, trim: true, default: '', maxlength: 500 },
  },
  { timestamps: true }
);

export default mongoose.model('Vaccination', vaccinationSchema);
