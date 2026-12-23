import { useEffect, useState } from 'react';
import { Globe, Search, Download, ExternalLink, CheckSquare } from 'lucide-react';
import { destinationApi } from '../api/endpoints.js';
import { useToast } from '../context/ToastContext.jsx';
import { LoadingSkeleton, ErrorAlert } from '../components/StateViews.jsx';

export default function ChecklistsPage() {
  const { addToast } = useToast();
  const [destinations, setDestinations] = useState([]);
  const [selected, setSelected] = useState(null);
  const [search, setSearch] = useState('');
  const [region, setRegion] = useState('All');
  const [checkedMap, setCheckedMap] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('smartvisa_checked_items') || '{}');
    } catch {
      return {};
    }
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await destinationApi.list({ search, region });
      setDestinations(res.destinations || []);
      if (!selected && res.destinations?.length) setSelected(res.destinations[0]);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load verified destinations');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [region]);

  const toggleItem = (code, idx) => {
    const key = `${code}:${idx}`;
    const next = { ...checkedMap, [key]: !checkedMap[key] };
    setCheckedMap(next);
    localStorage.setItem('smartvisa_checked_items', JSON.stringify(next));
  };

  const handleDownloadPdf = async (dest) => {
    try {
      const res = await destinationApi.downloadPdf(dest.countryCode);
      const url = URL.createObjectURL(res.data);
      const a = document.createElement('a');
      a.href = url;
      a.download = `Checklist_${dest.countryCode}.pdf`;
      a.click();
      URL.revokeObjectURL(url);
      addToast(`Downloaded checklist PDF for ${dest.countryName}`, 'success');
    } catch {
      addToast('PDF download failed', 'error');
    }
  };

  if (loading && !destinations.length) return <LoadingSkeleton />;

  const regions = ['All', 'Europe (Schengen)', 'Europe (Non-Schengen)', 'North America', 'Southeast Asia', 'East Asia', 'South Asia', 'Middle East', 'Oceania', 'Africa'];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 w-full space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900">Verified Destination Compliance Checklists</h1>
        <p className="text-xs sm:text-sm text-slate-600">
          35 popular global destinations researched directly from GOV.UK Foreign Travel Advice, European Commission Schengen rules, India e-Visa, and WHO guidelines.
        </p>
      </div>

      <ErrorAlert message={error} onRetry={load} />

      <div className="bg-white p-4 rounded-2xl border border-slate-200 flex flex-col sm:flex-row gap-3">
        <div className="flex items-center gap-2 flex-1 px-3 py-1.5 bg-slate-50 rounded-xl border border-slate-200">
          <Search className="w-4 h-4 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && load()}
            placeholder="Search country (e.g. France, Thailand, UAE, Japan)..."
            className="w-full text-sm bg-transparent outline-none"
          />
        </div>
        <select value={region} onChange={(e) => setRegion(e.target.value)} className="px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white">
          {regions.map((r) => <option key={r} value={r}>{r}</option>)}
        </select>
        <button type="button" onClick={load} className="px-4 py-2 rounded-xl bg-slate-950 text-white text-sm font-bold cursor-pointer">
          Filter
        </button>
      </div>

      <div className="grid lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 space-y-2 max-h-[600px] overflow-y-auto pr-1">
          {destinations.map((d) => (
            <button
              key={d.countryCode}
              type="button"
              onClick={() => setSelected(d)}
              className={`w-full text-left p-4 rounded-2xl border transition cursor-pointer ${
                selected?.countryCode === d.countryCode
                  ? 'bg-slate-950 text-white border-teal-500 shadow-md'
                  : 'bg-white text-slate-900 border-slate-200 hover:border-teal-400'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="font-bold text-sm">{d.countryName} ({d.countryCode})</span>
                <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                  d.isSchengen ? 'bg-blue-500/20 text-blue-300 border border-blue-400/40' : 'bg-teal-500/20 text-teal-600'
                }`}>
                  {d.isSchengen ? 'Schengen 90/180' : d.region}
                </span>
              </div>
              <p className={`text-xs mt-1 ${selected?.countryCode === d.countryCode ? 'text-slate-300' : 'text-slate-500'}`}>
                Min Passport Validity: {d.minPassportValidityMonths > 0 ? `${d.minPassportValidityMonths} mo (${d.minPassportValidityRuleType.replace(/_/g, ' ')})` : 'Duration of stay'}
              </p>
            </button>
          ))}
        </div>

        <div className="lg:col-span-7">
          {selected && (
            <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm space-y-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <Globe className="w-5 h-5 text-teal-600" />
                    <h2 className="text-xl font-extrabold text-slate-900">{selected.countryName}</h2>
                  </div>
                  <p className="text-xs text-slate-500 mt-0.5">{selected.region}</p>
                </div>
                <button
                  type="button"
                  onClick={() => handleDownloadPdf(selected)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-500 text-white text-xs font-bold cursor-pointer"
                >
                  <Download className="w-4 h-4" /> Download Checklist PDF
                </button>
              </div>

              <div className="grid sm:grid-cols-2 gap-3 text-xs bg-slate-50 p-4 rounded-2xl border border-slate-200">
                <div>
                  <span className="text-slate-500 block">Passport Validity Rule</span>
                  <strong className="text-slate-900">
                    {selected.minPassportValidityMonths > 0
                      ? `${selected.minPassportValidityMonths} month(s) (${selected.minPassportValidityRuleType.replace(/_/g, ' ')})`
                      : 'Valid for full duration of stay'}
                  </strong>
                </div>
                <div>
                  <span className="text-slate-500 block">Blank Pages &amp; Stay Limit</span>
                  <strong className="text-slate-900">{selected.blankPagesRequired} blank page(s) · Max {selected.maxStayDays}d / {selected.stayWindowDays}d</strong>
                </div>
                <div className="sm:col-span-2">
                  <span className="text-slate-500 block">Visa Overview</span>
                  <span className="text-slate-800">{selected.visaRequirementSummary}</span>
                </div>
                <div className="sm:col-span-2">
                  <span className="text-slate-500 block">Yellow Fever (WHO / ICVP Rule)</span>
                  <span className="text-slate-800">{selected.yellowFeverRule}</span>
                </div>
              </div>

              <div className="space-y-2.5">
                <h3 className="font-bold text-sm text-slate-900 flex items-center gap-1.5">
                  <CheckSquare className="w-4 h-4 text-teal-600" /> Interactive Travel Document Checklist
                </h3>
                {(selected.checklistItems || []).map((item, idx) => {
                  const checked = Boolean(checkedMap[`${selected.countryCode}:${idx}`]);
                  return (
                    <label
                      key={idx}
                      className={`flex items-start gap-2.5 p-3 rounded-xl border text-xs cursor-pointer ${
                        checked ? 'bg-emerald-50 border-emerald-300 text-emerald-950 line-through' : 'bg-white border-slate-200 text-slate-800'
                      }`}
                    >
                      <input type="checkbox" checked={checked} onChange={() => toggleItem(selected.countryCode, idx)} className="mt-0.5" />
                      <span>{item}</span>
                    </label>
                  );
                })}
              </div>

              <div className="pt-3 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
                <span>Source: <strong>{selected.sourceName}</strong> (Verified {selected.lastVerifiedDate})</span>
                <a
                  href={selected.sourceUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 font-bold text-teal-700 hover:underline"
                >
                  Official Source <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
