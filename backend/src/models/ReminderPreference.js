import mongoose from 'mongoose';

const reminderPreferenceSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true, index: true },
    thresholds: {
      type: [Number],
      default: [90, 60, 30, 7, 0],
    },
    emailEnabled: { type: Boolean, default: true },
    inAppEnabled: { type: Boolean, default: true },
    quietHoursEnabled: { type: Boolean, default: false },
    quietStartHour: { type: Number, min: 0, max: 23, default: 22 },
    quietEndHour: { type: Number, min: 0, max: 23, default: 7 },
  },
  { timestamps: true }
);

export default mongoose.model('ReminderPreference', reminderPreferenceSchema);
