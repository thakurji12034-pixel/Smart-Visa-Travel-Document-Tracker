import { useEffect, useState } from 'react';
import {
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import { ShieldCheck, Ban, CheckCircle2 } from 'lucide-react';
import { adminApi } from '../api/endpoints.js';
import { useToast } from '../context/ToastContext.jsx';
import { LoadingSkeleton, ErrorAlert } from '../components/StateViews.jsx';

const COLORS = ['#0f172a', '#0d9488', '#2563eb', '#d97706'];

export default function AdminPanelPage() {
  const { addToast } = useToast();
  const [tab, setTab] = useState('analytics');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [analytics, setAnalytics] = useState(null);
  const [users, setUsers] = useState([]);
  const [tickets, setTickets] = useState([]);
  const [logs, setLogs] = useState([]);
  const [replyMap, setReplyMap] = useState({});

  const loadAll = async () => {
    setLoading(true);
    setError('');
    try {
      const [an, us, tk, lg] = await Promise.all([
        adminApi.analytics(),
        adminApi.users(),
        adminApi.tickets(),
        adminApi.logs(),
      ]);
      setAnalytics(an);
      setUsers(us.users || []);
      setTickets(tk.tickets || []);
      setLogs(lg.logs || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load admin console');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const handleToggleUser = async (u) => {
    const next = u.status === 'active' ? 'blocked' : 'active';
    try {
      await adminApi.toggleUser(u._id, next);
      addToast(`${u.email} is now ${next}`, 'success');
      loadAll();
    } catch (err) {
      addToast(err.response?.data?.message || 'Update failed', 'error');
    }
  };

  const handleUpdateTicket = async (t, status) => {
    try {
      await adminApi.updateTicket(t._id, { status, adminReply: replyMap[t._id] ?? t.adminReply });
      addToast(`Ticket marked ${status}`, 'success');
      loadAll();
    } catch {
      addToast('Failed to update ticket', 'error');
    }
  };

  if (loading) return <LoadingSkeleton />;

  const kpis = analytics?.kpis;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 w-full space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-bold text-teal-800 bg-teal-50 px-3 py-1 rounded-full border border-teal-200 mb-1">
            <ShieldCheck className="w-3.5 h-3.5" /> Administrator Governance
          </div>
          <h1 className="text-2xl font-extrabold text-slate-900">Compliance Analytics &amp; Platform Console</h1>
        </div>
      </div>

      <ErrorAlert message={error} onRetry={loadAll} />

      {kpis && (
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
          <div className="bg-white p-4 rounded-2xl border border-slate-200">
            <p className="text-xs text-slate-500 font-semibold">Registered Travellers</p>
            <p className="text-2xl font-extrabold text-slate-900 mt-1">{kpis.registeredUsers}</p>
          </div>
          <div className="bg-white p-4 rounded-2xl border border-slate-200">
            <p className="text-xs text-slate-500 font-semibold">Documents Tracked</p>
            <p className="text-2xl font-extrabold text-blue-900 mt-1">{kpis.documentsTracked}</p>
          </div>
          <div className="bg-white p-4 rounded-2xl border border-slate-200">
            <p className="text-xs text-slate-500 font-semibold">Reminder Delivery Rate</p>
            <p className="text-2xl font-extrabold text-teal-700 mt-1">{kpis.reminderDeliverySuccessRate}%</p>
            <p className="text-[11px] text-slate-500">{kpis.emailSent} sent / {kpis.emailFailed} failed</p>
          </div>
          <div className="bg-white p-4 rounded-2xl border border-slate-200">
            <p className="text-xs text-slate-500 font-semibold">Compliance Alert Accuracy</p>
            <p className="text-2xl font-extrabold text-emerald-700 mt-1">{kpis.complianceAlertAccuracy.valuePct}%</p>
            <p className="text-[10px] text-slate-500">Validated via deterministic UTC &amp; 90/180 suite</p>
          </div>
          <div className="bg-white p-4 rounded-2xl border border-slate-200 col-span-2 lg:col-span-1">
            <p className="text-xs text-slate-500 font-semibold">30-Day Engagement Rate</p>
            <p className="text-2xl font-extrabold text-slate-900 mt-1">{kpis.userEngagementRate}%</p>
            <p className="text-[11px] text-slate-500">{kpis.openTickets} open queries</p>
          </div>
        </div>
      )}

      <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-2">
        {[
          ['analytics', 'Usage Charts & KPIs'],
          ['users', `Manage Users (${users.length})`],
          ['tickets', `User Queries (${tickets.length})`],
          ['logs', `Audit Logs (${logs.length})`],
        ].map(([id, lbl]) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={`px-4 py-2 rounded-xl text-sm font-semibold cursor-pointer ${
              tab === id ? 'bg-slate-950 text-white' : 'bg-white border border-slate-200 text-slate-700'
            }`}
          >
            {lbl}
          </button>
        ))}
      </div>

      {tab === 'analytics' && analytics && (
        <div className="grid lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 bg-white p-5 rounded-2xl border border-slate-200 min-w-0">
            <h2 className="font-bold text-slate-900 mb-3 text-sm">Tracked Documents Breakdown</h2>
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={analytics.charts.documentsBreakdown}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="type" tick={{ fontSize: 11 }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Bar dataKey="count" name="Documents" fill="#0d9488" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="lg:col-span-5 bg-white p-5 rounded-2xl border border-slate-200 min-w-0">
            <h2 className="font-bold text-slate-900 mb-3 text-sm">Document Distribution Share</h2>
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={analytics.charts.documentsBreakdown} dataKey="count" nameKey="type" cx="50%" cy="50%" innerRadius={48} outerRadius={84} label>
                    {analytics.charts.documentsBreakdown.map((_, i) => (
                      <Cell key={i} fill={COLORS[i % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}

      {tab === 'users' && (
        <div className="space-y-2.5">
          {users.map((u) => (
            <div key={u._id} className="bg-white p-4 rounded-2xl border border-slate-200 flex flex-wrap items-center justify-between gap-3 text-xs">
              <div>
                <div className="font-bold text-sm text-slate-900">{u.name} {u.isDemoAccount ? '(Demo account)' : ''}</div>
                <div className="text-slate-600">{u.email} · Role: <strong>{u.role}</strong> · Status: <strong>{u.status}</strong></div>
              </div>
              {u.role !== 'admin' && (
                <button
                  type="button"
                  onClick={() => handleToggleUser(u)}
                  className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-white font-bold cursor-pointer ${
                    u.status === 'active' ? 'bg-red-700' : 'bg-teal-700'
                  }`}
                >
                  <Ban className="w-3.5 h-3.5" /> {u.status === 'active' ? 'Block User' : 'Unblock User'}
                </button>
              )}
            </div>
          ))}
        </div>
      )}

      {tab === 'tickets' && (
        <div className="space-y-3">
          {!tickets.length ? (
            <p className="text-xs text-slate-500 bg-white p-6 rounded-2xl border border-slate-200">No user support tickets submitted yet.</p>
          ) : (
            tickets.map((t) => (
              <div key={t._id} className="bg-white p-5 rounded-2xl border border-slate-200 space-y-2.5 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="font-bold text-sm text-slate-900">{t.subject}</span>
                    <span className="ml-2 text-slate-500">by {t.user?.name} ({t.user?.email})</span>
                  </div>
                  <span className="font-bold uppercase px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-800">{t.status}</span>
                </div>
                <p className="text-slate-700">{t.message}</p>
                <div className="flex flex-wrap gap-2">
                  <input
                    type="text"
                    placeholder="Admin response..."
                    value={replyMap[t._id] ?? t.adminReply ?? ''}
                    onChange={(e) => setReplyMap({ ...replyMap, [t._id]: e.target.value })}
                    className="flex-1 min-w-[200px] px-3 py-1.5 rounded-lg border border-slate-300"
                  />
                  <button type="button" onClick={() => handleUpdateTicket(t, 'in_progress')} className="px-3 py-1.5 rounded-lg bg-amber-600 text-white font-bold cursor-pointer">
                    In Progress
                  </button>
                  <button type="button" onClick={() => handleUpdateTicket(t, 'resolved')} className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-teal-700 text-white font-bold cursor-pointer">
                    <CheckCircle2 className="w-3.5 h-3.5" /> Resolve
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {tab === 'logs' && (
        <div className="bg-white p-5 rounded-2xl border border-slate-200 space-y-2 text-xs">
          {logs.map((l) => (
            <div key={l._id} className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 flex flex-wrap justify-between gap-2">
              <div>
                <strong className="text-slate-900">{l.action}</strong> · {l.actorEmail} ({l.actorRole})
                {l.details ? ` — ${l.details}` : ''}
              </div>
              <span className="text-slate-500">{l.createdAt?.slice(0, 16).replace('T', ' ')}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
