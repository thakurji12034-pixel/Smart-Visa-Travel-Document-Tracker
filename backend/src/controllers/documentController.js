import Passport from '../models/Passport.js';
import Visa from '../models/Visa.js';
import Insurance from '../models/Insurance.js';
import Vaccination from '../models/Vaccination.js';
import SupportingDocument from '../models/SupportingDocument.js';
import RenewalLog from '../models/RenewalLog.js';
import Trip from '../models/Trip.js';
import DestinationRule from '../models/DestinationRule.js';
import Notification from '../models/Notification.js';
import Reminder from '../models/Reminder.js';
import ReminderPreference from '../models/ReminderPreference.js';
import { encryptBuffer, decryptBuffer, encryptText, getLast3, maskSecret } from '../utils/cryptoVault.js';
import { diffDaysUTC, getDocumentStatus, toUtcMidnight } from '../utils/dateUtils.js';
import {
  calculateCountryStayStats,
  calculateSchengenStay,
  evaluateTripPassportCompliance,
} from '../utils/stayCalculator.js';
import { runReminderJob } from '../utils/reminderEngine.js';
import { recordAudit } from '../utils/auditHelper.js';

function decorateItem(doc, type, refDate) {
  const expiryField =
    type === 'passport' ? 'expiryDate' : type === 'vaccination' ? 'validUntil' : 'validUntil';
  const expiryDate = doc[expiryField];
  const status = doc.isLifelong ? 'valid' : getDocumentStatus(expiryDate, refDate, 90);
  const daysRemaining = doc.isLifelong || !expiryDate ? null : diffDaysUTC(expiryDate, refDate);
  const maskedNumber = doc.maskedLast3 ? maskSecret(doc.maskedLast3) : doc.certificateCode || '';

  return {
    ...doc,
    encryptedNumber: undefined,
    encryptedVisaId: undefined,
    encryptedPolicyNumber: undefined,
    documentType: type,
    status,
    daysRemaining,
    maskedNumber,
  };
}

export async function getDashboardSummary(req, res, next) {
  try {
    // Lazy catch-up reminder evaluation when user opens Dashboard (non-blocking errors)
    try {
      await runReminderJob(new Date(), { targetUserId: req.user._id, retryFailed: false });
    } catch {
      // Do not fail dashboard load if SMTP isn't configured yet
    }

    const now = new Date();
    const [passports, visas, insurances, vaccinations, trips, rules, notifications, pref, reminders] =
      await Promise.all([
        Passport.find({ user: req.user._id }).sort({ expiryDate: 1 }).lean(),
        Visa.find({ user: req.user._id }).sort({ validUntil: 1 }).lean(),
        Insurance.find({ user: req.user._id }).sort({ validUntil: 1 }).lean(),
        Vaccination.find({ user: req.user._id }).sort({ administeredDate: -1 }).lean(),
        Trip.find({ user: req.user._id }).sort({ entryDate: -1 }).lean(),
        DestinationRule.find().lean(),
        Notification.find({ user: req.user._id }).sort({ createdAt: -1 }).limit(15).lean(),
        ReminderPreference.findOne({ user: req.user._id }).lean(),
        Reminder.find({ user: req.user._id }).sort({ createdAt: -1 }).limit(10).lean(),
      ]);

    const allDocs = [
      ...passports.map((p) => decorateItem(p, 'passport', now)),
      ...visas.map((v) => decorateItem(v, 'visa', now)),
      ...insurances.map((i) => decorateItem(i, 'insurance', now)),
      ...vaccinations.map((vac) => decorateItem(vac, 'vaccination', now)),
    ];

    const counts = {
      total: allDocs.length,
      valid: allDocs.filter((d) => d.status === 'valid').length,
      expiringSoon: allDocs.filter((d) => d.status === 'expiring_soon').length,
      expired: allDocs.filter((d) => d.status === 'expired').length,
    };

    const nearestExpiries = allDocs
      .filter((d) => d.daysRemaining !== null)
      .sort((a, b) => a.daysRemaining - b.daysRemaining)
      .slice(0, 6);

    const rulesByCode = Object.fromEntries(rules.map((r) => [r.countryCode.toUpperCase(), r]));
    const schengen = calculateSchengenStay(trips, now);
    const countryStays = calculateCountryStayStats(trips, rulesByCode, now);

    const overstayWarnings = [];
    for (const v of allDocs.filter((d) => d.documentType === 'visa')) {
      if (v.daysRemaining !== null && v.daysRemaining <= 7) {
        overstayWarnings.push({
          type: 'visa_expiry',
          severity: v.daysRemaining < 0 ? 'critical' : 'warning',
          message:
            v.daysRemaining < 0
              ? `${v.destinationName} ${v.visaType} Visa (${v.maskedNumber}) expired ${Math.abs(v.daysRemaining)} day(s) ago.`
              : `${v.destinationName} ${v.visaType} Visa (${v.maskedNumber}) expires in ${v.daysRemaining} day(s).`,
        });
      }
    }
    if (schengen.usedDays >= 72) {
      overstayWarnings.push({
        type: 'schengen_90_180',
        severity: schengen.exceeded ? 'critical' : 'warning',
        message: `Schengen 90/180 rolling stay at ${schengen.usedDays}/90 days (${schengen.remainingDays} days remaining).`,
      });
    }

    const latestPassport = [...passports].sort(
      (a, b) => new Date(b.expiryDate).getTime() - new Date(a.expiryDate).getTime()
    )[0];
    const destinationWarnings = [];
    if (latestPassport) {
      for (const trip of trips) {
        if (!trip.isPlanned || (diffDaysUTC(trip.entryDate, now) ?? -1) < 0) continue;
        const rule = rulesByCode[(trip.countryCode || '').toUpperCase()];
        const resEval = evaluateTripPassportCompliance({ trip, passport: latestPassport, rule });
        if (!resEval.compliant) {
          destinationWarnings.push({
            tripId: trip._id,
            countryName: trip.countryName,
            entryDate: trip.entryDate,
            reason: resEval.reason,
          });
        }
      }
    }

    return res.json({
      success: true,
      counts,
      nearestExpiries,
      overstayWarnings,
      destinationWarnings,
      schengen,
      countryStays: countryStays.slice(0, 6),
      notifications,
      reminders,
      preferences: pref,
    });
  } catch (err) {
    next(err);
  }
}

