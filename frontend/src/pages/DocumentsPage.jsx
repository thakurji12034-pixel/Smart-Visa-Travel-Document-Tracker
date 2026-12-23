import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { FileLock2, Download, Trash2, Edit3, Plus, History } from 'lucide-react';
import { docApi } from '../api/endpoints.js';
import { useToast } from '../context/ToastContext.jsx';
import { LoadingSkeleton, ErrorAlert, StatusBadge, EmptyState } from '../components/StateViews.jsx';

export default function DocumentsPage() {
  const { addToast } = useToast();
  const [typeFilter, setTypeFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [data, setData] = useState({ items: [], files: [], renewals: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await docApi.list({ type: typeFilter, status: statusFilter });
      setData(res);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load documents');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [typeFilter, statusFilter]);

  const handleDelete = async (type, id) => {
    try {
      await docApi.remove(type, id);
      addToast('Record removed cleanly', 'success');
      load();
    } catch (err) {
      addToast(err.response?.data?.message || 'Delete failed', 'error');
    }
  };

  const handleDownloadFile = async (f) => {
    try {
      const res = await docApi.downloadFile(f._id);
      const url = URL.createObjectURL(res.data);
      const a = document.createElement('a');
      a.href = url;
      a.download = f.originalFilename || f.title;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      addToast(err.response?.data?.message || 'Download forbidden or failed', 'error');
    }
  };

  const handleDeleteFile = async (id) => {
    try {
      await docApi.deleteFile(id);
      addToast('Supporting file deleted', 'success');
      load();
    } catch {
      addToast('Failed to delete file', 'error');
    }
  };

  if (loading) return <LoadingSkeleton />;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 w-full space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">Travel Documents Vault</h1>
          <p className="text-xs sm:text-sm text-slate-600">
            Sensitive passport &amp; visa numbers are encrypted with AES-256-GCM at rest and masked to the last 3 characters.
          </p>
        </div>
        <Link
          to="/documents/new"
          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-500 text-white text-sm font-bold"
        >
          <Plus className="w-4 h-4" /> Add / Upload Document
        </Link>
      </div>

      <ErrorAlert message={error} onRetry={load} />

      {/* Filters */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 flex flex-wrap gap-3 items-center justify-between">
        <div className="flex flex-wrap gap-2">
          {[
            ['all', 'All Types'],
            ['passport', 'Passports'],
            ['visa', 'Visas'],
            ['insurance', 'Insurance'],
            ['vaccination', 'Vaccinations'],
          ].map(([k, lbl]) => (
            <button
              key={k}
              type="button"
              onClick={() => setTypeFilter(k)}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                typeFilter === k ? 'bg-slate-950 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              {lbl}
            </button>
          ))}
        </div>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-semibold bg-white"
        >
          <option value="all">All Statuses</option>
          <option value="valid">Valid</option>
          <option value="expiring_soon">Expiring Soon (&lt;=90d)</option>
          <option value="expired">Expired</option>
        </select>
      </div>

      {!data.items.length ? (
        <EmptyState
          title="No matching documents found"
          subtitle="Try clearing filters or add a new passport, visa, insurance, or vaccination record."
        />
      ) : (
        <div className="grid md:grid-cols-2 gap-4">
          {data.items.map((doc) => {
            const title =
              doc.documentType === 'passport'
                ? `${doc.issuingCountryName} Passport`
                : doc.documentType === 'visa'
                ? `${doc.destinationName} — ${doc.visaType}`
                : doc.documentType === 'insurance'
                ? `${doc.provider} (${doc.coverageRegion})`
                : doc.vaccineType;
            const expiryText = doc.isLifelong
              ? 'Lifelong Validity (WHO IHR)'
              : (doc.expiryDate || doc.validUntil || '').slice(0, 10);

            return (
              <div key={doc._id} className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-teal-700">
                      {doc.documentType}
                    </span>
                    <h2 className="font-bold text-base text-slate-900">
                      {title}{' '}
                      {doc.isDemoSample && (
                        <span className="ml-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">
                          Sample entry (demo account)
                        </span>
                      )}
                    </h2>
                  </div>
                  <StatusBadge status={doc.status} />
                </div>

                <div className="grid grid-cols-2 gap-2 text-xs bg-slate-50 p-3 rounded-xl border border-slate-200">
                  <div>
                    <span className="text-slate-500 block">Masked ID / Cert</span>
                    <strong className="text-slate-900 font-mono">{doc.maskedNumber || 'N/A'}</strong>
                  </div>
                  <div>
                    <span className="text-slate-500 block">Expiry / Validity</span>
                    <strong className="text-slate-900">{expiryText}</strong>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-1">
                  <span className="text-xs text-slate-500">
                    {doc.daysRemaining === null
                      ? 'No expiry alerts needed'
                      : doc.daysRemaining < 0
                      ? `Expired ${Math.abs(doc.daysRemaining)} days ago`
                      : `${doc.daysRemaining} days left`}
                  </span>
                  <div className="flex gap-2">
                    <Link
                      to={`/documents/${doc.documentType}/${doc._id}/edit`}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold"
                    >
                      <Edit3 className="w-3.5 h-3.5" /> Edit / Renew
                    </Link>
                    <button
                      type="button"
                      onClick={() => handleDelete(doc.documentType, doc._id)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-red-50 hover:bg-red-100 text-red-700 text-xs font-bold cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Encrypted Supporting Files & Renewal Logs */}
      <div className="grid lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-3">
          <h2 className="font-bold text-slate-900 flex items-center gap-2 text-sm">
            <FileLock2 className="w-4 h-4 text-teal-600" /> Encrypted Supporting Files (&lt;=2 MB in MongoDB)
          </h2>
          {!data.files.length ? (
            <p className="text-xs text-slate-500">No supporting scans uploaded yet.</p>
          ) : (
            <div className="space-y-2">
              {data.files.map((f) => (
                <div key={f._id} className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-2 text-xs">
                  <div>
                    <div className="font-bold text-slate-900">{f.title}</div>
                    <div className="text-slate-500">{f.originalFilename} · {Math.round(f.sizeBytes / 1024)} KB</div>
                  </div>
                  <div className="flex gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleDownloadFile(f)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-teal-600 text-white font-bold cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" /> Download
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteFile(f._id)}
                      className="p-1.5 rounded-lg bg-red-50 text-red-700 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-3">
          <h2 className="font-bold text-slate-900 flex items-center gap-2 text-sm">
            <History className="w-4 h-4 text-blue-800" /> Renewal Log History
          </h2>
          {!data.renewals.length ? (
            <p className="text-xs text-slate-500">Document renewals recorded via Edit / Renew appear here.</p>
          ) : (
            <div className="space-y-2">
              {data.renewals.map((r) => (
                <div key={r._id} className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs">
                  <div className="font-bold text-slate-900">{r.documentTitle}</div>
                  <div className="text-slate-600">
                    New expiry: <strong>{r.newExpiryDate?.slice(0, 10)}</strong> · {r.note}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
