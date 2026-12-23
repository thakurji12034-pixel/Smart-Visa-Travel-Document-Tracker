import { useEffect, useState } from 'react';
import { Plane, Plus, Trash2, AlertTriangle, Globe } from 'lucide-react';
import { destinationApi, tripApi } from '../api/endpoints.js';
import { useToast } from '../context/ToastContext.jsx';
import { LoadingSkeleton, ErrorAlert } from '../components/StateViews.jsx';

export default function TravelHistoryPage() {
  const { addToast } = useToast();
  const [data, setData] = useState(null);
  const [destinations, setDestinations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [form, setForm] = useState({
    countryCode: 'FR',
    countryName: 'France',
    isSchengen: true,
    entryDate: '',
    exitDate: '',
    purpose: 'Tourism',
    isPlanned: false,
    notes: '',
  });

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const [trRes, dRes] = await Promise.all([tripApi.list(), destinationApi.list()]);
      setData(trRes);
      setDestinations(dRes.destinations || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load travel history');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleSelectCountry = (code) => {
    const d = destinations.find((x) => x.countryCode === code);
    if (d) {
      setForm((f) => ({
        ...f,
        countryCode: d.countryCode,
        countryName: d.countryName,
        isSchengen: Boolean(d.isSchengen),
      }));
    }
  };

  const handleAdd = async (e) => {
    e.preventDefault();
    try {
      await tripApi.create(form);
      addToast('Trip recorded cleanly!', 'success');
      setForm((f) => ({ ...f, entryDate: '', exitDate: '', notes: '' }));
      load();
    } catch (err) {
      addToast(err.response?.data?.message || 'Failed to save trip', 'error');
    }
  };

  const handleDelete = async (id) => {
    try {
      await tripApi.remove(id);
      addToast('Trip removed', 'success');
      load();
    } catch {
      addToast('Delete failed', 'error');
    }
  };

  if (loading) return <LoadingSkeleton />;

  const schengen = data?.stats?.schengen || { usedDays: 0, remainingDays: 90, exceeded: false, approachingLimit: false };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 w-full space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900">Travel History &amp; Stay-Limit Calculator</h1>
        <p className="text-xs sm:text-sm text-slate-600">
          Log past and upcoming international trips, compute EU Schengen 90/180 rolling stays accurately, and detect overstay or passport-validity risks.
        </p>
      </div>

      <ErrorAlert message={error} onRetry={load} />

      {/* Stay Calculator Stats */}
      <div className="grid md:grid-cols-3 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-slate-200">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Countries Visited / Logged</span>
            <Globe className="w-4 h-4 text-teal-600" />
          </div>
          <p className="text-3xl font-extrabold text-slate-900 mt-1">{data?.stats?.countriesVisited || 0}</p>
          <p className="text-[11px] text-slate-500 mt-0.5">{data?.stats?.totalTrips || 0} total trips recorded</p>
        </div>

        <div className="md:col-span-2 bg-white p-5 rounded-2xl border border-slate-200 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-bold uppercase tracking-wider text-blue-900">
              Schengen 90/180 Rolling Window ({schengen.windowStart} to {schengen.windowEnd})
            </span>
            <span className={`text-xs font-bold px-2.5 py-0.5 rounded-full ${
              schengen.exceeded ? 'bg-red-100 text-red-900' : schengen.approachingLimit ? 'bg-amber-100 text-amber-900' : 'bg-emerald-100 text-emerald-900'
            }`}>
              {schengen.usedDays} / 90 days used ({schengen.remainingDays} remaining)
            </span>
          </div>
          <div className="w-full h-3 bg-slate-100 rounded-full overflow-hidden">
            <div
              className={`h-full rounded-full ${
                schengen.exceeded ? 'bg-red-600' : schengen.approachingLimit ? 'bg-amber-500' : 'bg-teal-600'
              }`}
              style={{ width: `${Math.min(100, Math.round((schengen.usedDays / 90) * 100))}%` }}
            />
          </div>
          <p className="text-[11px] text-slate-500">
            Inclusive entry &amp; exit day counting with overlapping stays merged automatically per European Commission rules.
          </p>
        </div>
      </div>

      <div className="grid lg:grid-cols-12 gap-6">
        {/* Log Trip Form */}
        <form onSubmit={handleAdd} className="lg:col-span-5 bg-white p-6 rounded-2xl border border-slate-200 space-y-3 h-fit">
          <h2 className="font-bold text-slate-900 flex items-center gap-2 text-base">
            <Plus className="w-4 h-4 text-teal-600" /> Record Past or Planned Trip
          </h2>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Destination Country</label>
            <select
              value={form.countryCode}
              onChange={(e) => handleSelectCountry(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
            >
              {destinations.map((d) => (
                <option key={d.countryCode} value={d.countryCode}>
                  {d.countryName} ({d.countryCode}){d.isSchengen ? ' — Schengen' : ''}
                </option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Entry Date</label>
              <input type="date" required value={form.entryDate} onChange={(e) => setForm({ ...form, entryDate: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Exit Date</label>
              <input type="date" required value={form.exitDate} onChange={(e) => setForm({ ...form, exitDate: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3 items-center">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Purpose</label>
              <select value={form.purpose} onChange={(e) => setForm({ ...form, purpose: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white">
                <option value="Tourism">Tourism</option>
                <option value="Business">Business</option>
                <option value="Study">Study</option>
                <option value="Family Visit">Family Visit</option>
                <option value="Transit">Transit</option>
                <option value="Other">Other</option>
              </select>
            </div>
            <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 pt-4">
              <input type="checkbox" checked={form.isPlanned} onChange={(e) => setForm({ ...form, isPlanned: e.target.checked })} />
              Planned Future Trip
            </label>
          </div>
          <input type="text" placeholder="Optional note or flight/visa reference" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm" />
          <button type="submit" className="w-full py-2.5 rounded-xl bg-slate-950 hover:bg-blue-950 text-white text-sm font-bold cursor-pointer">
            Save Trip &amp; Recalculate Stay
          </button>
        </form>

        {/* Country Stay Breakdown & Trips */}
        <div className="lg:col-span-7 space-y-6">
          <div className="bg-white p-6 rounded-2xl border border-slate-200 space-y-3">
            <h2 className="font-bold text-slate-900 text-sm">Days Spent per Country</h2>
            {!data?.stats?.countryStats?.length ? (
              <p className="text-xs text-slate-500">Log a trip to compute cumulative days spent.</p>
            ) : (
              <div className="grid sm:grid-cols-2 gap-3">
                {data.stats.countryStats.map((st) => (
                  <div key={st.countryCode} className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-1">
                    <div className="flex items-center justify-between font-bold text-slate-900">
                      <span>{st.countryName} ({st.countryCode})</span>
                      <span>{st.totalDaysAllTime}d total</span>
                    </div>
                    <div className="text-slate-600">
                      Window stay: <strong>{st.recentWindowDays} / {st.maxStayDays}d</strong> ({st.utilizationPct}%)
                    </div>
                    {(st.approachingLimit || st.exceeded) && (
                      <div className="text-red-700 font-bold flex items-center gap-1">
                        <AlertTriangle className="w-3.5 h-3.5" /> Stay limit warning
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="bg-white p-6 rounded-2xl border border-slate-200 space-y-3">
            <h2 className="font-bold text-slate-900 text-sm flex items-center gap-2">
              <Plane className="w-4 h-4 text-teal-600" /> Recorded Trips ({data?.trips?.length || 0})
            </h2>
            {!data?.trips?.length ? (
              <p className="text-xs text-slate-500">No trips recorded yet.</p>
            ) : (
              <div className="space-y-2.5">
                {data.trips.map((t) => (
                  <div key={t._id} className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div>
                      <div className="font-bold text-slate-900">
                        {t.countryName} · {t.durationDays} days · {t.purpose}{' '}
                        {t.isPlanned && <span className="ml-1 px-2 py-0.5 rounded-full bg-blue-100 text-blue-900 text-[10px]">Planned</span>}
                        {t.isDemoSample && <span className="ml-1 px-2 py-0.5 rounded-full bg-slate-200 text-slate-700 text-[10px]">Demo sample</span>}
                      </div>
                      <div className="text-slate-600 mt-0.5">
                        {t.entryDate?.slice(0, 10)} → {t.exitDate?.slice(0, 10)}
                      </div>
                      {t.compliance && !t.compliance.compliant && (
                        <div className="text-red-700 font-semibold mt-1">{t.compliance.reason}</div>
                      )}
                    </div>
                    <button type="button" onClick={() => handleDelete(t._id)} className="p-2 rounded-lg bg-red-50 text-red-700 hover:bg-red-100 cursor-pointer">
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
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