export async function listAllDocuments(req, res, next) {
  try {
    const now = new Date();
    const { type, status } = req.query;

    const [passports, visas, insurances, vaccinations, files, renewals] = await Promise.all([
      Passport.find({ user: req.user._id }).sort({ expiryDate: 1 }).lean(),
      Visa.find({ user: req.user._id }).sort({ validUntil: 1 }).lean(),
      Insurance.find({ user: req.user._id }).sort({ validUntil: 1 }).lean(),
      Vaccination.find({ user: req.user._id }).sort({ administeredDate: -1 }).lean(),
      SupportingDocument.find({ owner: req.user._id })
        .select('-encryptedData -iv -authTag')
        .sort({ createdAt: -1 })
        .lean(),
      RenewalLog.find({ user: req.user._id }).sort({ createdAt: -1 }).limit(30).lean(),
    ]);

    let items = [
      ...passports.map((p) => decorateItem(p, 'passport', now)),
      ...visas.map((v) => decorateItem(v, 'visa', now)),
      ...insurances.map((i) => decorateItem(i, 'insurance', now)),
      ...vaccinations.map((v) => decorateItem(v, 'vaccination', now)),
    ];

    if (type && type !== 'all') {
      items = items.filter((d) => d.documentType === type);
    }
    if (status && status !== 'all') {
      items = items.filter((d) => d.status === status);
    }

    return res.json({ success: true, items, files, renewals });
  } catch (err) {
    next(err);
  }
}

export async function createPassport(req, res, next) {
  try {
    const { label, passportNumber, issuingCountryCode, issuingCountryName, issueDate, expiryDate, blankPagesRemaining, notes } = req.body;
    const issue = toUtcMidnight(issueDate);
    const expiry = toUtcMidnight(expiryDate);
    if (!issue || !expiry || expiry <= issue) {
      return res.status(400).json({ success: false, message: 'Expiry date must be after issue date' });
    }

    const passport = await Passport.create({
      user: req.user._id,
      label: label || `${issuingCountryName} Passport`,
      encryptedNumber: encryptText(passportNumber),
      maskedLast3: getLast3(passportNumber),
      issuingCountryCode: issuingCountryCode.toUpperCase(),
      issuingCountryName,
      issueDate: issue,
      expiryDate: expiry,
      blankPagesRemaining: blankPagesRemaining ?? 12,
      notes: notes || '',
    });

    await recordAudit({ actor: req.user, action: 'PASSPORT_CREATED', targetType: 'Passport', targetId: passport._id });
    return res.status(201).json({ success: true, item: decorateItem(passport.toObject(), 'passport', new Date()) });
  } catch (err) {
    next(err);
  }
}

