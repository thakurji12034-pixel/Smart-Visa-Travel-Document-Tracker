import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ShieldAlert, Upload, Save } from 'lucide-react';
import { docApi } from '../api/endpoints.js';
import { useToast } from '../context/ToastContext.jsx';

export default function DocumentFormPage() {
  const { type: editType, id: editId } = useParams();
  const isEdit = Boolean(editType && editId);
  const navigate = useNavigate();
  const { addToast } = useToast();

  const [docType, setDocType] = useState(editType || 'passport');
  const [form, setForm] = useState({
    label: 'Primary Passport',
    passportNumber: '',
    issuingCountryCode: 'IN',
    issuingCountryName: 'India',
    issueDate: '',
    expiryDate: '',
    blankPagesRemaining: 12,
    visaId: '',
    destinationCode: 'FR',
    destinationName: 'France',
    isSchengen: true,
    visaType: 'Tourist Type C',
    entryType: 'multiple',
    validFrom: '',
    validUntil: '',
    maxStayDays: 90,
    provider: '',
    policyNumber: '',
    coverageRegion: 'Worldwide',
    medicalCoverageUsd: 50000,
    vaccineType: 'Yellow Fever (ICVP)',
    certificateCode: '',
    administeredDate: '',
    isLifelong: true,
    issuingCenter: '',
    notes: '',
    isRenewal: false,
    renewalNote: '',
  });

  const [fileTitle, setFileTitle] = useState('');
  const [fileObj, setFileObj] = useState(null);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    if (!isEdit) return;
    docApi.list({ type: editType }).then((res) => {
      const found = (res.items || []).find((x) => x._id === editId);
      if (found) {
        setForm((f) => ({
          ...f,
          ...found,
          passportNumber: found.maskedNumber || '',
          visaId: found.maskedNumber || '',
          policyNumber: found.maskedNumber || '',
          issueDate: found.issueDate?.slice(0, 10) || '',
          expiryDate: found.expiryDate?.slice(0, 10) || '',
          validFrom: found.validFrom?.slice(0, 10) || '',
          validUntil: found.validUntil?.slice(0, 10) || '',
          administeredDate: found.administeredDate?.slice(0, 10) || '',
        }));
      }
    });
  }, [isEdit, editType, editId]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (docType === 'passport') {
        const p = {
          label: form.label,
          passportNumber: form.passportNumber,
          issuingCountryCode: form.issuingCountryCode,
          issuingCountryName: form.issuingCountryName,
          issueDate: form.issueDate,
          expiryDate: form.expiryDate,
          blankPagesRemaining: Number(form.blankPagesRemaining),
          notes: form.notes,
          isRenewal: form.isRenewal,
          renewalNote: form.renewalNote,
        };
        if (isEdit) await docApi.updatePassport(editId, p);
        else await docApi.createPassport(p);
      } else if (docType === 'visa') {
        const v = {
          visaId: form.visaId,
          destinationCode: form.destinationCode,
          destinationName: form.destinationName,
          isSchengen: Boolean(form.isSchengen),
          visaType: form.visaType,
          entryType: form.entryType,
          validFrom: form.validFrom,
          validUntil: form.validUntil,
          maxStayDays: Number(form.maxStayDays),
          notes: form.notes,
          isRenewal: form.isRenewal,
          renewalNote: form.renewalNote,
        };
        if (isEdit) await docApi.updateVisa(editId, v);
        else await docApi.createVisa(v);
      } else if (docType === 'insurance') {
        const ins = {
          provider: form.provider,
          policyNumber: form.policyNumber,
          coverageRegion: form.coverageRegion,
          validFrom: form.validFrom,
          validUntil: form.validUntil,
          medicalCoverageUsd: Number(form.medicalCoverageUsd),
          notes: form.notes,
          isRenewal: form.isRenewal,
          renewalNote: form.renewalNote,
        };
        if (isEdit) await docApi.updateInsurance(editId, ins);
        else await docApi.createInsurance(ins);
      } else {
        const vac = {
          vaccineType: form.vaccineType,
          certificateCode: form.certificateCode,
          administeredDate: form.administeredDate,
          validUntil: form.isLifelong ? null : form.validUntil || null,
          isLifelong: Boolean(form.isLifelong),
          issuingCenter: form.issuingCenter,
          notes: form.notes,
        };
        if (isEdit) await docApi.updateVaccination(editId, vac);
        else await docApi.createVaccination(vac);
      }
      addToast(isEdit ? 'Document updated cleanly!' : 'Encrypted document added!', 'success');
      navigate('/documents');
    } catch (err) {
      addToast(err.response?.data?.message || 'Save failed', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleFileUpload = async (e) => {
    e.preventDefault();
    if (!fileObj || !fileTitle.trim()) {
      addToast('File title and PDF/JPG/PNG file required', 'error');
      return;
    }
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append('title', fileTitle.trim());
      fd.append('refType', docType);
      if (isEdit) fd.append('refId', editId);
      fd.append('file', fileObj);
      await docApi.uploadFile(fd);
      addToast('Supporting file encrypted & stored in MongoDB!', 'success');
      setFileTitle('');
      setFileObj(null);
      navigate('/documents');
    } catch (err) {
      addToast(err.response?.data?.message || 'File upload failed', 'error');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8 w-full space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900">
          {isEdit ? `Edit / Renew ${docType.toUpperCase()}` : 'Add Travel Document or Upload Scan'}
        </h1>
        <p className="text-xs sm:text-sm text-slate-600 mt-1">
          Keep your compliance dates up to date to receive automated email and in-app reminders.
        </p>
      </div>

      {/* Mandatory Privacy Reminder per Data Rules */}
      <div className="p-4 rounded-2xl bg-blue-50 border border-blue-200 text-blue-950 text-xs flex items-start gap-2.5">
        <ShieldAlert className="w-5 h-5 text-blue-700 shrink-0 mt-0.5" />
        <div>
          <strong>Data Minimization Reminder:</strong> Please enter only information you are comfortable storing.
          Passport numbers, visa IDs, policy numbers, and uploaded scans (max 2 MB) are encrypted at rest with AES-256-GCM and masked to the last 3 characters in the interface.
        </div>
      </div>

      {!isEdit && (
        <div className="flex flex-wrap gap-2">
          {[
            ['passport', 'Passport'],
            ['visa', 'Visa'],
            ['insurance', 'Travel Insurance'],
            ['vaccination', 'Vaccination'],
          ].map(([k, lbl]) => (
            <button
              key={k}
              type="button"
              onClick={() => setDocType(k)}
              className={`px-4 py-2 rounded-xl text-xs font-bold cursor-pointer ${
                docType === k ? 'bg-slate-950 text-white' : 'bg-white border border-slate-200 text-slate-700'
              }`}
            >
              {lbl}
            </button>
          ))}
        </div>
      )}

      <form onSubmit={handleSubmit} className="bg-white p-6 rounded-2xl border border-slate-200 space-y-4">
        {docType === 'passport' && (
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Passport Number</label>
              <input type="text" required value={form.passportNumber} onChange={(e) => setForm({ ...form, passportNumber: e.target.value })} placeholder="Encrypted at rest" className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Issuing Country Name</label>
              <input type="text" required value={form.issuingCountryName} onChange={(e) => setForm({ ...form, issuingCountryName: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Issuing Country Code (ISO)</label>
              <input type="text" required maxLength={3} value={form.issuingCountryCode} onChange={(e) => setForm({ ...form, issuingCountryCode: e.target.value.toUpperCase() })} className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Blank Pages Remaining</label>
              <input type="number" min={0} max={100} value={form.blankPagesRemaining} onChange={(e) => setForm({ ...form, blankPagesRemaining: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Issue Date</label>
              <input type="date" required value={form.issueDate} onChange={(e) => setForm({ ...form, issueDate: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Expiry Date</label>
              <input type="date" required value={form.expiryDate} onChange={(e) => setForm({ ...form, expiryDate: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm" />
            </div>
          </div>
        )}

        {docType === 'visa' && (
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Visa ID / Sticker Reference</label>
              <input type="text" required value={form.visaId} onChange={(e) => setForm({ ...form, visaId: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Destination Country Name</label>
              <input type="text" required value={form.destinationName} onChange={(e) => setForm({ ...form, destinationName: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Country ISO Code</label>
              <input type="text" required maxLength={3} value={form.destinationCode} onChange={(e) => setForm({ ...form, destinationCode: e.target.value.toUpperCase() })} className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Visa Category / Type</label>
              <input type="text" required value={form.visaType} onChange={(e) => setForm({ ...form, visaType: e.target.value })} placeholder="Tourist / Business / Student" className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Entry Type</label>
              <select value={form.entryType} onChange={(e) => setForm({ ...form, entryType: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white">
                <option value="multiple">Multiple Entry</option>
                <option value="single">Single Entry</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Max Stay Days Permitted</label>
              <input type="number" min={1} max={3650} value={form.maxStayDays} onChange={(e) => setForm({ ...form, maxStayDays: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Valid From</label>
              <input type="date" required value={form.validFrom} onChange={(e) => setForm({ ...form, validFrom: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Valid Until</label>
              <input type="date" required value={form.validUntil} onChange={(e) => setForm({ ...form, validUntil: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm" />
            </div>
            <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 sm:col-span-2">
              <input type="checkbox" checked={Boolean(form.isSchengen)} onChange={(e) => setForm({ ...form, isSchengen: e.target.checked })} />
              Schengen Area Visa (subject to 90/180 rolling day limit)
            </label>
          </div>
        )}

        {docType === 'insurance' && (
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Insurance Provider</label>
              <input type="text" required value={form.provider} onChange={(e) => setForm({ ...form, provider: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Policy Number</label>
              <input type="text" required value={form.policyNumber} onChange={(e) => setForm({ ...form, policyNumber: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Coverage Region</label>
              <input type="text" required value={form.coverageRegion} onChange={(e) => setForm({ ...form, coverageRegion: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Medical Cover (USD)</label>
              <input type="number" min={0} value={form.medicalCoverageUsd} onChange={(e) => setForm({ ...form, medicalCoverageUsd: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Valid From</label>
              <input type="date" required value={form.validFrom} onChange={(e) => setForm({ ...form, validFrom: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Valid Until</label>
              <input type="date" required value={form.validUntil} onChange={(e) => setForm({ ...form, validUntil: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm" />
            </div>
          </div>
        )}

        {docType === 'vaccination' && (
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Vaccine Type</label>
              <input type="text" required value={form.vaccineType} onChange={(e) => setForm({ ...form, vaccineType: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">ICVP / Certificate Code</label>
              <input type="text" value={form.certificateCode} onChange={(e) => setForm({ ...form, certificateCode: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Administered Date</label>
              <input type="date" required value={form.administeredDate} onChange={(e) => setForm({ ...form, administeredDate: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Expiry Date (unless lifelong)</label>
              <input type="date" disabled={form.isLifelong} value={form.isLifelong ? '' : form.validUntil} onChange={(e) => setForm({ ...form, validUntil: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm disabled:bg-slate-100" />
            </div>
            <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 sm:col-span-2">
              <input type="checkbox" checked={Boolean(form.isLifelong)} onChange={(e) => setForm({ ...form, isLifelong: e.target.checked })} />
              Lifelong WHO IHR Validity (e.g. Yellow Fever ICVP)
            </label>
          </div>
        )}

        {isEdit && docType !== 'vaccination' && (
          <div className="p-4 rounded-xl bg-teal-50 border border-teal-200 space-y-2">
            <label className="flex items-center gap-2 text-xs font-bold text-teal-950">
              <input type="checkbox" checked={form.isRenewal} onChange={(e) => setForm({ ...form, isRenewal: e.target.checked })} />
              Log this update as a Document Renewal
            </label>
            {form.isRenewal && (
              <input
                type="text"
                placeholder="Renewal note (e.g. Renewed at Passport Seva Kendra)"
                value={form.renewalNote}
                onChange={(e) => setForm({ ...form, renewalNote: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-teal-300 text-xs bg-white"
              />
            )}
          </div>
        )}

        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-slate-950 hover:bg-blue-950 text-white font-bold text-sm cursor-pointer disabled:opacity-50"
        >
          <Save className="w-4 h-4" /> {saving ? 'Encrypting & Saving...' : isEdit ? 'Save Updates' : 'Save Encrypted Record'}
        </button>
      </form>

      {/* Supporting Document Upload Form */}
      <form onSubmit={handleFileUpload} className="bg-white p-6 rounded-2xl border border-slate-200 space-y-3">
        <h2 className="font-bold text-base text-slate-900 flex items-center gap-2">
          <Upload className="w-4 h-4 text-teal-600" /> Upload Encrypted Supporting File (PDF / JPG / PNG, max 2 MB)
        </h2>
        <div className="grid sm:grid-cols-2 gap-3">
          <input
            type="text"
            value={fileTitle}
            onChange={(e) => setFileTitle(e.target.value)}
            placeholder="Scan title (e.g. Visa Sticker Scan)"
            className="px-3 py-2 rounded-xl border border-slate-300 text-sm"
          />
          <input
            type="file"
            accept=".pdf,.jpg,.jpeg,.png"
            onChange={(e) => setFileObj(e.target.files?.[0] || null)}
            className="text-xs file:mr-3 file:py-2 file:px-3 file:rounded-lg file:border-0 file:bg-slate-900 file:text-white"
          />
        </div>
        <button
          type="submit"
          disabled={uploading}
          className="px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-500 text-white font-bold text-xs cursor-pointer disabled:opacity-50"
        >
          {uploading ? 'Encrypting File...' : 'Upload Encrypted Scan'}
        </button>
      </form>
    </div>
  );
}
