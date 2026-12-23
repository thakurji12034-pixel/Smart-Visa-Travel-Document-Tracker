import { useEffect, useState } from 'react';
import { Bell, Mail, Send, CheckCircle2, Clock } from 'lucide-react';
import { reminderApi } from '../api/endpoints.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { LoadingSkeleton, ErrorAlert } from '../components/StateViews.jsx';

export default function RemindersPage() {
  const { user } = useAuth();
  const { addToast } = useToast();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [thresholdsText, setThresholdsText] = useState('90, 60, 30, 7, 0');
  const [prefs, setPrefs] = useState({
    emailEnabled: true,
    inAppEnabled: true,
    quietHoursEnabled: false,
    quietStartHour: 22,
    quietEndHour: 7,
  });
  const [history, setHistory] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [testEmailAddr, setTestEmailAddr] = useState(user?.email || '');
  const [sendingTest, setSendingTest] = useState(false);

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const [rem, notif] = await Promise.all([reminderApi.get(), reminderApi.notifications()]);
      const p = rem.preferences || {};
      setThresholdsText((p.thresholds || [90, 60, 30, 7, 0]).join(', '));
      setPrefs({
        emailEnabled: p.emailEnabled !== false,
        inAppEnabled: p.inAppEnabled !== false,
        quietHoursEnabled: Boolean(p.quietHoursEnabled),
        quietStartHour: p.quietStartHour ?? 22,
        quietEndHour: p.quietEndHour ?? 7,
      });
      setHistory(rem.history || []);
      setNotifications(notif.notifications || []);
      if (!testEmailAddr && user?.email) setTestEmailAddr(user.email);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load reminder preferences');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    const thresholds = thresholdsText
      .split(',')
      .map((s) => Number(s.trim()))
      .filter((n) => Number.isInteger(n) && n >= 0 && n <= 365);
    if (!thresholds.length) {
      addToast('Enter at least one valid day threshold (e.g. 90, 60, 30)', 'error');
      return;
    }
    try {
      await reminderApi.updatePrefs({ ...prefs, thresholds });
      addToast('Reminder schedule saved!', 'success');
      load();
    } catch (err) {
      addToast(err.response?.data?.message || 'Save failed', 'error');
    }
  };

  const handleSendTest = async (e) => {
    e.preventDefault();
    setSendingTest(true);
    try {
      const res = await reminderApi.sendTestEmail(testEmailAddr);
      addToast(res.message || 'Test email dispatched!', 'success');
      load();
    } catch (err) {
      addToast(err.response?.data?.message || 'SMTP delivery failed (check backend SMTP config)', 'error');
      load();
    } finally {
      setSendingTest(false);
    }
  };

  const handleMarkRead = async () => {
    await reminderApi.markRead();
    addToast('Notifications marked read', 'success');
    load();
  };

  if (loading) return <LoadingSkeleton />;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 w-full space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900">Reminder Schedule &amp; Alert Delivery</h1>
        <p className="text-xs sm:text-sm text-slate-600">
          Configure pre-expiry schedules (default 90/60/30/7/0 days), quiet hours, SMTP test alerts, and inspect delivery telemetry.
        </p>
      </div>

      <ErrorAlert message={error} onRetry={load} />

      <div className="grid lg:grid-cols-12 gap-6">
        {/* Settings Form */}
        <form onSubmit={handleSave} className="lg:col-span-6 bg-white p-6 rounded-2xl border border-slate-200 space-y-4">
          <h2 className="font-bold text-slate-900 flex items-center gap-2 text-base">
            <Clock className="w-4 h-4 text-teal-600" /> Pre-Expiry Reminder Schedule
          </h2>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Alert Thresholds (days before expiry, comma-separated)
            </label>
            <input
              type="text"
              value={thresholdsText}
              onChange={(e) => setThresholdsText(e.target.value)}
              placeholder="90, 60, 30, 7, 0"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
            />
          </div>

          <div className="space-y-2 text-xs font-semibold text-slate-700">
            <label className="flex items-center gap-2">
              <input type="checkbox" checked={prefs.emailEnabled} onChange={(e) => setPrefs({ ...prefs, emailEnabled: e.target.checked })} />
              Email Reminders via SMTP (Nodemailer)
            </label>
            <label className="flex items-center gap-2">
              <input type="checkbox" checked={prefs.inAppEnabled} onChange={(e) => setPrefs({ ...prefs, inAppEnabled: e.target.checked })} />
              In-App Notifications &amp; Dashboard Compliance Banners
            </label>
            <label className="flex items-center gap-2">
              <input type="checkbox" checked={prefs.quietHoursEnabled} onChange={(e) => setPrefs({ ...prefs, quietHoursEnabled: e.target.checked })} />
              Enable Quiet Hours for non-urgent (&gt;7d) pre-expiry emails (UTC)
            </label>
          </div>

          {prefs.quietHoursEnabled && (
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-600 mb-1">Quiet Start Hour (UTC 0-23)</label>
                <input type="number" min={0} max={23} value={prefs.quietStartHour} onChange={(e) => setPrefs({ ...prefs, quietStartHour: Number(e.target.value) })} className="w-full px-3 py-2 rounded-xl border border-slate-300" />
              </div>
              <div>
                <label className="block font-semibold text-slate-600 mb-1">Quiet End Hour (UTC 0-23)</label>
                <input type="number" min={0} max={23} value={prefs.quietEndHour} onChange={(e) => setPrefs({ ...prefs, quietEndHour: Number(e.target.value) })} className="w-full px-3 py-2 rounded-xl border border-slate-300" />
              </div>
            </div>
          )}

          <button type="submit" className="px-5 py-2.5 rounded-xl bg-slate-950 hover:bg-blue-950 text-white text-sm font-bold cursor-pointer">
            Save Preferences
          </button>
        </form>

        {/* Test Email Card */}
        <div className="lg:col-span-6 space-y-6">
          <form onSubmit={handleSendTest} className="bg-white p-6 rounded-2xl border border-slate-200 space-y-3">
            <h2 className="font-bold text-slate-900 flex items-center gap-2 text-base">
              <Mail className="w-4 h-4 text-blue-800" /> Test Email Alert Delivery
            </h2>
            <p className="text-xs text-slate-600">
              Dispatches a live verification message via configured backend SMTP credentials and logs delivery status below.
            </p>
            <div className="flex gap-2">
              <input
                type="email"
                required
                value={testEmailAddr}
                onChange={(e) => setTestEmailAddr(e.target.value)}
                placeholder="recipient@example.com"
                className="flex-1 px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
              <button
                type="submit"
                disabled={sendingTest}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-500 text-white text-xs font-bold cursor-pointer disabled:opacity-50"
              >
                <Send className="w-3.5 h-3.5" /> {sendingTest ? 'Sending...' : 'Send Test Email'}
              </button>
            </div>
          </form>

          {/* In-App Notification Center */}
          <div className="bg-white p-6 rounded-2xl border border-slate-200 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-bold text-slate-900 flex items-center gap-2 text-sm">
                <Bell className="w-4 h-4 text-teal-600" /> In-App Notification Center
              </h2>
              <button type="button" onClick={handleMarkRead} className="text-xs font-bold text-teal-700 hover:underline cursor-pointer inline-flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5" /> Mark all read
              </button>
            </div>
            {!notifications.length ? (
              <p className="text-xs text-slate-500">No notifications recorded yet.</p>
            ) : (
              <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                {notifications.map((n) => (
                  <div key={n._id} className={`p-3 rounded-xl border text-xs ${n.isRead ? 'bg-slate-50 border-slate-200' : 'bg-teal-50 border-teal-300'}`}>
                    <div className="font-bold text-slate-900">{n.title}</div>
                    <p className="text-slate-600 mt-0.5">{n.message}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Delivery History Table */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200 space-y-3">
        <h2 className="font-bold text-slate-900 text-base">Automated Reminder Delivery History</h2>
        {!history.length ? (
          <p className="text-xs text-slate-500">No reminder runs logged yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500">
                  <th className="py-2 pr-3">Document / Rule</th>
                  <th className="py-2 pr-3">Alert Type</th>
                  <th className="py-2 pr-3">Channel</th>
                  <th className="py-2 pr-3">Status</th>
                  <th className="py-2 pr-3">Attempts</th>
                  <th className="py-2">Timestamp / Note</th>
                </tr>
              </thead>
              <tbody>
                {history.map((h) => (
                  <tr key={h._id} className="border-b border-slate-100">
                    <td className="py-2 pr-3 font-semibold text-slate-900">{h.documentLabel}</td>
                    <td className="py-2 pr-3 uppercase text-[10px] font-bold">{h.alertType.replace('_', ' ')}</td>
                    <td className="py-2 pr-3">{h.channel}</td>
                    <td className="py-2 pr-3">
                      <span className={`px-2 py-0.5 rounded-full font-bold text-[10px] ${
                        h.deliveryStatus === 'sent' ? 'bg-emerald-100 text-emerald-800' : h.deliveryStatus === 'failed' ? 'bg-red-100 text-red-800' : 'bg-amber-100 text-amber-800'
                      }`}>
                        {h.deliveryStatus.toUpperCase()}
                      </span>
                    </td>
                    <td className="py-2 pr-3">{h.attempts}</td>
                    <td className="py-2 text-slate-600">{h.error || (h.sentAt ? h.sentAt.slice(0, 16).replace('T', ' ') + ' UTC' : '')}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