export async function updatePassport(req, res, next) {
  try {
    const existing = await Passport.findOne({ _id: req.params.id, user: req.user._id });
    if (!existing) return res.status(404).json({ success: false, message: 'Passport not found' });

    const prevExpiry = existing.expiryDate;
    const { label, passportNumber, issuingCountryCode, issuingCountryName, issueDate, expiryDate, blankPagesRemaining, notes, isRenewal, renewalNote } = req.body;
    if (label) existing.label = label;
    if (passportNumber && !passportNumber.startsWith('••••')) {
      existing.encryptedNumber = encryptText(passportNumber);
      existing.maskedLast3 = getLast3(passportNumber);
    }
    if (issuingCountryCode) existing.issuingCountryCode = issuingCountryCode.toUpperCase();
    if (issuingCountryName) existing.issuingCountryName = issuingCountryName;
    if (issueDate) existing.issueDate = toUtcMidnight(issueDate);
    if (expiryDate) existing.expiryDate = toUtcMidnight(expiryDate);
    if (blankPagesRemaining !== undefined) existing.blankPagesRemaining = Number(blankPagesRemaining);
    if (notes !== undefined) existing.notes = notes;
    await existing.save();

    if (isRenewal && existing.expiryDate.getTime() !== prevExpiry.getTime()) {
      await RenewalLog.create({
        user: req.user._id,
        documentType: 'passport',
        documentId: existing._id,
        documentTitle: `${existing.issuingCountryName} Passport (••••${existing.maskedLast3})`,
        previousExpiryDate: prevExpiry,
        newExpiryDate: existing.expiryDate,
        note: renewalNote || 'Passport renewed',
      });
    }

    return res.json({ success: true, item: decorateItem(existing.toObject(), 'passport', new Date()) });
  } catch (err) {
    next(err);
  }
}

export async function createVisa(req, res, next) {
  try {
    const { visaId, destinationCode, destinationName, isSchengen, visaType, entryType, validFrom, validUntil, maxStayDays, notes } = req.body;
    const fromDt = toUtcMidnight(validFrom);
    const untilDt = toUtcMidnight(validUntil);
    if (!fromDt || !untilDt || untilDt <= fromDt) {
      return res.status(400).json({ success: false, message: 'Valid-until date must be after valid-from date' });
    }

    const visa = await Visa.create({
      user: req.user._id,
      encryptedVisaId: encryptText(visaId),
      maskedLast3: getLast3(visaId),
      destinationCode: destinationCode.toUpperCase(),
      destinationName,
      isSchengen: Boolean(isSchengen),
      visaType,
      entryType,
      validFrom: fromDt,
      validUntil: untilDt,
      maxStayDays: maxStayDays ?? 90,
      notes: notes || '',
    });

    await recordAudit({ actor: req.user, action: 'VISA_CREATED', targetType: 'Visa', targetId: visa._id });
    return res.status(201).json({ success: true, item: decorateItem(visa.toObject(), 'visa', new Date()) });
  } catch (err) {
    next(err);
  }
}

export async function updateVisa(req, res, next) {
  try {
    const existing = await Visa.findOne({ _id: req.params.id, user: req.user._id });
    if (!existing) return res.status(404).json({ success: false, message: 'Visa record not found' });

    const prevExpiry = existing.validUntil;
    const { visaId, destinationCode, destinationName, isSchengen, visaType, entryType, validFrom, validUntil, maxStayDays, notes, isRenewal, renewalNote } = req.body;
    if (visaId && !visaId.startsWith('••••')) {
      existing.encryptedVisaId = encryptText(visaId);
      existing.maskedLast3 = getLast3(visaId);
    }
    if (destinationCode) existing.destinationCode = destinationCode.toUpperCase();
    if (destinationName) existing.destinationName = destinationName;
    if (isSchengen !== undefined) existing.isSchengen = Boolean(isSchengen);
    if (visaType) existing.visaType = visaType;
    if (entryType) existing.entryType = entryType;
    if (validFrom) existing.validFrom = toUtcMidnight(validFrom);
    if (validUntil) existing.validUntil = toUtcMidnight(validUntil);
    if (maxStayDays !== undefined) existing.maxStayDays = Number(maxStayDays);
    if (notes !== undefined) existing.notes = notes;
    await existing.save();

    if (isRenewal && existing.validUntil.getTime() !== prevExpiry.getTime()) {
      await RenewalLog.create({
        user: req.user._id,
        documentType: 'visa',
        documentId: existing._id,
        documentTitle: `${existing.destinationName} ${existing.visaType} Visa (••••${existing.maskedLast3})`,
        previousExpiryDate: prevExpiry,
        newExpiryDate: existing.validUntil,
        note: renewalNote || 'Visa renewed',
      });
    }

    return res.json({ success: true, item: decorateItem(existing.toObject(), 'visa', new Date()) });
  } catch (err) {
    next(err);
  }
}

