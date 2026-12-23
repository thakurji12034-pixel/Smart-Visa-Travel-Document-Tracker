import { useEffect, useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { ShieldCheck, Menu, X, LogOut, Bell, User } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { reminderApi } from '../api/endpoints.js';

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    if (!user || user.role !== 'traveller') {
      setUnreadCount(0);
      return;
    }
    reminderApi
      .notifications()
      .then((res) => {
        setUnreadCount((res.notifications || []).filter((n) => !n.isRead).length);
      })
      .catch(() => {});
  }, [user]);

  const handleLogout = () => {
    logout();
    setOpen(false);
    navigate('/login');
  };

  const navCls = ({ isActive }) =>
    `px-3 py-2 rounded-lg text-sm font-semibold whitespace-nowrap transition-colors ${
      isActive ? 'bg-teal-500 text-slate-950' : 'text-slate-100 hover:bg-slate-800'
    }`;

  return (
    <header className="sticky top-0 z-40 bg-slate-950 text-white border-b border-teal-500/30 shadow-md">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
        <Link to={user?.role === 'admin' ? '/admin' : user ? '/dashboard' : '/checklists'} className="flex items-center gap-2.5 shrink-0" onClick={() => setOpen(false)}>
          <div className="w-9 h-9 rounded-xl bg-teal-500 text-slate-950 flex items-center justify-center shadow-sm">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div>
            <div className="font-extrabold text-base tracking-tight leading-none">SmartVisa</div>
            <div className="text-[11px] text-teal-300 font-medium leading-tight">
              Visa &amp; Travel Compliance
            </div>
          </div>
        </Link>

        <nav className="hidden lg:flex items-center gap-1">
          {user?.role === 'traveller' && (
            <>
              <NavLink to="/dashboard" className={navCls}>Dashboard</NavLink>
              <NavLink to="/documents" className={navCls}>Documents</NavLink>
              <NavLink to="/documents/new" className={navCls}>Add Document</NavLink>
              <NavLink to="/reminders" className={navCls}>Reminders</NavLink>
              <NavLink to="/trips" className={navCls}>Travel History</NavLink>
            </>
          )}
          <NavLink to="/checklists" className={navCls}>Destination Checklists</NavLink>
          {user?.role === 'admin' && (
            <NavLink to="/admin" className={navCls}>Admin Panel</NavLink>
          )}
        </nav>

        <div className="hidden lg:flex items-center gap-2.5 shrink-0">
          {user ? (
            <>
              {user.role === 'traveller' && (
                <Link to="/reminders" className="relative p-2 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700" title="In-App Notification Center">
                  <Bell className="w-4 h-4 text-teal-300" />
                  {unreadCount > 0 && (
                    <span className="absolute -top-1.5 -right-1.5 bg-red-500 text-white text-[10px] font-extrabold rounded-full px-1.5 py-0.5 leading-none">
                      {unreadCount}
                    </span>
                  )}
                </Link>
              )}
              <Link
                to={user.role === 'admin' ? '/admin' : '/profile'}
                className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-full bg-slate-800 border border-slate-700 text-teal-200 hover:bg-slate-700"
              >
                <User className="w-3.5 h-3.5 text-teal-400" />
                {user.isDemoAccount ? `${user.name} (Demo)` : user.name}
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-slate-800 hover:bg-red-900/70 text-xs font-semibold text-white cursor-pointer border border-slate-700"
              >
                <LogOut className="w-3.5 h-3.5" /> Logout
              </button>
            </>
          ) : (
            <>
              <Link to="/login" className="px-3.5 py-2 rounded-lg text-sm font-semibold text-slate-200 hover:bg-slate-800">
                Sign In
              </Link>
              <Link to="/register" className="px-4 py-2 rounded-lg text-sm font-bold bg-teal-500 hover:bg-teal-400 text-slate-950">
                Register
              </Link>
            </>
          )}
        </div>

        <button
          type="button"
          aria-label="Toggle Menu"
          onClick={() => setOpen((o) => !o)}
          className="lg:hidden p-2 rounded-lg bg-slate-800 text-white cursor-pointer"
        >
          {open ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {open && (
        <div className="lg:hidden bg-slate-900 border-t border-slate-800 px-4 py-3 space-y-1.5">
          {user?.role === 'traveller' && (
            <>
              <NavLink to="/dashboard" onClick={() => setOpen(false)} className="block px-3 py-2 rounded-lg text-sm font-semibold text-white hover:bg-slate-800">Dashboard</NavLink>
              <NavLink to="/documents" onClick={() => setOpen(false)} className="block px-3 py-2 rounded-lg text-sm font-semibold text-white hover:bg-slate-800">Documents</NavLink>
              <NavLink to="/documents/new" onClick={() => setOpen(false)} className="block px-3 py-2 rounded-lg text-sm font-semibold text-white hover:bg-slate-800">Add Document</NavLink>
              <NavLink to="/reminders" onClick={() => setOpen(false)} className="block px-3 py-2 rounded-lg text-sm font-semibold text-white hover:bg-slate-800">Reminders ({unreadCount})</NavLink>
              <NavLink to="/trips" onClick={() => setOpen(false)} className="block px-3 py-2 rounded-lg text-sm font-semibold text-white hover:bg-slate-800">Travel History</NavLink>
              <NavLink to="/profile" onClick={() => setOpen(false)} className="block px-3 py-2 rounded-lg text-sm font-semibold text-white hover:bg-slate-800">Profile &amp; Support</NavLink>
            </>
          )}
          <NavLink to="/checklists" onClick={() => setOpen(false)} className="block px-3 py-2 rounded-lg text-sm font-semibold text-white hover:bg-slate-800">Destination Checklists</NavLink>
          {user?.role === 'admin' && (
            <NavLink to="/admin" onClick={() => setOpen(false)} className="block px-3 py-2 rounded-lg text-sm font-semibold text-white hover:bg-slate-800">Admin Panel</NavLink>
          )}
          <div className="pt-2 border-t border-slate-800">
            {user ? (
              <button type="button" onClick={handleLogout} className="w-full text-left px-3 py-2 rounded-lg text-sm font-semibold text-red-300 hover:bg-slate-800 cursor-pointer">
                Logout ({user.name})
              </button>
            ) : (
              <div className="flex gap-2">
                <Link to="/login" onClick={() => setOpen(false)} className="flex-1 text-center px-3 py-2 rounded-lg bg-slate-800 text-sm font-semibold text-white">Sign In</Link>
                <Link to="/register" onClick={() => setOpen(false)} className="flex-1 text-center px-3 py-2 rounded-lg bg-teal-500 text-sm font-bold text-slate-950">Register</Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
