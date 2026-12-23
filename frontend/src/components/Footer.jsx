import { Link } from 'react-router-dom';
import { ShieldCheck } from 'lucide-react';

export default function Footer() {
  return (
    <footer className="bg-slate-950 text-slate-300 border-t border-slate-800 mt-auto">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 flex flex-col sm:flex-row justify-between gap-4 text-xs">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2 font-bold text-white text-sm">
            <ShieldCheck className="w-4 h-4 text-teal-400" />
            Smart Visa &amp; Travel Document Tracker
          </div>
          <p className="text-slate-400 max-w-md">
            Passport &amp; visa numbers encrypted at rest with AES-256-GCM. Destination rules cite official government &amp; WHO portals — always confirm before departure.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-4 text-slate-400">
          <Link to="/checklists" className="hover:text-teal-300">Destination Checklists</Link>
          <Link to="/privacy" className="hover:text-teal-300">Privacy Notice</Link>
          <Link to="/admin/login" className="hover:text-teal-300">Admin Portal</Link>
        </div>
      </div>
    </footer>
  );
}
