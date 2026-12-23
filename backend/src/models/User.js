import mongoose from 'mongoose';

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 120 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
    passwordHash: { type: String, required: true, select: false },
    role: { type: String, enum: ['traveller', 'admin'], default: 'traveller', index: true },
    status: { type: String, enum: ['active', 'blocked'], default: 'active', index: true },
    nationalityCode: { type: String, trim: true, uppercase: true, default: 'IN' },
    nationalityName: { type: String, trim: true, default: 'India' },
    phone: { type: String, trim: true, default: '' },
    isDemoAccount: { type: Boolean, default: false },
    lastActiveAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

export default mongoose.model('User', userSchema);
