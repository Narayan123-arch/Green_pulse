import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  LogOut, Camera, Upload, Leaf, Sparkles, MapPin, Clock,
  AlertCircle, X, CheckCircle2, Image as ImageIcon, Filter,
  BarChart2, RefreshCw, Eye, TrendingUp, Award, FileText
} from 'lucide-react';
import { getMyReports, submitReport } from '../services/api';
import type { WasteReport } from '../services/api';
import CitizenMap from './Map/CitizenMap';

interface CitizenDashboardProps {
  onSignOut?: () => void;
}

type TabType = 'report' | 'my-reports';
type FilterType = 'all' | 'reported' | 'acknowledged' | 'in_progress' | 'resolved';

const STATUS_STYLES: Record<string, { badge: string; dot: string; label: string }> = {
  resolved:     { badge: 'bg-emerald-50 border-emerald-200 text-emerald-700', dot: 'bg-emerald-500', label: 'Resolved' },
  in_progress:  { badge: 'bg-blue-50 border-blue-200 text-blue-700',         dot: 'bg-blue-500',    label: 'In Progress' },
  acknowledged: { badge: 'bg-amber-50 border-amber-200 text-amber-700',      dot: 'bg-amber-500',   label: 'Acknowledged' },
  reported:     { badge: 'bg-red-50 border-red-200 text-red-700',            dot: 'bg-red-500',     label: 'Reported' },
};

const WASTE_EMOJI: Record<string, string> = {
  PLASTIC: '🧴', PAPER: '📄', CARDBOARD: '📦',
  METAL: '🔩', BIODEGRADABLE: '🌿', GLASS: '🍶', UNKNOWN: '🗑️',
};

