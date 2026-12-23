import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Plus,
  Bell,
  Plane,
  ShieldAlert,
  CalendarClock,
} from 'lucide-react';
import { docApi } from '../api/endpoints.js';
import { useAuth } from '../context/AuthContext.jsx';
import { LoadingSkeleton, ErrorAlert, StatusBadge, EmptyState } from '../components/StateViews.jsx';

export default function DashboardPage() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await docApi.dashboard();
      setData(res);
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to load dashboard');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  if (loading) return <LoadingSkeleton rows={4} />;

  const counts = data?.counts || { total: 0, valid: 0, expiringSoon: 0, expired: 0 };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 w-full space-y-6">
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-slate-950 via-blue-950 to-teal-900 text-white rounded-3xl p-6 sm:p-7 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-md">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl sm:text-3xl font-extrabold">Compliance Dashboard</h1>
            {user?.isDemoAccount && (
              <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-teal-500/20 text-teal-200 border border-teal-400/40">
                Sample entries (Demo account)
              </span>
            )}
          </div>
          <p className="text-xs sm:text-sm text-slate-300 mt-1">
            Monitor passports, visas, travel insurance, vaccinations, overstay risk &amp; destination readiness.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            to="/documents/new"
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 font-bold text-sm"
          >
            <Plus className="w-4 h-4" /> Quick Add Document
          </Link>
          <Link
            to="/checklists"
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white font-semibold text-sm border border-white/20"
          >
            Destination Checklist
          </Link>
        </div>
      </div>

      <ErrorAlert message={error} onRetry={load} />

      {/* Status Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
          <p className="text-xs font-semibold text-slate-500">Tracked Documents</p>
          <p className="text-3xl font-extrabold text-slate-900 mt-1">{counts.total}</p>
          <p className="text-[11px] text-slate-500 mt-1">Encrypted at rest (AES-256-GCM)</p>
        </div>
        <div className="bg-white p-5 rounded-2xl border border-emerald-200 shadow-sm">
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold text-emerald-800">Valid (&gt;90 days)</p>
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          </div>
          <p className="text-3xl font-extrabold text-emerald-700 mt-1">{counts.valid}</p>
          <p className="text-[11px] text-emerald-700 mt-1">Ready for international travel</p>
        </div>
        <div className="bg-white p-5 rounded-2xl border border-amber-200 shadow-sm">
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold text-amber-800">Expiring Soon (&lt;=90d)</p>
            <AlertTriangle className="w-4 h-4 text-amber-600" />
          </div>
          <p className="text-3xl font-extrabold text-amber-700 mt-1">{counts.expiringSoon}</p>
          <p className="text-[11px] text-amber-700 mt-1">Action recommended soon</p>
        </div>
        <div className="bg-white p-5 rounded-2xl border border-red-200 shadow-sm">
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold text-red-800">Expired</p>
            <XCircle className="w-4 h-4 text-red-600" />
          </div>
          <p className="text-3xl font-extrabold text-red-700 mt-1">{counts.expired}</p>
          <p className="text-[11px] text-red-700 mt-1">Requires immediate renewal</p>
        </div>
      </div>

      {/* Overstay & Destination Compliance Warnings */}
      {((data?.overstayWarnings?.length || 0) > 0 || (data?.destinationWarnings?.length || 0) > 0) && (
        <div className="bg-red-50 border border-red-200 rounded-2xl p-5 space-y-2.5">
          <h2 className="font-bold text-red-900 flex items-center gap-2 text-sm">
            <ShieldAlert className="w-4 h-4 text-red-600" /> Compliance &amp; Overstay Warnings
          </h2>
          {data.overstayWarnings.map((w, i) => (
            <div key={i} className="text-xs text-red-900 bg-white/80 p-3 rounded-xl border border-red-200">
              {w.message}
            </div>
          ))}
          {data.destinationWarnings.map((w, i) => (
            <div key={i} className="text-xs text-red-900 bg-white/80 p-3 rounded-xl border border-red-200">
              <strong>Planned trip to {w.countryName}:</strong> {w.reason}
            </div>
          ))}
        </div>
      )}

      <div className="grid lg:grid-cols-12 gap-6">
        {/* Nearest Expiries Timeline */}
        <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-bold text-slate-900 flex items-center gap-2">
              <CalendarClock className="w-5 h-5 text-teal-600" /> Nearest Document Expiries
            </h2>
            <Link to="/documents" className="text-xs font-bold text-teal-700 hover:underline">View all →</Link>
          </div>

          {!data?.nearestExpiries?.length ? (
            <EmptyState
              title="No expiring documents yet"
              subtitle="Add passports, visas, travel insurance, or vaccinations to monitor countdowns."
              action={<Link to="/documents/new" className="inline-block px-4 py-2 rounded-xl bg-teal-600 text-white text-xs font-bold">Add First Document</Link>}
            />
          ) : (
            <div className="space-y-2.5">
              {data.nearestExpiries.map((doc) => {
                const title =
                  doc.documentType === 'passport'
                    ? `${doc.issuingCountryName} Passport (${doc.maskedNumber})`
                    : doc.documentType === 'visa'
                    ? `${doc.destinationName} ${doc.visaType} Visa (${doc.maskedNumber})`
                    : doc.documentType === 'insurance'
                    ? `${doc.provider} Insurance (${doc.maskedNumber})`
                    : doc.vaccineType;
                const expDate = (doc.expiryDate || doc.validUntil || '').slice(0, 10);
                return (
                  <div key={doc._id} className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <div className="font-bold text-sm text-slate-900">
                        {title}
                        {doc.isDemoSample && <span className="ml-2 text-[10px] font-semibold text-slate-500">(Demo sample)</span>}
                      </div>
                      <div className="text-xs text-slate-600 mt-0.5">
                        Expiry Date: <strong className="text-slate-900">{expDate}</strong> ·{' '}
                        {doc.daysRemaining < 0
                          ? `${Math.abs(doc.daysRemaining)} days overdue`
                          : `${doc.daysRemaining} days remaining`}
                      </div>
                    </div>
                    <StatusBadge status={doc.status} />
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Right Column: Schengen 90/180 & Upcoming Notifications */}
        <div className="lg:col-span-5 space-y-6">
          <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-bold text-slate-900 flex items-center gap-2 text-sm">
                <Plane className="w-4 h-4 text-blue-800" /> Schengen 90/180 Rolling Window
              </h2>
              <Link to="/trips" className="text-xs font-bold text-teal-700 hover:underline">Calculator →</Link>
            </div>
            <div className="flex items-baseline justify-between">
              <span className="text-2xl font-extrabold text-slate-900">{data?.schengen?.usedDays || 0} / 90 days</span>
              <span className="text-xs font-semibold text-teal-700">{data?.schengen?.remainingDays ?? 90} days left</span>
            </div>
            <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
              <div
                className={`h-full rounded-full ${
                  data?.schengen?.exceeded ? 'bg-red-600' : (data?.schengen?.usedDays || 0) >= 72 ? 'bg-amber-500' : 'bg-teal-600'
                }`}
                style={{ width: `${Math.min(100, Math.round(((data?.schengen?.usedDays || 0) / 90) * 100))}%` }}
              />
            </div>
            <p className="text-[11px] text-slate-500">
              Rolling 180-day window ({data?.schengen?.windowStart} to {data?.schengen?.windowEnd}).
            </p>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-bold text-slate-900 flex items-center gap-2 text-sm">
                <Bell className="w-4 h-4 text-teal-600" /> Upcoming Alerts &amp; Notifications
              </h2>
              <Link to="/reminders" className="text-xs font-bold text-teal-700 hover:underline">Settings →</Link>
            </div>
            {!data?.notifications?.length ? (
              <p className="text-xs text-slate-500">No active alerts triggered yet.</p>
            ) : (
              <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                {data.notifications.slice(0, 5).map((n) => (
                  <div key={n._id} className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs">
                    <div className="font-bold text-slate-900">{n.title}</div>
                    <p className="text-slate-600 mt-0.5">{n.message}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