export async function createInsurance(req, res, next) {
  try {
    const { provider, policyNumber, coverageRegion, validFrom, validUntil, medicalCoverageUsd, notes } = req.body;
    const fromDt = toUtcMidnight(validFrom);
    const untilDt = toUtcMidnight(validUntil);
    if (!fromDt || !untilDt || untilDt <= fromDt) {
      return res.status(400).json({ success: false, message: 'Policy end date must be after start date' });
    }

    const ins = await Insurance.create({
      user: req.user._id,
      provider,
      encryptedPolicyNumber: encryptText(policyNumber),
      maskedLast3: getLast3(policyNumber),
      coverageRegion,
      validFrom: fromDt,
      validUntil: untilDt,
      medicalCoverageUsd: medicalCoverageUsd ?? 50000,
      notes: notes || '',
    });

    return res.status(201).json({ success: true, item: decorateItem(ins.toObject(), 'insurance', new Date()) });
  } catch (err) {
    next(err);
  }
}

export async function updateInsurance(req, res, next) {
  try {
    const existing = await Insurance.findOne({ _id: req.params.id, user: req.user._id });
    if (!existing) return res.status(404).json({ success: false, message: 'Insurance record not found' });

    const prevExpiry = existing.validUntil;
    const { provider, policyNumber, coverageRegion, validFrom, validUntil, medicalCoverageUsd, notes, isRenewal, renewalNote } = req.body;
    if (provider) existing.provider = provider;
    if (policyNumber && !policyNumber.startsWith('••••')) {
      existing.encryptedPolicyNumber = encryptText(policyNumber);
      existing.maskedLast3 = getLast3(policyNumber);
    }
    if (coverageRegion) existing.coverageRegion = coverageRegion;
    if (validFrom) existing.validFrom = toUtcMidnight(validFrom);
    if (validUntil) existing.validUntil = toUtcMidnight(validUntil);
    if (medicalCoverageUsd !== undefined) existing.medicalCoverageUsd = Number(medicalCoverageUsd);
    if (notes !== undefined) existing.notes = notes;
    await existing.save();

    if (isRenewal && existing.validUntil.getTime() !== prevExpiry.getTime()) {
      await RenewalLog.create({
        user: req.user._id,
        documentType: 'insurance',
        documentId: existing._id,
        documentTitle: `${existing.provider} Policy (••••${existing.maskedLast3})`,
        previousExpiryDate: prevExpiry,
        newExpiryDate: existing.validUntil,
        note: renewalNote || 'Insurance renewed',
      });
    }

    return res.json({ success: true, item: decorateItem(existing.toObject(), 'insurance', new Date()) });
  } catch (err) {
    next(err);
  }
}

export async function createVaccination(req, res, next) {
  try {
    const { vaccineType, certificateCode, administeredDate, validUntil, isLifelong, issuingCenter, notes } = req.body;
    const adminDt = toUtcMidnight(administeredDate);
    if (!adminDt) {
      return res.status(400).json({ success: false, message: 'Invalid administered date' });
    }
    const vac = await Vaccination.create({
      user: req.user._id,
      vaccineType,
      certificateCode: certificateCode || '',
      administeredDate: adminDt,
      validUntil: isLifelong || !validUntil ? null : toUtcMidnight(validUntil),
      isLifelong: Boolean(isLifelong),
      issuingCenter: issuingCenter || '',
      notes: notes || '',
    });
    return res.status(201).json({ success: true, item: decorateItem(vac.toObject(), 'vaccination', new Date()) });
  } catch (err) {
    next(err);
  }
}

