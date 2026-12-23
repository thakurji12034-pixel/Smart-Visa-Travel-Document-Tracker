import ReminderPreference from '../models/ReminderPreference.js';
import Reminder from '../models/Reminder.js';
import Notification from '../models/Notification.js';
import { sendEmail } from '../utils/mailer.js';
import { runReminderJob } from '../utils/reminderEngine.js';

export async function getReminderSettings(req, res, next) {
  try {
    let pref = await ReminderPreference.findOne({ user: req.user._id }).lean();
    if (!pref) {
      pref = (await ReminderPreference.create({ user: req.user._id })).toObject();
    }
    const history = await Reminder.find({ user: req.user._id }).sort({ createdAt: -1 }).limit(50).lean();
    return res.json({ success: true, preferences: pref, history });
  } catch (err) {
    next(err);
  }
}

export async function updateReminderSettings(req, res, next) {
  try {
    const uniqueThresholds = [...new Set(req.body.thresholds.map(Number))].sort((a, b) => b - a);
    const pref = await ReminderPreference.findOneAndUpdate(
      { user: req.user._id },
      {
        $set: {
          thresholds: uniqueThresholds,
          emailEnabled: Boolean(req.body.emailEnabled),
          inAppEnabled: Boolean(req.body.inAppEnabled),
          quietHoursEnabled: Boolean(req.body.quietHoursEnabled),
          quietStartHour: req.body.quietStartHour ?? 22,
          quietEndHour: req.body.quietEndHour ?? 7,
        },
      },
      { new: true, upsert: true }
    );
    return res.json({ success: true, preferences: pref });
  } catch (err) {
    next(err);
  }
}

export async function sendTestReminderEmail(req, res, next) {
  try {
    const targetEmail = (req.body?.email || req.user.email || '').trim();
    if (!targetEmail || !targetEmail.includes('@')) {
      return res.status(400).json({ success: false, message: 'Valid target email is required' });
    }
    const uniqueKey = `${req.user._id}:test:${Date.now()}:email`;
    const rec = await Reminder.create({
      user: req.user._id,
      documentType: 'test',
      documentId: 'manual-test',
      documentLabel: 'SMTP Test Alert',
      thresholdDays: 0,
      alertType: 'test_email',
      channel: 'email',
      deliveryStatus: 'pending',
      attempts: 1,
      recipientEmail: targetEmail,
      uniqueKey,
    });

    try {
      await sendEmail({
        to: targetEmail,
        subject: '[Smart Visa Tracker] Test Reminder Delivery Verified',
        text: `Hello ${req.user.name}, your SMTP reminder configuration is working properly.`,
        html: `<div style="font-family:Segoe UI,Arial,sans-serif;max-width:560px;padding:20px;border:1px solid #cbd5e1;border-radius:10px;">
          <h2 style="color:#0f172a;margin-top:0;">Smart Visa &amp; Travel Document Tracker</h2>
          <p>Hello <strong>${req.user.name}</strong>,</p>
          <p>This test email confirms your SMTP alert pipeline is live and ready to deliver passport, visa, insurance, and vaccination expiry notifications.</p>
        </div>`,
      });
      rec.deliveryStatus = 'sent';
      rec.sentAt = new Date();
      await rec.save();
      return res.json({ success: true, message: `Test email sent to ${targetEmail}`, record: rec });
    } catch (err) {
      rec.deliveryStatus = 'failed';
      rec.error = err.message || 'SMTP failure';
      await rec.save();
      return res.status(502).json({ success: false, message: rec.error, record: rec });
    }
  } catch (err) {
    next(err);
  }
}

export async function getNotifications(req, res, next) {
  try {
    const notifications = await Notification.find({ user: req.user._id }).sort({ createdAt: -1 }).limit(30).lean();
    return res.json({ success: true, notifications });
  } catch (err) {
    next(err);
  }
}

export async function markNotificationsRead(req, res, next) {
  try {
    await Notification.updateMany({ user: req.user._id, isRead: false }, { $set: { isRead: true } });
    return res.json({ success: true });
  } catch (err) {
    next(err);
  }
}

export async function triggerCronReminders(req, res, next) {
  try {
    const providedSecret = req.headers['x-cron-secret'] || '';
    const expectedSecret = process.env.CRON_SECRET || '';
    if (!expectedSecret || providedSecret !== expectedSecret) {
      return res.status(401).json({ success: false, message: 'Unauthorized: invalid CRON secret' });
    }
    const nowParam = req.body?.now ? new Date(req.body.now) : new Date();
    const result = await runReminderJob(nowParam);
    return res.json({ success: true, summary: result });
  } catch (err) {
    next(err);
  }
}
