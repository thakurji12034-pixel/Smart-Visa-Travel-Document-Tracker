import User from '../models/User.js';
import Passport from '../models/Passport.js';
import Visa from '../models/Visa.js';
import Insurance from '../models/Insurance.js';
import Vaccination from '../models/Vaccination.js';
import Trip from '../models/Trip.js';
import DestinationRule from '../models/DestinationRule.js';
import ReminderPreference from '../models/ReminderPreference.js';
import Reminder from '../models/Reminder.js';
import Notification from '../models/Notification.js';
import { diffDaysUTC, toUtcMidnight } from './dateUtils.js';
import {
  calculateCountryStayStats,
  calculateSchengenStay,
  evaluateTripPassportCompliance,
} from './stayCalculator.js';
import { sendEmail } from './mailer.js';

function isWithinQuietHours(pref, nowDate) {
  if (!pref?.quietHoursEnabled) return false;
  const h = nowDate.getUTCHours();
  const s = Number(pref.quietStartHour ?? 22);
  const e = Number(pref.quietEndHour ?? 7);
  if (s === e) return false;
  if (s < e) return h >= s && h < e;
  return h >= s || h < e;
}

async function dispatchSingleAlert({
  user,
  pref,
  documentType,
  documentId,
  documentLabel,
  thresholdDays,
  alertType,
  title,
  message,
  severity,
  link,
  nowDate,
  retryFailed,
  summary,
}) {
  const clientBase = (process.env.CLIENT_URL || 'http://localhost:5173').replace(/\/$/, '');
  const channels = [];
  if (pref.inAppEnabled !== false) channels.push('in_app');
  if (pref.emailEnabled !== false) {
    // Only defer non-urgent alerts (>7d) during configured quiet hours
    if (!(isWithinQuietHours(pref, nowDate) && thresholdDays > 7 && alertType === 'pre_expiry')) {
      channels.push('email');
    }
  }

  for (const channel of channels) {
    const uniqueKey = `${user._id}:${documentType}:${documentId}:${alertType}:${thresholdDays}:${channel}`;
    let rec = await Reminder.findOne({ uniqueKey });

    if (rec && rec.deliveryStatus === 'sent') {
      summary.skipped += 1;
      continue;
    }
    if (rec && rec.deliveryStatus === 'failed' && (!retryFailed || rec.attempts >= 5)) {
      summary.skipped += 1;
      continue;
    }

    if (!rec) {
      rec = new Reminder({
        user: user._id,
        documentType,
        documentId: String(documentId),
        documentLabel,
        thresholdDays,
        alertType,
        channel,
        deliveryStatus: 'pending',
        attempts: 0,
        recipientEmail: user.email,
        uniqueKey,
      });
    }

    rec.attempts += 1;
    try {
      if (channel === 'in_app') {
        await Notification.create({
          user: user._id,
          title,
          message,
          severity,
          link,
        });
      } else {
        const html = `
          <div style="font-family:Segoe UI,Arial,sans-serif;max-width:600px;margin:0 auto;border:1px solid #cbd5e1;border-radius:12px;overflow:hidden;">
            <div style="background:#0f172a;color:#fff;padding:18px 24px;">
              <h2 style="margin:0;font-size:18px;color:#2dd4bf;">Smart Visa & Travel Document Tracker</h2>
            </div>
            <div style="padding:22px 24px;color:#1e293b;">
              <p style="margin:0 0 10px;">Hello ${user.name},</p>
              <h3 style="margin:0 0 8px;color:#0f172a;">${title}</h3>
              <p style="margin:0 0 16px;line-height:1.55;">${message}</p>
              <a href="${clientBase}${link}" style="display:inline-block;padding:10px 18px;background:#0d9488;color:#ffffff;text-decoration:none;border-radius:8px;font-weight:700;">
                Review in Smart Visa Tracker
              </a>
            </div>
            <div style="background:#f8fafc;padding:12px 24px;font-size:12px;color:#64748b;">
              Automated compliance alert (${alertType.replace('_', ' ')}). Reference timestamp: ${nowDate.toISOString().slice(0, 10)} UTC.
            </div>
          </div>`;
        await sendEmail({
          to: user.email,
          subject: `[Smart Visa Alert] ${title}`,
          text: `${title}\n\n${message}\n\nManage at: ${clientBase}${link}`,
          html,
        });
      }

      rec.deliveryStatus = 'sent';
      rec.error = '';
      rec.sentAt = nowDate;
      await rec.save();
      summary.sent += 1;
      summary.details.push({ uniqueKey, status: 'sent', channel, alertType, thresholdDays });
    } catch (err) {
      rec.deliveryStatus = 'failed';
      rec.error = err.message || 'Delivery failed';
      await rec.save();
      summary.failed += 1;
      summary.details.push({ uniqueKey, status: 'failed', channel, error: rec.error });
    }
  }
}

