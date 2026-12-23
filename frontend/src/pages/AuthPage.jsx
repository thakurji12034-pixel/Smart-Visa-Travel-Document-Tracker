import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ShieldCheck, Lock, AlertCircle, Eye, EyeOff } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';

export default function AuthPage({ adminPortal = false }) {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, login, register } = useAuth();
  const { addToast } = useToast();

  const [mode, setMode] = useState(location.pathname === '/register' && !adminPortal ? 'register' : 'login');
  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    nationalityCode: 'IN',
    nationalityName: 'India',
    phone: '',
  });
  const [showPass, setShowPass] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    setMode(location.pathname === '/register' && !adminPortal ? 'register' : 'login');
    setError('');
  }, [location.pathname, adminPortal]);

  useEffect(() => {
    if (user) {
      navigate(user.role === 'admin' ? '/admin' : '/dashboard', { replace: true });
    }
  }, [user, navigate]);

  const fillDemo = (role) => {
    setMode('login');
    setError('');
    if (role === 'admin') {
      setForm((f) => ({ ...f, email: 'admin@visatracker.demo', password: 'Admin@Visa2026' }));
    } else {
      setForm((f) => ({ ...f, email: 'traveller@visatracker.demo', password: 'VisaTrack@123' }));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      setError('Please enter a valid email address.');
      return;
    }
    if (form.password.length < 6) {
      setError('Password must be at least 6 characters long.');
      return;
    }
    if (mode === 'register' && form.name.trim().length < 2) {
      setError('Full name must be at least 2 characters.');
      return;
    }

    setSubmitting(true);
    try {
      const res =
        mode === 'login'
          ? await login({ email: form.email.trim(), password: form.password }, adminPortal)
          : await register({
              name: form.name.trim(),
              email: form.email.trim(),
              password: form.password,
              nationalityCode: form.nationalityCode,
              nationalityName: form.nationalityName,
              phone: form.phone,
            });
      addToast(`Welcome, ${res.user.name}!`, 'success');
      navigate(res.user.role === 'admin' ? '/admin' : '/dashboard', { replace: true });
    } catch (err) {
      setError(err.response?.data?.message || 'Authentication failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex-1 flex items-center justify-center px-4 py-10 bg-slate-100">
      <div className="max-w-4xl w-full bg-white rounded-3xl border border-slate-200 shadow-xl overflow-hidden grid md:grid-cols-12">
        <div className="md:col-span-5 bg-gradient-to-br from-slate-950 via-blue-950 to-teal-900 text-white p-7 flex flex-col justify-between gap-6">
          <div>
            <div className="inline-flex items-center gap-2 text-xs font-bold px-3 py-1 rounded-full bg-teal-500/20 text-teal-300 border border-teal-400/40 mb-4">
              {adminPortal ? <Lock className="w-3.5 h-3.5" /> : <ShieldCheck className="w-3.5 h-3.5" />}
              {adminPortal ? 'Restricted Admin Console' : 'SmartVisa Secure Vault'}
            </div>
            <h1 className="text-2xl font-extrabold leading-snug">
              {adminPortal ? 'Administrator Compliance Login' : 'Passport & Visa Reminder Tracker'}
            </h1>
            <p className="text-xs text-slate-300 mt-2 leading-relaxed">
              {adminPortal
                ? 'Monitor compliance statistics, reminder delivery health, user status, and traveller support tickets.'
                : 'Track passports, visas, travel insurance, vaccinations, Schengen 90/180 rolling limits, and official destination checklists.'}
            </p>
          </div>

          <div className="space-y-2.5 bg-slate-900/70 p-4 rounded-2xl border border-white/10">
            <p className="text-[11px] font-bold uppercase tracking-wider text-teal-300">
              Clearly Labeled Demo Account
            </p>
            {adminPortal ? (
              <button
                type="button"
                onClick={() => fillDemo('admin')}
                className="w-full text-left px-3 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-xs cursor-pointer"
              >
                <div className="font-bold text-white">Demo Admin Account (Demo account)</div>
                <div className="text-slate-300">admin@visatracker.demo</div>
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => fillDemo('traveller')}
                  className="w-full text-left px-3 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-xs cursor-pointer"
                >
                  <div className="font-bold text-white">Demo Traveller Account (Demo account)</div>
                  <div className="text-slate-300">traveller@visatracker.demo (sample entries prefixed DEMO-0000)</div>
                </button>
                <Link to="/admin/login" className="block text-[11px] text-teal-300 hover:underline pt-1">
                  Separate Admin Login →
                </Link>
              </>
            )}
          </div>
        </div>

        <div className="md:col-span-7 p-7 sm:p-8">
          {!adminPortal && (
            <div className="grid grid-cols-2 gap-2 p-1 bg-slate-100 rounded-xl mb-6">
              <button
                type="button"
                onClick={() => { setMode('login'); setError(''); }}
                className={`py-2 rounded-lg text-sm font-bold cursor-pointer ${
                  mode === 'login' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => { setMode('register'); setError(''); }}
                className={`py-2 rounded-lg text-sm font-bold cursor-pointer ${
                  mode === 'register' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
                }`}
              >
                Register Account
              </button>
            </div>
          )}

          {error && (
            <div className="mb-4 p-3 rounded-xl bg-red-50 border border-red-200 text-red-900 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'register' && !adminPortal && (
              <>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Full Name</label>
                  <input
                    type="text"
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    placeholder="Enter your name"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Passport Nationality</label>
                    <input
                      type="text"
                      value={form.nationalityName}
                      onChange={(e) => setForm({ ...form, nationalityName: e.target.value })}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">ISO Code (2 letters)</label>
                    <input
                      type="text"
                      maxLength={3}
                      value={form.nationalityCode}
                      onChange={(e) => setForm({ ...form, nationalityCode: e.target.value.toUpperCase() })}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                    />
                  </div>
                </div>
              </>
            )}

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Email Address</label>
              <input
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="name@example.com"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Password</label>
              <div className="relative">
                <input
                  type={showPass ? 'text' : 'password'}
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  placeholder="At least 6 characters"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowPass((s) => !s)}
                  className="absolute right-3 top-2.5 text-slate-400 cursor-pointer"
                >
                  {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3 rounded-xl bg-slate-950 hover:bg-blue-950 text-white font-bold text-sm cursor-pointer disabled:opacity-60"
            >
              {submitting ? 'Authenticating...' : adminPortal ? 'Enter Admin Panel' : mode === 'login' ? 'Sign In' : 'Create Account'}
            </button>

            <p className="text-[11px] text-slate-500 text-center">
              Protected by AES-256-GCM encryption. Read our{' '}
              <Link to="/privacy" className="text-teal-700 font-semibold underline">Privacy Notice</Link>.
            </p>
          </form>
        </div>
      </div>
    </div>
  );
}
