# Smart Visa & Travel Document Tracker

A production-ready full-stack MERN compliance & travel reminder platform helping travellers track passports, visas, travel insurance, and vaccinations, prevent visa overstays via deterministic Schengen 90/180 rolling-window calculations, receive automated SMTP email & in-app expiry alerts, and download destination document checklists.

---

## Core Features
1. **Encrypted Travel Document Vault:** Tracks Passports, Visas (Single/Multiple entry), Travel Insurance policies, and Vaccination records (including WHO Yellow Fever lifelong ICVP). Sensitive numbers (`passportNumber`, `visaId`, `policyNumber`) and uploaded scans (`<= 2 MB` PDF/JPG/PNG) are encrypted at rest with **AES-256-GCM** in MongoDB and masked (`••••000`) in UI views.
2. **Idempotent UTC Reminder Engine & External Cron:** Generates alerts at custom pre-expiry thresholds (`90/60/30/7/0` days), expired notices, visa/trip overstay warnings, and planned-trip passport validity conflicts. Prevents duplicate sends via deterministic unique keys and logs every SMTP attempt (`pending`/`sent`/`failed`) for Admin telemetry.
3. **Schengen 90/180 Rolling Window & Stay Calculator:** Merges overlapping Schengen trips across 180-day rolling windows (counting entry & exit days inclusively) and warns on country stay limits.
4. **35 Verified Destination Checklists + PDF Export:** Official entry, passport validity, blank-page, and Yellow Fever requirements cited from GOV.UK, European Commission, India e-Visa, and WHO portals with interactive checklists and downloadable PDFs.
5. **Admin Governance & Analytics:** Manages user access, resolves support tickets, audits security logs, and tracks 5 compliance KPIs via Recharts.

*(Note: SMS notifications are out of scope because carrier SMS gateways require paid external credentials; reminders use Nodemailer SMTP email and the In-App Notification Center.)*

---

## Demo Accounts (Clearly Labeled Sample Entries)
- **Demo Traveller (`/login`):** `traveller@visatracker.demo` / `VisaTrack@123` *(contains sample entries prefixed `DEMO-0000`)*
- **Demo Admin (`/admin/login`):** `admin@visatracker.demo` / `Admin@Visa2026`

---

## Tech Stack
- **Frontend:** React 18 (Vite 6), Tailwind CSS v4, React Router v6, Axios, Recharts, Lucide Icons
- **Backend:** Node.js, Express (MVC), Mongoose, Zod, `bcryptjs`, JWT, Node `crypto` AES-256-GCM, Multer (`<= 2 MB`), Nodemailer, `node-cron`, PDFKit, Helmet, CORS, Rate Limiting
- **Database & Hosting:** MongoDB Atlas (`/visatracker`), Render (Backend), Vercel (Frontend)

---

## Environment Variable Names Only
### Backend (`backend/.env`)
`NODE_ENV`, `PORT`, `MONGODB_URI`, `JWT_SECRET`, `DATA_ENCRYPTION_KEY`, `CRON_SECRET`, `JWT_EXPIRES_IN`, `CLIENT_URL`, `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `MAIL_FROM`

### Frontend (`frontend/.env`)
`VITE_API_URL`

---

## How Automated Reminders & External Cron Work
Because Render free web services sleep after inactivity, the reminder engine uses a multi-trigger design:
- Runs once at server startup + hourly via in-process `node-cron`
- Runs lazily per traveller on Dashboard load
- Exposed at `POST <RENDER_URL>/api/cron/run` with header `x-cron-secret: <CRON_SECRET>` for an external scheduler such as `cron-job.org` (every hour).

---

## Local Setup & Testing
```bash
cd backend && npm install
npm test
```
```bash
cd frontend && npm install
npm run build
```

## Documentation
- [Product Requirements Document (PRD)](./docs/PRD.md)
- [System Architecture & DB Schema](./docs/ARCHITECTURE.md)
- [Verified Official Data Sources](./docs/DATA_SOURCES.md)
