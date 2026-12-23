import { z } from 'zod';

export const registerSchema = z.object({
  name: z.string().trim().min(2).max(120),
  email: z.string().trim().email().max(160),
  password: z.string().min(6).max(100),
  role: z.enum(['traveller']).optional(),
  nationalityCode: z.string().trim().min(2).max(4).optional(),
  nationalityName: z.string().trim().min(2).max(80).optional(),
  phone: z.string().trim().max(30).optional(),
});

export const loginSchema = z.object({
  email: z.string().trim().email(),
  password: z.string().min(1),
});

export const passportSchema = z.object({
  label: z.string().trim().min(2).max(120).optional(),
  passportNumber: z.string().trim().min(3).max(40),
  issuingCountryCode: z.string().trim().min(2).max(4),
  issuingCountryName: z.string().trim().min(2).max(100),
  issueDate: z.string().min(8),
  expiryDate: z.string().min(8),
  blankPagesRemaining: z.coerce.number().int().min(0).max(100).optional(),
  notes: z.string().trim().max(500).optional(),
});

export const visaSchema = z.object({
  visaId: z.string().trim().min(3).max(60),
  destinationCode: z.string().trim().min(2).max(4),
  destinationName: z.string().trim().min(2).max(100),
  isSchengen: z.boolean().optional(),
  visaType: z.string().trim().min(2).max(80),
  entryType: z.enum(['single', 'multiple']),
  validFrom: z.string().min(8),
  validUntil: z.string().min(8),
  maxStayDays: z.coerce.number().int().min(1).max(3650).optional(),
  notes: z.string().trim().max(500).optional(),
});

export const insuranceSchema = z.object({
  provider: z.string().trim().min(2).max(140),
  policyNumber: z.string().trim().min(3).max(60),
  coverageRegion: z.string().trim().min(2).max(120),
  validFrom: z.string().min(8),
  validUntil: z.string().min(8),
  medicalCoverageUsd: z.coerce.number().min(0).optional(),
  notes: z.string().trim().max(500).optional(),
});

export const vaccinationSchema = z.object({
  vaccineType: z.string().trim().min(2).max(140),
  certificateCode: z.string().trim().max(80).optional(),
  administeredDate: z.string().min(8),
  validUntil: z.string().optional().nullable(),
  isLifelong: z.boolean().optional(),
  issuingCenter: z.string().trim().max(160).optional(),
  notes: z.string().trim().max(500).optional(),
});

export const tripSchema = z.object({
  countryCode: z.string().trim().min(2).max(4),
  countryName: z.string().trim().min(2).max(100),
  isSchengen: z.boolean().optional(),
  entryDate: z.string().min(8),
  exitDate: z.string().min(8),
  purpose: z.enum(['Tourism', 'Business', 'Study', 'Family Visit', 'Transit', 'Medical', 'Other']).optional(),
  visaUsedId: z.string().optional().nullable(),
  visaUsedLabel: z.string().trim().max(120).optional(),
  isPlanned: z.boolean().optional(),
  notes: z.string().trim().max(500).optional(),
});

export const reminderPrefSchema = z.object({
  thresholds: z.array(z.coerce.number().int().min(0).max(365)).min(1).max(10),
  emailEnabled: z.boolean(),
  inAppEnabled: z.boolean(),
  quietHoursEnabled: z.boolean().optional(),
  quietStartHour: z.coerce.number().int().min(0).max(23).optional(),
  quietEndHour: z.coerce.number().int().min(0).max(23).optional(),
});

export const ticketSchema = z.object({
  subject: z.string().trim().min(3).max(160),
  category: z.enum(['Reminder Issue', 'Destination Rule Question', 'Document Encryption', 'Account Access', 'Other']).optional(),
  message: z.string().trim().min(5).max(2000),
});
