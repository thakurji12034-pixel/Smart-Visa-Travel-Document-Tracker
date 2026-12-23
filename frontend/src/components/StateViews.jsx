import { AlertCircle, RefreshCw, Shield } from 'lucide-react';

export function LoadingSkeleton({ rows = 3 }) {
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 w-full space-y-4 animate-pulse">
      <div className="h-8 bg-slate-200 rounded-xl w-1/3" />
      <div className="grid sm:grid-cols-3 gap-4">
        {Array.from({ length: rows }).map((_, i) => (
          <div key={i} className="h-32 bg-slate-200 rounded-2xl" />
        ))}
      </div>
    </div>
  );
}

export function ErrorAlert({ message, onRetry }) {
  if (!message) return null;
  return (
    <div className="p-4 rounded-2xl bg-red-50 border border-red-200 text-red-900 text-sm flex flex-wrap items-center justify-between gap-3">
      <div className="flex items-center gap-2">
        <AlertCircle className="w-5 h-5 text-red-600 shrink-0" />
        <span>{message}</span>
      </div>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-red-600 text-white text-xs font-bold cursor-pointer"
        >
          <RefreshCw className="w-3.5 h-3.5" /> Retry
        </button>
      )}
    </div>
  );
}

export function EmptyState({ title, subtitle, action }) {
  return (
    <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-8 text-center space-y-2">
      <Shield className="w-8 h-8 text-teal-600 mx-auto opacity-80" />
      <h3 className="font-bold text-slate-900">{title}</h3>
      <p className="text-xs text-slate-500 max-w-md mx-auto">{subtitle}</p>
      {action && <div className="pt-2">{action}</div>}
    </div>
  );
}

export function StatusBadge({ status }) {
  const styles = {
    valid: 'bg-emerald-100 text-emerald-900 border-emerald-300',
    expiring_soon: 'bg-amber-100 text-amber-900 border-amber-300',
    expired: 'bg-red-100 text-red-900 border-red-300',
  };
  const labels = {
    valid: 'VALID',
    expiring_soon: 'EXPIRING SOON',
    expired: 'EXPIRED',
  };
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${styles[status] || styles.valid}`}>
      {labels[status] || status}
    </span>
  );
}
