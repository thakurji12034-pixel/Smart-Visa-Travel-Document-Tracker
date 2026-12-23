import { useEffect, useState } from 'react';
import { User, LifeBuoy, Send } from 'lucide-react';
import { authApi, ticketApi } from '../api/endpoints.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { LoadingSkeleton } from '../components/StateViews.jsx';

export default function ProfilePage() {
  const { user, hydrate } = useAuth();
  const { addToast } = useToast();
  const [profile, setProfile] = useState({
    name: user?.name || '',
    nationalityName: user?.nationalityName || 'India',
    nationalityCode: user?.nationalityCode || 'IN',
    phone: user?.phone || '',
  });
  const [tickets, setTickets] = useState([]);
  const [ticketForm, setTicketForm] = useState({
    subject: '',
    category: 'Destination Rule Question',
    message: '',
  });
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const res = await ticketApi.mine();
      setTickets(res.tickets || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    try {
      await authApi.updateProfile(profile);
      await hydrate();
      addToast('Profile updated!', 'success');
    } catch {
      addToast('Update failed', 'error');
    }
  };

  const handleSubmitTicket = async (e) => {
    e.preventDefault();
    try {
      await ticketApi.create(ticketForm);
      addToast('Support query submitted to Admin!', 'success');
      setTicketForm({ subject: '', category: 'Destination Rule Question', message: '' });
      load();
    } catch (err) {
      addToast(err.response?.data?.message || 'Submission failed', 'error');
    }
  };

  if (loading) return <LoadingSkeleton />;

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 w-full grid lg:grid-cols-12 gap-6">
      <form onSubmit={handleSaveProfile} className="lg:col-span-5 bg-white p-6 rounded-2xl border border-slate-200 space-y-4 h-fit">
        <h1 className="text-xl font-extrabold text-slate-900 flex items-center gap-2">
          <User className="w-5 h-5 text-teal-600" /> Traveller Profile
        </h1>
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">Full Name</label>
          <input type="text" required value={profile.name} onChange={(e) => setProfile({ ...profile, name: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm" />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Nationality</label>
            <input type="text" required value={profile.nationalityName} onChange={(e) => setProfile({ ...profile, nationalityName: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">ISO Code</label>
            <input type="text" maxLength={3} value={profile.nationalityCode} onChange={(e) => setProfile({ ...profile, nationalityCode: e.target.value.toUpperCase() })} className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm" />
          </div>
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">Contact Phone (Optional)</label>
          <input type="text" value={profile.phone} onChange={(e) => setProfile({ ...profile, phone: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm" />
        </div>
        <button type="submit" className="px-4 py-2 rounded-xl bg-slate-950 text-white text-sm font-bold cursor-pointer">Save Profile</button>
      </form>

      <div className="lg:col-span-7 space-y-6">
        <form onSubmit={handleSubmitTicket} className="bg-white p-6 rounded-2xl border border-slate-200 space-y-3">
          <h2 className="font-bold text-slate-900 flex items-center gap-2 text-base">
            <LifeBuoy className="w-5 h-5 text-blue-800" /> Helpdesk &amp; Compliance Query
          </h2>
          <input type="text" required placeholder="Subject" value={ticketForm.subject} onChange={(e) => setTicketForm({ ...ticketForm, subject: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm" />
          <select value={ticketForm.category} onChange={(e) => setTicketForm({ ...ticketForm, category: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white">
            <option value="Destination Rule Question">Destination Rule Question</option>
            <option value="Reminder Issue">Reminder Issue</option>
            <option value="Document Encryption">Document Encryption</option>
            <option value="Account Access">Account Access</option>
            <option value="Other">Other</option>
          </select>
          <textarea rows={3} required placeholder="Describe your query or issue..." value={ticketForm.message} onChange={(e) => setTicketForm({ ...ticketForm, message: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm" />
          <button type="submit" className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-teal-600 text-white text-xs font-bold cursor-pointer">
            <Send className="w-3.5 h-3.5" /> Submit Query
          </button>
        </form>

        <div className="bg-white p-6 rounded-2xl border border-slate-200 space-y-3">
          <h3 className="font-bold text-sm text-slate-900">My Support Tickets</h3>
          {!tickets.length ? (
            <p className="text-xs text-slate-500">No support queries submitted yet.</p>
          ) : (
            <div className="space-y-2.5">
              {tickets.map((t) => (
                <div key={t._id} className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-1">
                  <div className="flex justify-between font-bold text-slate-900">
                    <span>{t.subject}</span>
                    <span className="uppercase text-teal-700">{t.status}</span>
                  </div>
                  <p className="text-slate-600">{t.message}</p>
                  {t.adminReply && (
                    <div className="p-2 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-900 mt-1">
                      <strong>Admin Reply:</strong> {t.adminReply}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
