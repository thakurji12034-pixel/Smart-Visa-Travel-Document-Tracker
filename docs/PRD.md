# Product Requirements Document (PRD) — Smart Visa & Travel Document Tracker

## 1. Problem Statement
International travellers, students, and business professionals frequently face unexpected border denials, missed flight boardings, and costly visa overstay penalties caused by overlooked passport validity rules (such as the Schengen 3-month post-departure and 10-year issue rules or the 6-month rule across Southeast Asia and the Middle East), expired travel insurance, unmonitored cumulative stays inside rolling Schengen 90/180-day windows, and lack of centralized country checklists. Meanwhile, storing raw passport numbers and document scans on unencrypted disks poses severe identity theft risks.

## 2. Objectives
1. Provide a unified MERN web application to track Passports, Visas, Travel Insurance policies, and Vaccination records (including WHO Yellow Fever ICVP lifelong validity).
2. Encrypt sensitive identifiers (`passportNumber`, `visaId`, `policyNumber`) and uploaded supporting files (`<= 2 MB` PDF/JPG/PNG) at rest using AES-256-GCM inside MongoDB, displaying masked last-3 identifiers (`••••000`) in UI views.
3. Implement an idempotent, testable, external-cron-compatible pre-expiry, expired, overstay, and destination-compliance reminder engine delivering SMTP email and in-app alerts accurately.
4. Compute Schengen 90/180 rolling-window days and cumulative per-country stay statistics deterministically.
5. Supply 35 verified official destination compliance rules (`GOV.UK`, `European Commission`, `India e-Visa`, `WHO`) with downloadable PDF checklists.

## 3. Scope
### In Scope
- 8 interconnected responsive pages: Auth (`/login`, `/register`, `/admin/login`), Dashboard (`/dashboard`), Documents (`/documents`), Document Add/Edit/Upload (`/documents/new`, `/documents/:type/:id/edit`), Reminder Settings (`/reminders`), Travel History & 90/180 Calculator (`/trips`), Destination Checklists with PDF Download (`/checklists`), Admin Governance & Analytics (`/admin`), plus Profile (`/profile`) and Privacy Notice (`/privacy`).
- Dual RBAC roles (`traveller`, `admin`), Zod validation, Helmet, CORS, rate limits, support tickets, audit logging.

### Out of Scope & Honest Limitations
- Direct online visa filing or payment, live immigration/government API querying, automated visa approvals, airline GDS/booking sync, native iOS/Android binaries, and SMS notifications (excluded honestly because SMS delivery requires a commercial carrier gateway; reminders are delivered via SMTP Email and In-App Notification Center).

## 4. Key Performance Indicators (Admin Analytics)
1. **Registered Users:** Active & total traveller accounts.
2. **Documents Tracked:** Combined Passports, Visas, Insurance policies, and Vaccination records.
3. **Reminder Delivery Success Rate:** `sent / (sent + failed) * 100` from SMTP `Reminder` delivery logs.
4. **Compliance Alert Accuracy:** Share of generated pre-expiry, expired, overstay, and Schengen 90/180 compliance alerts matching deterministic test expectations (`100%` validated in `backend/tests/api.test.js`).
5. **User Engagement Rate:** Percentage of registered travellers active within the past 30 days.
