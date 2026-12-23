# System Architecture & Database Design — Smart Visa & Travel Document Tracker

## 1. Three-Tier Architecture
- **Presentation Tier (Vercel SPA):** React 18, Vite 6, Tailwind CSS v4, React Router v6, Axios, Recharts. Routes configured with `vercel.json` fallback to `index.html`.
- **Application Tier (Render Web Service):** Node.js & Express MVC REST API enforcing Helmet, strict `CLIENT_URL` CORS, rate limits, Zod schema validation, JWT (`traveller` / `admin`) RBAC, Node `crypto` AES-256-GCM encryption, PDFKit checklist generation, and Nodemailer SMTP transport.
- **Data Tier (MongoDB Atlas `/visatracker`):** Fourteen normalized Mongoose collections including AES-256-GCM encrypted fields (`encryptedNumber`, `encryptedVisaId`, `encryptedPolicyNumber`) and encrypted BSON file buffers (`SupportingDocument`).

## 2. Database Schema Summary (14 Collections)
- `User`, `Passport`, `Visa`, `Insurance`, `Vaccination`, `SupportingDocument`
- `ReminderPreference`, `Reminder` (unique index on `uniqueKey`), `Notification`
- `Trip`, `RenewalLog`, `DestinationRule` (35 verified ISO 3166 rules), `SupportTicket`, `AuditLog`

## 3. Idempotent Reminder Scheduler Design
- **Function:** `runReminderJob(now = new Date(), { targetUserId, retryFailed })`
- **Unique Key:** `${user._id}:${documentType}:${documentId}:${alertType}:${thresholdDays}:${channel}`
- **Triggers:** Server boot, hourly `node-cron`, lazy per-user Dashboard catch-up, and `POST /api/cron/run` (authenticated via header `x-cron-secret: <CRON_SECRET>` for `cron-job.org` hourly triggers alongside Render sleep keep-alive).

## 4. Core REST API Endpoints
- `GET /api/health`
- `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/admin/login`, `GET /api/auth/me`, `PUT /api/auth/profile`
- `GET /api/documents/dashboard`, `GET /api/documents`, `POST/PUT /api/documents/(passports|visas|insurances|vaccinations)`, `DELETE /api/documents/:type/:id`
- `POST /api/documents/files/upload`, `GET /api/documents/files/:id/download`, `DELETE /api/documents/files/:id`
- `GET / POST / DELETE /api/trips`
- `GET /api/reminders`, `PUT /api/reminders/preferences`, `POST /api/reminders/test-email`, `GET /api/reminders/notifications`, `PATCH /api/reminders/notifications/read`
- `POST /api/cron/run` (`x-cron-secret`)
- `GET /api/destinations`, `GET /api/destinations/:code`, `GET /api/destinations/:code/checklist.pdf`
- `POST /api/tickets`, `GET /api/tickets/mine`
- `GET / PATCH /api/admin/*` (`analytics`, `users`, `tickets`, `logs`)
