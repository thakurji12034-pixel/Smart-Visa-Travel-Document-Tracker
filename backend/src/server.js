import 'dotenv/config';
import mongoose from 'mongoose';
import cron from 'node-cron';
import app from './app.js';
import { runReminderJob } from './utils/reminderEngine.js';

const PORT = Number(process.env.PORT || 5000);
const MONGO_URI = process.env.MONGODB_URI;

if (!MONGO_URI) {
  console.error('MONGODB_URI is required');
  process.exit(1);
}

mongoose
  .connect(MONGO_URI)
  .then(async () => {
    console.log('Connected to MongoDB');
    // Run idempotent reminder check once at boot (non-blocking)
    runReminderJob(new Date())
      .then((res) => console.log('Startup reminder check:', { sent: res.sent, failed: res.failed, skipped: res.skipped }))
      .catch((e) => console.warn('Startup reminder check skipped/failed:', e.message));

    // In-process hourly check as supplemental trigger (Render free tier relies on POST /api/cron/run)
    cron.schedule('0 * * * *', () => {
      runReminderJob(new Date()).catch(() => {});
    });

    app.listen(PORT, () => {
      console.log(`Smart Visa Tracker API listening on port ${PORT}`);
    });
  })
  .catch((err) => {
    console.error('MongoDB connection error:', err.message);
    process.exit(1);
  });
