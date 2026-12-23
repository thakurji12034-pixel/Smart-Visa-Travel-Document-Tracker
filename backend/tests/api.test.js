process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'smart-visa-test-jwt-secret-key-0123456789abcdef';
process.env.DATA_ENCRYPTION_KEY = '0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef';
process.env.CRON_SECRET = 'test-cron-secret-value';

import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import request from 'supertest';
import { MongoMemoryServer } from 'mongodb-memory-server';
import app from '../src/app.js';
import { seedDatabase } from '../src/seed/seedData.js';
import Passport from '../src/models/Passport.js';
import SupportingDocument from '../src/models/SupportingDocument.js';
import Reminder from '../src/models/Reminder.js';
import { runReminderJob } from '../src/utils/reminderEngine.js';
import { setMailHandlerForTests } from '../src/utils/mailer.js';
import { calculateSchengenStay } from '../src/utils/stayCalculator.js';
import { addUtcDays, toUtcMidnight } from '../src/utils/dateUtils.js';

let mongod;
let adminToken;
let travellerToken;
let otherUserToken;
let otherUserId;
let uploadedFileId;
let createdPassportId;

describe('Smart Visa & Travel Document Tracker — Backend API & Reminder Engine Suite', () => {
  before(async () => {
    mongod = await MongoMemoryServer.create();
    await mongoose.connect(mongod.getUri());
    await seedDatabase({ silent: true });
    setMailHandlerForTests(async ({ to, subject }) => ({ messageId: `mock-${Date.now()}`, to, subject }));
  });

  after(async () => {
    setMailHandlerForTests(null);
    await mongoose.disconnect();
    if (mongod) await mongod.stop();
  });

  it('API-01: GET /api/health and /api/destinations return 35 verified rules with https sources', async () => {
    const h = await request(app).get('/api/health');
    assert.equal(h.status, 200);
    assert.equal(h.body.status, 'healthy');

    const d = await request(app).get('/api/destinations');
    assert.equal(d.status, 200);
    assert.equal(d.body.destinations.length, 35);
    for (const dest of d.body.destinations) {
      assert.ok(dest.sourceUrl.startsWith('https://'), `Expected https sourceUrl on ${dest.countryCode}`);
    }
  });

  it('API-02: Auth demo logins work and public admin registration is rejected (400)', async () => {
    const badReg = await request(app).post('/api/auth/register').send({
      name: 'Attempt Admin',
      email: 'bad@example.com',
      password: 'Password123',
      role: 'admin',
    });
    assert.equal(badReg.status, 400);

    const tLogin = await request(app).post('/api/auth/login').send({
      email: 'traveller@visatracker.demo',
      password: 'VisaTrack@123',
    });
    assert.equal(tLogin.status, 200);
    travellerToken = tLogin.body.token;

    const aLogin = await request(app).post('/api/auth/admin/login').send({
      email: 'admin@visatracker.demo',
      password: 'Admin@Visa2026',
    });
    assert.equal(aLogin.status, 200);
    adminToken = aLogin.body.token;

    const reg = await request(app).post('/api/auth/register').send({
      name: 'Aarav Traveller',
      email: 'aarav.traveller@example.com',
      password: 'Password123',
      nationalityCode: 'IN',
      nationalityName: 'India',
    });
    assert.equal(reg.status, 201);
    otherUserToken = reg.body.token;
    otherUserId = reg.body.user._id;
  });

  it('API-03: Auth guard (401) and Admin RBAC (403) enforced strictly', async () => {
    const unauth = await request(app).get('/api/documents');
    assert.equal(unauth.status, 401);

    const wrongRole = await request(app)
      .get('/api/admin/analytics')
      .set('Authorization', `Bearer ${travellerToken}`);
    assert.equal(wrongRole.status, 403);
  });

  it('API-04: Passport creation encrypts sensitive number at rest (no plaintext in MongoDB) & masks UI last 3', async () => {
    const rawNo = 'Z99887766';
    const res = await request(app)
      .post('/api/documents/passports')
      .set('Authorization', `Bearer ${otherUserToken}`)
      .send({
        label: 'Personal Indian Passport',
        passportNumber: rawNo,
        issuingCountryCode: 'IN',
        issuingCountryName: 'India',
        issueDate: '2024-01-01',
        expiryDate: '2034-01-01',
        blankPagesRemaining: 20,
      });
    assert.equal(res.status, 201);
    assert.equal(res.body.item.maskedNumber, '••••766');
    createdPassportId = res.body.item._id;

    const rawDb = await Passport.findById(createdPassportId).select('+encryptedNumber.cipherText').lean();
    assert.ok(rawDb.encryptedNumber.cipherText);
    assert.notEqual(rawDb.encryptedNumber.cipherText, rawNo);
    assert.ok(!JSON.stringify(rawDb).includes(rawNo), 'Plaintext passport number must never appear in DB');
  });

  it('API-05: Supporting file encryption, owner/admin download (200), unauthorized user (403), >2MB limit (400)', async () => {
    const samplePdf = Buffer.from('%PDF-1.4\n1 0 obj\n<< /Type /Catalog >>\nendobj\ntrailer\n<<>>\n%%EOF\n');
    const up = await request(app)
      .post('/api/documents/files/upload')
      .set('Authorization', `Bearer ${otherUserToken}`)
      .field('title', 'Passport Bio Scan')
      .field('refType', 'passport')
      .attach('file', samplePdf, { filename: 'bio.pdf', contentType: 'application/pdf' });
    assert.equal(up.status, 201);
    uploadedFileId = up.body.file._id;

    const dbFile = await SupportingDocument.findById(uploadedFileId).select('+encryptedData').lean();
    assert.ok(!dbFile.encryptedData.toString('utf8').includes('%PDF-1.4'), 'File buffer must be AES-256-GCM encrypted');

    const dlOwner = await request(app)
      .get(`/api/documents/files/${uploadedFileId}/download`)
      .set('Authorization', `Bearer ${otherUserToken}`);
    assert.equal(dlOwner.status, 200);
    assert.ok(dlOwner.body.toString('utf8').includes('%PDF-1.4'));

    const dlAdmin = await request(app)
      .get(`/api/documents/files/${uploadedFileId}/download`)
      .set('Authorization', `Bearer ${adminToken}`);
    assert.equal(dlAdmin.status, 200);

    const dlOther = await request(app)
      .get(`/api/documents/files/${uploadedFileId}/download`)
      .set('Authorization', `Bearer ${travellerToken}`);
    assert.equal(dlOther.status, 403);

    const bigBuf = Buffer.alloc(2 * 1024 * 1024 + 50, 'A');
    const bigRes = await request(app)
      .post('/api/documents/files/upload')
      .set('Authorization', `Bearer ${otherUserToken}`)
      .field('title', 'Too Large')
      .attach('file', bigBuf, { filename: 'huge.pdf', contentType: 'application/pdf' });
    assert.equal(bigRes.status, 400);
  });

  it('API-06: Document renewal logging records previous and new expiry dates', async () => {
    const upd = await request(app)
      .put(`/api/documents/passports/${createdPassportId}`)
      .set('Authorization', `Bearer ${otherUserToken}`)
      .send({
        expiryDate: '2035-06-01',
        isRenewal: true,
        renewalNote: 'Renewed with 10-year extension',
      });
    assert.equal(upd.status, 200);

    const list = await request(app)
      .get('/api/documents')
      .set('Authorization', `Bearer ${otherUserToken}`);
    assert.ok(list.body.renewals.length >= 1);
    assert.equal(list.body.renewals[0].note, 'Renewed with 10-year extension');
  });

  it('API-07: POST /api/cron/run rejects missing or wrong secret (401) and accepts valid CRON_SECRET', async () => {
    const bad = await request(app).post('/api/cron/run').set('x-cron-secret', 'wrong');
    assert.equal(bad.status, 401);

    const ok = await request(app).post('/api/cron/run').set('x-cron-secret', process.env.CRON_SECRET);
    assert.equal(ok.status, 200);
    assert.equal(ok.body.success, true);
  });

  it('API-08 & API-09: Reminder engine time-travel hits 90/60/30/expired once each & stays idempotent on repeat run', async () => {
    const baseNow = toUtcMidnight('2027-01-01');
    const targetExpiry = addUtcDays(baseNow, 90); // 2027-04-01

    const vRes = await request(app)
      .post('/api/documents/visas')
      .set('Authorization', `Bearer ${otherUserToken}`)
      .send({
        visaId: 'VISA-JP-991',
        destinationCode: 'JP',
        destinationName: 'Japan',
        isSchengen: false,
        visaType: 'Business',
        entryType: 'single',
        validFrom: '2026-12-01',
        validUntil: targetExpiry.toISOString().slice(0, 10),
        maxStayDays: 30,
      });
    assert.equal(vRes.status, 201);
    const visaId = vRes.body.item._id;

    // Step 1: 90 days remaining
    await runReminderJob(baseNow, { targetUserId: otherUserId });
    const countAt90 = await Reminder.countDocuments({ user: otherUserId, documentId: visaId, thresholdDays: 90, channel: 'email' });
    assert.equal(countAt90, 1);

    // Repeat run at exact same timestamp -> idempotent (no duplicates!)
    await runReminderJob(baseNow, { targetUserId: otherUserId });
    const countAt90AfterRepeat = await Reminder.countDocuments({ user: otherUserId, documentId: visaId, thresholdDays: 90, channel: 'email' });
    assert.equal(countAt90AfterRepeat, 1);

    // Step 2: 60 days remaining (baseNow + 30 days)
    await runReminderJob(addUtcDays(baseNow, 30), { targetUserId: otherUserId });
    assert.equal(await Reminder.countDocuments({ user: otherUserId, documentId: visaId, thresholdDays: 60, channel: 'email' }), 1);

    // Step 3: 30 days remaining (baseNow + 60 days)
    await runReminderJob(addUtcDays(baseNow, 60), { targetUserId: otherUserId });
    assert.equal(await Reminder.countDocuments({ user: otherUserId, documentId: visaId, thresholdDays: 30, channel: 'email' }), 1);

    // Step 4: Expired + Overstay warning (baseNow + 91 days)
    await runReminderJob(addUtcDays(baseNow, 91), { targetUserId: otherUserId });
    assert.equal(await Reminder.countDocuments({ user: otherUserId, documentId: visaId, alertType: 'expired', channel: 'email' }), 1);
    assert.equal(await Reminder.countDocuments({ user: otherUserId, documentId: `${visaId}:overstay`, alertType: 'overstay', channel: 'email' }), 1);
  });

  it('API-10 & API-11: Custom thresholds & failed email retry turn failed into sent on retry', async () => {
    const prefUpd = await request(app)
      .put('/api/reminders/preferences')
      .set('Authorization', `Bearer ${otherUserToken}`)
      .send({ thresholds: [45, 10], emailEnabled: true, inAppEnabled: true });
    assert.equal(prefUpd.status, 200);

    const insNow = toUtcMidnight('2028-01-01');
    const insExpiry = addUtcDays(insNow, 45);
    const insRes = await request(app)
      .post('/api/documents/insurances')
      .set('Authorization', `Bearer ${otherUserToken}`)
      .send({
        provider: 'ICICI Travel Cover',
        policyNumber: 'POL-554433',
        coverageRegion: 'Worldwide',
        validFrom: '2027-12-01',
        validUntil: insExpiry.toISOString().slice(0, 10),
        medicalCoverageUsd: 100000,
      });
    assert.equal(insRes.status, 201);
    const insId = insRes.body.item._id;

    // Simulate SMTP failure on run 1
    setMailHandlerForTests(async () => {
      throw new Error('Simulated temporary SMTP timeout');
    });
    await runReminderJob(insNow, { targetUserId: otherUserId });
    const failedRec = await Reminder.findOne({ user: otherUserId, documentId: insId, thresholdDays: 45, channel: 'email' });
    assert.equal(failedRec.deliveryStatus, 'failed');
    assert.equal(failedRec.attempts, 1);

    // Restore SMTP and retry -> status flips to 'sent', attempts increments to 2
    setMailHandlerForTests(async () => ({ messageId: 'recovered-ok' }));
    await runReminderJob(insNow, { targetUserId: otherUserId, retryFailed: true });
    const retriedRec = await Reminder.findById(failedRec._id);
    assert.equal(retriedRec.deliveryStatus, 'sent');
    assert.equal(retriedRec.attempts, 2);
  });

  it('API-12: Schengen 90/180 rolling window calculator handles inclusive dates and merges overlaps accurately', () => {
    const ref = toUtcMidnight('2026-10-01');
    const trips = [
      // Trip 1: 10 days (Aug 01 to Aug 10)
      { isSchengen: true, entryDate: '2026-08-01', exitDate: '2026-08-10' },
      // Trip 2 overlapping 3 days + 5 new days (Aug 08 to Aug 15 -> merged Aug 01..15 = 15 days)
      { isSchengen: true, entryDate: '2026-08-08', exitDate: '2026-08-15' },
      // Non-Schengen trip ignored for Schengen count
      { isSchengen: false, entryDate: '2026-09-01', exitDate: '2026-09-10' },
    ];
    const calc = calculateSchengenStay(trips, ref);
    assert.equal(calc.usedDays, 15);
    assert.equal(calc.remainingDays, 75);
    assert.equal(calc.exceeded, false);

    // Exceeded case (> 90 days)
    const heavyTrips = [{ isSchengen: true, entryDate: '2026-06-01', exitDate: '2026-09-05' }];
    const overCalc = calculateSchengenStay(heavyTrips, ref);
    assert.equal(overCalc.usedDays, 97);
    assert.equal(overCalc.exceeded, true);
    assert.equal(overCalc.overstayDays, 7);
  });

  it('API-13: Destination checklist PDF endpoint generates valid PDF binary', async () => {
    const res = await request(app)
      .get('/api/destinations/FR/checklist.pdf')
      .buffer(true)
      .parse((r, cb) => {
        const chunks = [];
        r.on('data', (c) => chunks.push(c));
        r.on('end', () => cb(null, Buffer.concat(chunks)));
      });
    assert.equal(res.status, 200);
    assert.ok(res.headers['content-type'].includes('application/pdf'));
    assert.ok(res.body.toString('utf8', 0, 5) === '%PDF-');
  });

  it('API-14: Support tickets and Admin KPIs & user governance work cleanly', async () => {
    const tRes = await request(app)
      .post('/api/tickets')
      .set('Authorization', `Bearer ${otherUserToken}`)
      .send({
        subject: 'Question about 6-month Thailand rule',
        category: 'Destination Rule Question',
        message: 'Does Thailand enforce 6 months from arrival date?',
      });
    assert.equal(tRes.status, 201);

    const kpiRes = await request(app)
      .get('/api/admin/analytics')
      .set('Authorization', `Bearer ${adminToken}`);
    assert.equal(kpiRes.status, 200);
    assert.ok(kpiRes.body.kpis.registeredUsers >= 2);
    assert.ok(kpiRes.body.kpis.documentsTracked >= 5);
    assert.equal(kpiRes.body.kpis.complianceAlertAccuracy.valuePct, 100);

    const resolveRes = await request(app)
      .patch(`/api/admin/tickets/${tRes.body.ticket._id}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'resolved', adminReply: 'Yes, 6+ months from arrival per verified GOV.UK guidance.' });
    assert.equal(resolveRes.status, 200);
    assert.equal(resolveRes.body.ticket.status, 'resolved');
  });
});