export async function runReminderJob(nowInput = new Date(), { targetUserId = null, retryFailed = true } = {}) {
  const nowDate = new Date(nowInput);
  const summary = {
    executedAt: nowDate.toISOString(),
    sent: 0,
    failed: 0,
    skipped: 0,
    details: [],
  };

  const userFilter = { role: 'traveller', status: 'active' };
  if (targetUserId) userFilter._id = targetUserId;

  const [users, allRules] = await Promise.all([
    User.find(userFilter).lean(),
    DestinationRule.find().lean(),
  ]);

  const rulesByCode = Object.fromEntries(allRules.map((r) => [r.countryCode.toUpperCase(), r]));

  for (const user of users) {
    const [prefDoc, passports, visas, insurances, vaccinations, trips] = await Promise.all([
      ReminderPreference.findOne({ user: user._id }).lean(),
      Passport.find({ user: user._id }).lean(),
      Visa.find({ user: user._id }).lean(),
      Insurance.find({ user: user._id }).lean(),
      Vaccination.find({ user: user._id }).lean(),
      Trip.find({ user: user._id }).lean(),
    ]);

    const pref = prefDoc || {
      thresholds: [90, 60, 30, 7, 0],
      emailEnabled: true,
      inAppEnabled: true,
      quietHoursEnabled: false,
    };

    const sortedThresholds = [...(pref.thresholds || [90, 60, 30, 7, 0])]
      .map(Number)
      .filter((n) => Number.isFinite(n) && n >= 0)
      .sort((a, b) => a - b);

    const evaluateExpiry = async (doc, documentType, expiryField, label, link = '/documents') => {
      const exp = doc[expiryField];
      if (!exp) return;
      const daysLeft = diffDaysUTC(exp, nowDate);
      if (daysLeft === null) return;

      if (daysLeft < 0) {
        await dispatchSingleAlert({
          user,
          pref,
          documentType,
          documentId: doc._id,
          documentLabel: label,
          thresholdDays: -1,
          alertType: 'expired',
          title: `Expired: ${label}`,
          message: `${label} expired ${Math.abs(daysLeft)} day(s) ago (on ${toUtcMidnight(exp).toISOString().slice(0, 10)}). Renew immediately before international travel.`,
          severity: 'critical',
          link,
          nowDate,
          retryFailed,
          summary,
        });
        return;
      }

      const matchedThreshold = sortedThresholds.find((th) => daysLeft <= th);
      if (matchedThreshold !== undefined) {
        await dispatchSingleAlert({
          user,
          pref,
          documentType,
          documentId: doc._id,
          documentLabel: label,
          thresholdDays: matchedThreshold,
          alertType: 'pre_expiry',
          title:
            daysLeft === 0
              ? `Expires Today: ${label}`
              : `Expiring in ${daysLeft} day(s): ${label}`,
          message:
            daysLeft === 0
              ? `${label} expires today (${toUtcMidnight(exp).toISOString().slice(0, 10)}).`
              : `${label} expires on ${toUtcMidnight(exp).toISOString().slice(0, 10)} (${daysLeft} day(s) remaining, ${matchedThreshold}-day window).`,
          severity: daysLeft <= 7 ? 'critical' : daysLeft <= 30 ? 'warning' : 'info',
          link,
          nowDate,
          retryFailed,
          summary,
        });
      }
    };

    for (const p of passports) {
      await evaluateExpiry(
        p,
        'passport',
        'expiryDate',
        `Passport (${p.issuingCountryCode} ••••${p.maskedLast3})`
      );
    }

    for (const v of visas) {
      const vLabel = `${v.destinationName} ${v.visaType} Visa (••••${v.maskedLast3})`;
      await evaluateExpiry(v, 'visa', 'validUntil', vLabel);

      const vDays = diffDaysUTC(v.validUntil, nowDate);
      if (vDays !== null && vDays <= 7) {
        await dispatchSingleAlert({
          user,
          pref,
          documentType: 'visa',
          documentId: `${v._id}:overstay`,
          documentLabel: vLabel,
          thresholdDays: vDays < 0 ? -1 : 7,
          alertType: 'overstay',
          title: `Overstay Warning: ${vLabel}`,
          message:
            vDays < 0
              ? `${vLabel} is past its permitted exit date (${toUtcMidnight(v.validUntil).toISOString().slice(0, 10)}). Remaining in the country risks visa overstay penalties.`
              : `${vLabel} expires in ${vDays} day(s). Ensure departure before ${toUtcMidnight(v.validUntil).toISOString().slice(0, 10)} to avoid overstay.`,
          severity: 'critical',
          link: '/trips',
          nowDate,
          retryFailed,
          summary,
        });
      }
    }

    for (const ins of insurances) {
      await evaluateExpiry(
        ins,
        'insurance',
        'validUntil',
        `Travel Insurance (${ins.provider} ••••${ins.maskedLast3})`
      );
    }

    for (const vac of vaccinations) {
      if (!vac.isLifelong && vac.validUntil) {
        await evaluateExpiry(
          vac,
          'vaccination',
          'validUntil',
          `Vaccination (${vac.vaccineType})`
        );
      }
    }

    // Schengen 90/180 and country stay-limit overstay checks
    const schengen = calculateSchengenStay(trips, nowDate);
    if (schengen.usedDays >= 72) {
      await dispatchSingleAlert({
        user,
        pref,
        documentType: 'trip',
        documentId: `schengen:${schengen.exceeded ? 'over' : 'warn'}`,
        documentLabel: 'Schengen 90/180 Stay Window',
        thresholdDays: schengen.exceeded ? -1 : 18,
        alertType: 'overstay',
        title: schengen.exceeded
          ? `Schengen 90/180 Limit Exceeded (${schengen.usedDays}/90 days)`
          : `Approaching Schengen 90/180 Limit (${schengen.usedDays}/90 days)`,
        message: `You have accumulated ${schengen.usedDays} days inside the Schengen Area during the rolling 180-day window (${schengen.windowStart} to ${schengen.windowEnd}). Remaining permitted days: ${schengen.remainingDays}.`,
        severity: 'critical',
        link: '/trips',
        nowDate,
        retryFailed,
        summary,
      });
    }

    const countryStats = calculateCountryStayStats(trips, rulesByCode, nowDate);
    for (const st of countryStats) {
      if (!st.isSchengen && (st.approachingLimit || st.exceeded)) {
        await dispatchSingleAlert({
          user,
          pref,
          documentType: 'trip',
          documentId: `stay:${st.countryCode}:${st.exceeded ? 'over' : 'warn'}`,
          documentLabel: `${st.countryName} Stay Limit`,
          thresholdDays: st.exceeded ? -1 : 10,
          alertType: 'overstay',
          title: st.exceeded
            ? `Stay Limit Exceeded in ${st.countryName}`
            : `Approaching Stay Limit in ${st.countryName}`,
          message: `Recorded ${st.recentWindowDays} of ${st.maxStayDays} permitted days in ${st.countryName} (${st.utilizationPct}% used). Verify extension or departure schedule.`,
          severity: st.exceeded ? 'critical' : 'warning',
          link: '/trips',
          nowDate,
          retryFailed,
          summary,
        });
      }
    }

    // Destination compliance check for planned upcoming trips against latest passport
    const latestPassport = [...passports].sort(
      (a, b) => new Date(b.expiryDate).getTime() - new Date(a.expiryDate).getTime()
    )[0];
    if (latestPassport) {
      for (const trip of trips) {
        if (!trip.isPlanned) continue;
        const daysToTrip = diffDaysUTC(trip.entryDate, nowDate);
        if (daysToTrip === null || daysToTrip < 0) continue;
        const rule = rulesByCode[(trip.countryCode || '').toUpperCase()];
        const evalRes = evaluateTripPassportCompliance({ trip, passport: latestPassport, rule });
        if (!evalRes.compliant) {
          await dispatchSingleAlert({
            user,
            pref,
            documentType: 'trip',
            documentId: trip._id,
            documentLabel: `Planned Trip: ${trip.countryName}`,
            thresholdDays: 0,
            alertType: 'destination_compliance',
            title: `Destination Compliance Warning: ${trip.countryName}`,
            message: evalRes.reason,
            severity: 'critical',
            link: '/checklists',
            nowDate,
            retryFailed,
            summary,
          });
        }
      }
    }
  }

  return summary;
}