export async function updateVaccination(req, res, next) {
  try {
    const existing = await Vaccination.findOne({ _id: req.params.id, user: req.user._id });
    if (!existing) return res.status(404).json({ success: false, message: 'Vaccination record not found' });

    const { vaccineType, certificateCode, administeredDate, validUntil, isLifelong, issuingCenter, notes } = req.body;
    if (vaccineType) existing.vaccineType = vaccineType;
    if (certificateCode !== undefined) existing.certificateCode = certificateCode;
    if (administeredDate) existing.administeredDate = toUtcMidnight(administeredDate);
    if (isLifelong !== undefined) existing.isLifelong = Boolean(isLifelong);
    existing.validUntil = existing.isLifelong || !validUntil ? null : toUtcMidnight(validUntil);
    if (issuingCenter !== undefined) existing.issuingCenter = issuingCenter;
    if (notes !== undefined) existing.notes = notes;
    await existing.save();

    return res.json({ success: true, item: decorateItem(existing.toObject(), 'vaccination', new Date()) });
  } catch (err) {
    next(err);
  }
}

export async function deleteTypedDocument(req, res, next) {
  try {
    const { type, id } = req.params;
    const modelMap = {
      passport: Passport,
      visa: Visa,
      insurance: Insurance,
      vaccination: Vaccination,
    };
    const Model = modelMap[type];
    if (!Model) return res.status(400).json({ success: false, message: 'Invalid document type' });

    const deleted = await Model.findOneAndDelete({ _id: id, user: req.user._id });
    if (!deleted) return res.status(404).json({ success: false, message: 'Record not found' });

    return res.json({ success: true, message: 'Record deleted' });
  } catch (err) {
    next(err);
  }
}

export async function uploadSupportingFile(req, res, next) {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, message: 'PDF, JPG, or PNG supporting file is required' });
    }
    const { title, refType, refId } = req.body;
    if (!title || title.trim().length < 2) {
      return res.status(400).json({ success: false, message: 'Document title is required' });
    }
    const enc = encryptBuffer(req.file.buffer);
    const doc = await SupportingDocument.create({
      owner: req.user._id,
      refType: refType || 'general',
      refId: refId || null,
      title: title.trim(),
      originalFilename: req.file.originalname,
      mimeType: req.file.mimetype,
      sizeBytes: req.file.size,
      encryptedData: enc.encryptedData,
      iv: enc.iv,
      authTag: enc.authTag,
    });

    await recordAudit({
      actor: req.user,
      action: 'SUPPORTING_FILE_UPLOADED',
      targetType: 'SupportingDocument',
      targetId: doc._id,
      details: `${doc.title} (${doc.sizeBytes} bytes, AES-256-GCM encrypted)`,
    });

    return res.status(201).json({
      success: true,
      file: {
        _id: doc._id,
        title: doc.title,
        refType: doc.refType,
        originalFilename: doc.originalFilename,
        mimeType: doc.mimeType,
        sizeBytes: doc.sizeBytes,
        createdAt: doc.createdAt,
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function downloadSupportingFile(req, res, next) {
  try {
    const doc = await SupportingDocument.findById(req.params.id).select('+encryptedData +iv +authTag');
    if (!doc) return res.status(404).json({ success: false, message: 'File not found' });

    const isOwner = String(doc.owner) === String(req.user._id);
    const isAdmin = req.user.role === 'admin';
    if (!isOwner && !isAdmin) {
      return res.status(403).json({ success: false, message: 'Forbidden: authorized owner or admin required' });
    }

    const plainBuf = decryptBuffer({
      encryptedData: doc.encryptedData,
      iv: doc.iv,
      authTag: doc.authTag,
    });

    res.setHeader('Content-Type', doc.mimeType);
    res.setHeader('Content-Disposition', `attachment; filename="${doc.originalFilename.replace(/"/g, '')}"`);
    return res.send(plainBuf);
  } catch (err) {
    next(err);
  }
}

export async function deleteSupportingFile(req, res, next) {
  try {
    const doc = await SupportingDocument.findById(req.params.id);
    if (!doc) return res.status(404).json({ success: false, message: 'File not found' });
    if (String(doc.owner) !== String(req.user._id) && req.user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Forbidden' });
    }
    await doc.deleteOne();
    return res.json({ success: true, message: 'Supporting file deleted' });
  } catch (err) {
    next(err);
  }
}
