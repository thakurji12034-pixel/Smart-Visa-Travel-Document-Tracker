import { ShieldCheck, Lock } from 'lucide-react';

export default function PrivacyPage() {
  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-10 w-full space-y-6">
      <div className="bg-white p-7 rounded-3xl border border-slate-200 shadow-sm space-y-4">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-teal-50 text-teal-800 text-xs font-bold border border-teal-200">
          <Lock className="w-3.5 h-3.5" /> Privacy &amp; Data Protection Notice
        </div>
        <h1 className="text-2xl font-extrabold text-slate-900">How SmartVisa Protects Your Travel Data</h1>
        <ul className="space-y-2.5 text-sm text-slate-700 list-disc pl-5 leading-relaxed">
          <li><strong>Encryption at Rest:</strong> Passport numbers, visa IDs, and insurance policy numbers are encrypted with AES-256-GCM before storage, displaying only the last 3 characters (<code>••••000</code>) in the interface.</li>
          <li><strong>Encrypted File Storage:</strong> Uploaded PDF/JPG/PNG supporting scans (up to 2 MB) are encrypted inside MongoDB and served strictly to the authenticated document owner or system administrator.</li>
          <li><strong>Minimal Data Entry:</strong> Travellers are encouraged to enter only the identifiers and expiry dates necessary for reminder tracking.</li>
          <li><strong>Notification Channels:</strong> Automated reminders operate via in-app notifications and configured SMTP email delivery (SMS gateways require a paid third-party provider and are excluded).</li>
          <li><strong>Verified Official References:</strong> Destination entry rules cite GOV.UK Foreign Travel Advice, European Commission Schengen Short-Stay regulations, India e-Visa portals, and WHO guidelines with clickable source URLs.</li>
        </ul>
      </div>
    </div>
  );
}
