import mongoose from 'mongoose';

const destinationRuleSchema = new mongoose.Schema(
  {
    countryCode: { type: String, required: true, unique: true, uppercase: true, trim: true, index: true },
    countryName: { type: String, required: true, trim: true, index: true },
    region: { type: String, required: true, trim: true },
    isSchengen: { type: Boolean, default: false, index: true },
    minPassportValidityMonths: { type: Number, default: 6 },
    minPassportValidityDays: { type: Number, default: 180 },
    minPassportValidityRuleType: {
      type: String,
      enum: ['after_arrival', 'after_departure', 'duration_of_stay'],
      default: 'after_arrival',
    },
    maxPassportAgeYears: { type: Number, default: null },
    blankPagesRequired: { type: Number, default: 1 },
    visaRequirementSummary: { type: String, required: true },
    travelInsuranceRecommended: { type: Boolean, default: true },
    insuranceMinimumEur: { type: Number, default: 0 },
    yellowFeverRule: { type: String, default: 'No universal ICVP requirement noted on source advisory.' },
    maxStayDays: { type: Number, default: 90 },
    stayWindowDays: { type: Number, default: 180 },
    checklistItems: { type: [String], default: [] },
    sourceName: { type: String, required: true },
    sourceUrl: { type: String, required: true },
    lastVerifiedDate: { type: String, required: true },
  },
  { timestamps: true }
);

export default mongoose.model('DestinationRule', destinationRuleSchema);