export function CitizenDashboard({ onSignOut }: CitizenDashboardProps) {
  const [activeTab, setActiveTab]           = useState<TabType>('report');
  const [reports, setReports]               = useState<WasteReport[]>([]);
  const [loadingReports, setLoadingReports] = useState(true);
  const [fetchError, setFetchError]         = useState<string | null>(null);
  const [filter, setFilter]                 = useState<FilterType>('all');

  // Upload
  const [photoFile, setPhotoFile]       = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [locationDetails, setLocationDetails] = useState('');
  const fileInputRef   = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);

  // Location
  const [latitude, setLatitude]       = useState<number | null>(null);
  const [longitude, setLongitude]     = useState<number | null>(null);
  const [locationError, setLocationError] = useState<string | null>(null);

  // Submit
  const [isSubmitting, setIsSubmitting]   = useState(false);
  const [submitError, setSubmitError]     = useState<string | null>(null);
  const [submitSuccess, setSubmitSuccess] = useState<string | null>(null);

  // Lightbox
  const [lightboxUrl, setLightboxUrl] = useState<string | null>(null);

  const fetchReports = useCallback(async () => {
    setLoadingReports(true);
    setFetchError(null);
    try {
      const res = await getMyReports();
      setReports(res.reports || []);
    } catch (err: any) {
      setFetchError(err.message || 'Failed to fetch reports.');
    } finally {
      setLoadingReports(false);
    }
  }, []);

  const detectLocation = useCallback(() => {
    setLocationError(null);
    if (!navigator.geolocation) {
      setLocationError('Geolocation not supported.');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => { setLatitude(pos.coords.latitude); setLongitude(pos.coords.longitude); },
      () => {
        setLocationError('GPS unavailable. Defaulting to Kathmandu.');
        setLatitude(27.7172); setLongitude(85.3240);
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  }, []);

  useEffect(() => { fetchReports(); detectLocation(); }, [fetchReports, detectLocation]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setPhotoFile(file);
      setPhotoPreview(URL.createObjectURL(file));
      detectLocation();
    }
  };

  const clearPhoto = () => {
    setPhotoFile(null);
    if (photoPreview) URL.revokeObjectURL(photoPreview);
    setPhotoPreview(null);
    if (fileInputRef.current)   fileInputRef.current.value   = '';
    if (cameraInputRef.current) cameraInputRef.current.value = '';
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);
    setSubmitSuccess(null);
    if (!photoFile)                    return setSubmitError('Please select or capture a photo first.');
    if (latitude === null || longitude === null) return setSubmitError('GPS coordinates required. Allow location access.');
    setIsSubmitting(true);
    try {
      const res = await submitReport(photoFile, latitude, longitude, locationDetails);
      setSubmitSuccess(`Report #${res.report_id} submitted! AI detected: ${res.waste_type ?? 'Analyzing…'}`);
      setLocationDetails('');
      clearPhoto();
      await fetchReports();
      setTimeout(() => { setActiveTab('my-reports'); setSubmitSuccess(null); }, 2500);
    } catch (err: any) {
      setSubmitError(err.message || 'Submission failed. Try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Stats
  const stats = {
    total:       reports.length,
    resolved:    reports.filter(r => r.status === 'resolved').length,
    inProgress:  reports.filter(r => r.status === 'in_progress' || r.status === 'acknowledged').length,
    pending:     reports.filter(r => r.status === 'reported').length,
  };

  const filteredReports = filter === 'all' ? reports : reports.filter(r => r.status === filter);

  return (
    <div className="min-h-screen bg-[#F0FDF8] font-sans antialiased text-gray-900">

      {/* ── LIGHTBOX ── */}
      {lightboxUrl && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
          onClick={() => setLightboxUrl(null)}
        >
          <div className="relative max-w-3xl w-full" onClick={e => e.stopPropagation()}>
            <img src={lightboxUrl} alt="Report" className="w-full max-h-[80vh] object-contain rounded-2xl shadow-2xl" />
            <button
              onClick={() => setLightboxUrl(null)}
              className="absolute top-3 right-3 p-2 bg-black/60 hover:bg-black text-white rounded-full transition-colors cursor-pointer"
            ><X className="w-5 h-5" /></button>
          </div>
        </div>
      )}

      {/* ── HEADER ── */}
      <header className="bg-white border-b border-gray-100 px-6 lg:px-16 py-4 flex items-center justify-between sticky top-0 z-20 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-gradient-to-br from-emerald-400 to-emerald-600 rounded-xl flex items-center justify-center shadow-md shadow-emerald-500/25">
            <Leaf className="w-5 h-5 text-white" />
          </div>
          <div>
            <h1 className="text-base font-extrabold text-gray-900 tracking-tight leading-none">Safa City</h1>
            <span className="text-xs text-emerald-600 font-semibold">Citizen Portal</span>
          </div>
        </div>
        <button
          onClick={onSignOut}
          className="flex items-center gap-2 px-3 py-1.5 rounded-xl text-sm font-semibold text-gray-500 hover:text-red-600 hover:bg-red-50 border border-transparent hover:border-red-100 transition-all cursor-pointer"
        >
          <LogOut className="w-4 h-4" /> Sign Out
        </button>
      </header>

      {/* ── TABS ── */}
      <div className="bg-white border-b border-gray-100 px-6 lg:px-16">
        <div className="max-w-3xl mx-auto flex gap-8">
          {([['report', 'Report Waste'], ['my-reports', `My Reports (${reports.length})`]] as [TabType, string][]).map(([tab, label]) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`py-3.5 text-sm font-bold tracking-tight relative transition-colors cursor-pointer ${
                activeTab === tab ? 'text-emerald-600' : 'text-gray-400 hover:text-gray-600'
              }`}
            >
              {label}
              {activeTab === tab && <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-emerald-500 rounded-full" />}
            </button>
          ))}
        </div>
      </div>

      {/* ── HIDDEN INPUTS ── */}
      <input type="file" accept="image/*" ref={fileInputRef} onChange={handleFileChange} className="hidden" />
      <input type="file" accept="image/*" capture="environment" ref={cameraInputRef} onChange={handleFileChange} className="hidden" />

      <main className="max-w-3xl mx-auto px-6 py-8 flex flex-col gap-6">

        {/* ══════════════════ REPORT TAB ══════════════════ */}
        {activeTab === 'report' && (
          <div className="bg-white border border-gray-100 rounded-2xl p-6 shadow-sm">
            <h2 className="text-base font-extrabold text-gray-900 mb-6 flex items-center gap-2">
              <Camera className="w-4 h-4 text-emerald-500" /> Report Waste
            </h2>

            {submitSuccess && (
              <div className="mb-5 p-4 bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold rounded-xl flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" /> {submitSuccess}
              </div>
            )}
            {submitError && (
              <div className="mb-5 p-4 bg-red-50 border border-red-200 text-red-800 text-xs font-semibold rounded-xl flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-red-500 shrink-0" /> {submitError}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-5">
              {/* Photo upload area */}
              {!photoPreview ? (
                <div className="grid grid-cols-2 gap-4">
                  <button type="button" onClick={() => cameraInputRef.current?.click()}
                    className="border-2 border-dashed border-emerald-200 hover:border-emerald-400 rounded-xl py-10 flex flex-col items-center gap-2.5 bg-emerald-50/30 hover:bg-emerald-50/60 transition-all cursor-pointer group">
                    <div className="w-11 h-11 bg-white shadow border border-emerald-100 rounded-xl flex items-center justify-center text-emerald-400 group-hover:text-emerald-600 transition-colors">
                      <Camera className="w-5 h-5" />
                    </div>
                    <span className="text-xs font-bold text-gray-700">Take Photo</span>
                    <span className="text-[10px] text-gray-400">Use your camera</span>
                  </button>
                  <button type="button" onClick={() => fileInputRef.current?.click()}
                    className="border-2 border-dashed border-emerald-200 hover:border-emerald-400 rounded-xl py-10 flex flex-col items-center gap-2.5 bg-emerald-50/30 hover:bg-emerald-50/60 transition-all cursor-pointer group">
                    <div className="w-11 h-11 bg-white shadow border border-emerald-100 rounded-xl flex items-center justify-center text-emerald-400 group-hover:text-emerald-600 transition-colors">
                      <Upload className="w-5 h-5" />
                    </div>
                    <span className="text-xs font-bold text-gray-700">Upload Photo</span>
                    <span className="text-[10px] text-gray-400">From your gallery</span>
                  </button>
                </div>
              ) : (
                <div className="relative rounded-xl overflow-hidden border border-gray-200 bg-gray-50 group">
                  <img src={photoPreview} alt="Preview" className="w-full h-64 object-cover" />
                  <div className="absolute inset-0 bg-black/20 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-3">
                    <button type="button" onClick={() => fileInputRef.current?.click()}
                      className="px-3 py-1.5 bg-white/90 text-gray-800 text-xs font-bold rounded-lg cursor-pointer hover:bg-white transition-colors">
                      Change Photo
                    </button>
                  </div>
                  <button type="button" onClick={clearPhoto}
                    className="absolute top-3 right-3 p-1.5 bg-gray-900/75 hover:bg-gray-900 text-white rounded-full transition-colors cursor-pointer">
                    <X className="w-4 h-4" />
                  </button>
                  <div className="absolute bottom-3 left-3 bg-black/60 text-white text-[10px] font-semibold px-2 py-1 rounded-lg flex items-center gap-1">
                    <ImageIcon className="w-3 h-3" /> {photoFile?.name}
                  </div>
                </div>
              )}

              {/* GPS row */}
              <div className="bg-gray-50 border border-gray-100 rounded-xl p-3.5 flex justify-between items-center">
                <div className="flex items-center gap-2 text-xs text-gray-600">
                  <MapPin className="w-4 h-4 text-emerald-500 shrink-0" />
                  {latitude !== null && longitude !== null ? (
                    <span className="font-semibold">GPS: {latitude.toFixed(5)}, {longitude.toFixed(5)}</span>
                  ) : (
                    <span className="font-semibold text-amber-600 animate-pulse">Detecting location…</span>
                  )}
                </div>
                <button type="button" onClick={detectLocation}
                  className="text-[10px] font-bold text-emerald-600 hover:underline flex items-center gap-1 cursor-pointer">
                  <RefreshCw className="w-3 h-3" /> Refresh
                </button>
              </div>
              {locationError && <p className="text-[10px] text-amber-600 font-medium -mt-2">⚠️ {locationError}</p>}

              {/* Description */}
              <div>
                <label className="text-xs font-bold text-gray-700 block mb-1.5">Location Details <span className="text-gray-400 font-normal">(optional)</span></label>
                <input
                  type="text" value={locationDetails}
                  onChange={e => setLocationDetails(e.target.value)}
                  placeholder="e.g., Behind the park bench, near the blue dumpster…"
                  className="w-full px-3.5 py-2.5 text-xs bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 font-medium text-gray-800 placeholder:text-gray-400 transition-all"
                />
              </div>

              <button type="submit" disabled={isSubmitting}
                className="w-full py-3 bg-gradient-to-r from-emerald-500 to-emerald-600 disabled:opacity-50 hover:from-emerald-600 hover:to-emerald-700 text-white font-bold text-sm rounded-xl transition-all flex items-center justify-center gap-2 shadow-lg shadow-emerald-500/20 active:scale-[0.99] cursor-pointer">
                <Sparkles className={`w-4 h-4 ${isSubmitting ? 'animate-spin' : ''}`} />
                {isSubmitting ? 'Uploading & Analyzing…' : 'Submit Report'}
              </button>
            </form>

            {/* How it works */}
            <div className="mt-6 pt-6 border-t border-gray-50">
              <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-4">How it works</p>
              <ol className="space-y-3">
                {[
                  'Take or upload a photo of the waste',
                  'Photo is stored securely in Cloudinary',
                  'AI classifies waste type & category',
                  'Municipality schedules a cleanup dispatch',
                ].map((step, i) => (
                  <li key={i} className="flex items-center gap-3 text-xs font-semibold text-gray-600">
                    <div className="w-6 h-6 rounded-full bg-emerald-500 text-white font-extrabold flex items-center justify-center text-[11px] shrink-0">{i + 1}</div>
                    {step}
                  </li>
                ))}
              </ol>
            </div>
          </div>
        )}

        {/* ══════════════════ MY REPORTS TAB ══════════════════ */}
        {activeTab === 'my-reports' && (
          <div className="space-y-5">

            {/* ── Stats row ── */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {[
                { icon: FileText,   label: 'Total',       value: stats.total,      color: 'text-indigo-600', bg: 'bg-indigo-50',  border: 'border-indigo-100' },
                { icon: TrendingUp, label: 'Pending',     value: stats.pending,    color: 'text-red-600',    bg: 'bg-red-50',     border: 'border-red-100'    },
                { icon: Award,      label: 'In Progress', value: stats.inProgress, color: 'text-blue-600',   bg: 'bg-blue-50',    border: 'border-blue-100'   },
                { icon: CheckCircle2,label:'Resolved',    value: stats.resolved,   color: 'text-emerald-600',bg: 'bg-emerald-50', border: 'border-emerald-100'},
              ].map(({ icon: Icon, label, value, color, bg, border }) => (
                <div key={label} className={`${bg} ${border} border rounded-2xl p-4 flex flex-col gap-1`}>
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-bold text-gray-500 uppercase tracking-wide">{label}</span>
                    <Icon className={`w-4 h-4 ${color}`} />
                  </div>
                  <span className={`text-2xl font-extrabold ${color}`}>{value}</span>
                </div>
              ))}
            </div>

            {/* ── Map ── */}
            <div className="bg-white border border-gray-100 rounded-2xl p-4 shadow-sm">
              <h3 className="text-sm font-bold text-gray-800 mb-3 flex items-center gap-1.5">
                <MapPin className="w-4 h-4 text-emerald-500" /> My Reports Map
              </h3>
              <CitizenMap reports={reports} />
            </div>

            {/* ── Filter + list header ── */}
            <div className="flex items-center justify-between gap-3 flex-wrap">
              <h3 className="text-sm font-bold text-gray-800 flex items-center gap-2">
                <BarChart2 className="w-4 h-4 text-emerald-500" /> Reports History
              </h3>
              <div className="flex items-center gap-2">
                <Filter className="w-3.5 h-3.5 text-gray-400" />
                <div className="flex gap-1 flex-wrap">
                  {(['all', 'reported', 'acknowledged', 'in_progress', 'resolved'] as FilterType[]).map(f => (
                    <button key={f} onClick={() => setFilter(f)}
                      className={`px-2.5 py-1 rounded-lg text-[10px] font-bold uppercase tracking-wide transition-all cursor-pointer ${
                        filter === f
                          ? 'bg-emerald-500 text-white shadow-sm'
                          : 'bg-white border border-gray-200 text-gray-500 hover:border-emerald-300 hover:text-emerald-600'
                      }`}>
                      {f.replace('_', ' ')}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {fetchError && (
              <div className="p-4 bg-red-50 border border-red-200 text-red-800 text-xs font-semibold rounded-xl flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" /> {fetchError}
                <button onClick={fetchReports} className="ml-auto text-red-600 underline cursor-pointer">Retry</button>
              </div>
            )}

            {loadingReports ? (
              <div className="bg-white border border-gray-100 rounded-2xl p-12 text-center shadow-sm">
                <Sparkles className="w-6 h-6 text-emerald-400 animate-spin mx-auto mb-2" />
                <p className="text-gray-500 text-xs font-medium">Loading your reports…</p>
              </div>
            ) : filteredReports.length === 0 ? (
              <div className="bg-white border border-gray-100 rounded-2xl p-12 text-center shadow-sm">
                <div className="w-12 h-12 bg-gray-50 rounded-xl flex items-center justify-center mx-auto mb-3">
                  <Leaf className="w-5 h-5 text-gray-300" />
                </div>
                <h3 className="text-sm font-bold text-gray-700">
                  {filter === 'all' ? 'No reports yet' : `No ${filter.replace('_',' ')} reports`}
                </h3>
                <p className="text-xs text-gray-400 mt-1">
                  {filter === 'all' ? 'Submit your first waste report above!' : 'Try a different filter.'}
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {filteredReports.map(report => {
                  const st = STATUS_STYLES[report.status] || STATUS_STYLES.reported;
                  return (
                    <div key={report.id} className="bg-white border border-gray-100 rounded-2xl p-4 shadow-sm flex gap-4 hover:shadow-md transition-shadow">
                      {/* Thumbnail */}
                      <div className="w-24 h-24 sm:w-28 sm:h-28 bg-gray-100 rounded-xl overflow-hidden shrink-0 border border-gray-50 relative group cursor-pointer"
                        onClick={() => report.photo_url && setLightboxUrl(report.photo_url)}>
                        {report.photo_url ? (
                          <>
                            <img src={report.photo_url} alt="Report" className="w-full h-full object-cover" />
                            <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                              <Eye className="w-5 h-5 text-white" />
                            </div>
                          </>
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-gray-300 flex-col gap-1">
                            <ImageIcon className="w-6 h-6" />
                            <span className="text-[9px] text-gray-400 font-medium">No photo</span>
                          </div>
                        )}
                        {/* Waste emoji badge */}
                        <div className="absolute top-1.5 left-1.5 text-base leading-none">
                          {WASTE_EMOJI[report.waste_type] || '🗑️'}
                        </div>
                      </div>

                      {/* Info */}
                      <div className="flex-1 flex flex-col justify-between min-w-0">
                        <div>
                          <div className="flex items-center justify-between gap-2 mb-1.5 flex-wrap">
                            <span className="text-xs font-extrabold text-gray-900">Report #{report.id}</span>
                            <span className={`px-2.5 py-0.5 rounded-full text-[9px] font-extrabold uppercase tracking-wide border flex items-center gap-1.5 ${st.badge}`}>
                              <span className={`w-1.5 h-1.5 rounded-full ${st.dot} inline-block`} />
                              {st.label}
                            </span>
                          </div>

                          <div className="grid grid-cols-2 gap-x-3 gap-y-0.5 text-xs text-gray-500 font-medium mb-2">
                            <div>Type: <span className="text-gray-800 capitalize">{report.waste_type.toLowerCase()}</span></div>
                            <div>Category: <span className="text-gray-800 capitalize">{report.category}</span></div>
                            {report.confidence > 0 && (
                              <div className="col-span-2 flex items-center gap-2 mt-1">
                                <span className="text-gray-500">AI:</span>
                                <div className="flex-1 h-1.5 bg-gray-100 rounded-full overflow-hidden">
                                  <div
                                    className={`h-full rounded-full ${report.confidence > 75 ? 'bg-emerald-500' : report.confidence > 50 ? 'bg-amber-500' : 'bg-red-400'}`}
                                    style={{ width: `${Math.round(report.confidence)}%` }}
                                  />
                                </div>
                                <span className="text-gray-700 font-bold text-[10px]">{Math.round(report.confidence)}%</span>
                              </div>
                            )}
                          </div>

                          {report.description && (
                            <p className="text-[11px] text-gray-500 italic bg-gray-50 px-2 py-1.5 rounded-lg border border-gray-100 truncate mb-2">
                              "{report.description}"
                            </p>
                          )}
                        </div>

                        <div className="flex justify-between items-center pt-2 border-t border-gray-50 text-[10px] text-gray-400 font-medium">
                          <span className="flex items-center gap-1">
                            <MapPin className="w-3 h-3 text-emerald-400" />
                            {Number(report.latitude).toFixed(4)}, {Number(report.longitude).toFixed(4)}
                          </span>
                          <span className="flex items-center gap-1">
                            <Clock className="w-3 h-3" />
                            {new Date(report.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

      </main>
    </div>
  );
}
