import { useState, useEffect } from 'react';
import {
  LogOut,
  MapPin,
  Clock,
  AlertCircle,
  CheckCircle,
  BarChart3,
  Settings,
  Eye,
  X,
  Trash2,
  Filter,
  Search,
  RefreshCw,
  ExternalLink,
  Download,
  CheckSquare,
  Play,
  CheckCircle2,
  XCircle,
  Sparkles
} from 'lucide-react';
import AdminHeatmap from './Map/Adminmap';
import { getAllReports, updateStatus, deleteReport } from '../services/api';

// Path to your transparent SafaCity square emblem PNG (e.g. 88x88 px)
import safaCityIcon from '../assets/safacity-icon.png';

interface WasteReport {
  id: string;
  photo_url: string;
  bounded_photo_url?: string;
  ai_classification_status: 'needs_review' | 'manually_reviewed';
  status: 'pending' | 'acknowledged' | 'in_progress' | 'resolved' | 'rejected';
  waste_type: 'paper' | 'plastic' | 'biodegradable' | 'cardboard' | 'metal' | 'unclassified';
  address?: string;
  latitude: number;
  longitude: number;
  created_at: string;
  ai_confidence: number | null;
}

type ReviewFilter = 'needs_review' | 'manually_reviewed' | 'all';

interface AdminDashboardProps {
  onSignOut?: () => void;
}

export function AdminDashboard({ onSignOut }: AdminDashboardProps) {
  const [reports, setReports] = useState<WasteReport[]>([]);
  const [reviewFilter, setReviewFilter] = useState<ReviewFilter>('all');
  const [selectedReport, setSelectedReport] = useState<WasteReport | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [viewMode, setViewMode] = useState<'grid' | 'map'>('grid');

  useEffect(() => {
    fetchAdminReports();
  }, []);

  const fetchAdminReports = async () => {
    setIsRefreshing(true);
    try {
      const response = await getAllReports();
      const mappedReports = (response.reports || []).map((r: any) => ({
        id: String(r.id),
        photo_url: r.photo_url || '',
        bounded_photo_url: r.bounded_photo_url || r.photo_url || '',
        ai_classification_status: (r.needs_review ? 'needs_review' : 'manually_reviewed') as WasteReport['ai_classification_status'],
        status: (r.status === 'reported' ? 'pending' : r.status) as WasteReport['status'],
        waste_type: r.waste_type ? (r.waste_type.toLowerCase() as WasteReport['waste_type']) : 'unclassified',
        address: r.description || '',
        latitude: Number(r.latitude),
        longitude: Number(r.longitude),
        created_at: r.created_at,
        ai_confidence: r.confidence || 0
      }));
      setReports(mappedReports);
    } catch (error) {
      console.error("Failed to load admin reports:", error);
    } finally {
      setIsRefreshing(false);
    }
  };

  const filteredReports = reports.filter((report) => {
    const matchesFilter =
      reviewFilter === 'all' ||
      (reviewFilter === 'needs_review' && report.ai_classification_status === 'needs_review') ||
      (reviewFilter === 'manually_reviewed' && report.ai_classification_status === 'manually_reviewed');

    const matchesSearch =
      report.id.toLowerCase().includes(searchTerm.toLowerCase()) ||
      report.waste_type.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (report.address && report.address.toLowerCase().includes(searchTerm.toLowerCase()));

    return matchesFilter && matchesSearch;
  });

  const handleRefresh = () => {
    fetchAdminReports();
  };

  const needsReviewCount = reports.filter((r) => r.ai_classification_status === 'needs_review').length;
  const reviewedCount = reports.filter((r) => r.ai_classification_status === 'manually_reviewed').length;
  const totalCount = reports.length;
  const avgConfidence = totalCount > 0
    ? Math.round((reports.reduce((acc, r) => acc + (r.ai_confidence || 0), 0) / totalCount))
    : 0;


  const handleUpdateReportStatus = async (id: string, newStatus: WasteReport['status']) => {
    try {
      const backendStatusMap: Record<string, "reported" | "acknowledged" | "in_progress" | "resolved"> = {
        pending: "reported",
        acknowledged: "acknowledged",
        in_progress: "in_progress",
        resolved: "resolved",
        rejected: "resolved",
      };
      const apiStatus = backendStatusMap[newStatus] || "reported";
      await updateStatus(Number(id), { status: apiStatus });
      setReports((prev) =>
        prev.map((r) => (r.id === id ? { ...r, status: newStatus, ai_classification_status: 'manually_reviewed' } : r))
      );
      if (selectedReport && selectedReport.id === id) {
        setSelectedReport((prev) => (prev ? { ...prev, status: newStatus, ai_classification_status: 'manually_reviewed' } : null));
      }
    } catch (error) {
      console.error("Failed to update status on backend:", error);
    }
  };

  const exportToCSV = () => {
    if (reports.length === 0) return;
    const headers = ["ID", "Waste Type", "Status", "AI Confidence (%)", "Address / Note", "Latitude", "Longitude", "Created At"];
    const rows = reports.map((r) => [
      r.id,
      r.waste_type,
      r.status,
      r.ai_confidence || 0,
      `"${(r.address || "").replace(/"/g, '""')}"`,
      r.latitude,
      r.longitude,
      r.created_at,
    ]);
    const csvContent = "data:text/csv;charset=utf-8," + [headers.join(","), ...rows.map((e) => e.join(","))].join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `SafaCity_Waste_Reports_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleDeleteReport = async (id: string) => {
    if (!confirm(`Are you sure you want to delete report #${id}? This action cannot be undone.`)) return;
    try {
      await deleteReport(Number(id));
      setReports((prev) => prev.filter((r) => r.id !== id));
      if (selectedReport && selectedReport.id === id) {
        setSelectedReport(null);
      }
    } catch (error) {
      console.error("Failed to delete report on backend:", error);
      alert("Failed to delete report. Please try again.");
    }
  };

  const getStatusBadge = (s: WasteReport['status']) => {
    const map: Record<string, string> = {
      pending: 'bg-amber-50 border-amber-200 text-amber-700',
      acknowledged: 'bg-blue-50 border-blue-200 text-blue-700',
      in_progress: 'bg-indigo-50 border-indigo-200 text-indigo-700',
      resolved: 'bg-emerald-50 border-emerald-200 text-emerald-700',
      rejected: 'bg-rose-50 border-rose-200 text-rose-700',
    };
    const labels: Record<string, string> = {
      pending: 'Pending',
      acknowledged: 'Acknowledged',
      in_progress: 'In Progress',
      resolved: 'Resolved',
      rejected: 'Rejected',
    };
    return <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold border ${map[s] || 'bg-gray-50 border-gray-200 text-gray-700'}`}>{labels[s]}</span>;
  };

  const formatDate = (d: string) =>
    new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit' });

  return (
    <div className="min-h-screen bg-[#F8FAFC] font-sans antialiased text-gray-900 selection:bg-violet-100">

      {/* --- TOP BRAND ACTION BANNER --- */}
      <header className="bg-white border-b border-gray-100 px-6 lg:px-16 py-4 flex items-center justify-between sticky top-0 z-20 shadow-sm shadow-gray-100/40">
        <div className="flex items-center gap-3.5">
          {/* Square SafaCity Icon Badge */}
          <img
            src={safaCityIcon}
            alt="SafaCity"
            className="w-11 h-11 object-contain rounded-xl p-0.5"
          />
          <div>
            <h1 className="text-base font-bold text-gray-900 tracking-tight leading-none mb-1">Admin Panel</h1>
            <span className="text-xs text-gray-400 font-medium">System Admin</span>
          </div>
        </div>

        {/* Dynamic Sign-Out Button */}
        <button
          onClick={onSignOut}
          className="group flex items-center gap-2 px-3 py-1.5 rounded-xl text-sm font-semibold text-gray-600 hover:text-blue-600 hover:bg-blue-50/70 border border-transparent hover:border-blue-100/80 transition-all duration-200 active:scale-95 cursor-pointer"
        >
          <LogOut className="w-4 h-4 text-gray-400 group-hover:text-blue-500 transition-colors" />
          Sign Out
        </button>
      </header>

      {/* --- DASHBOARD WRAPPER --- */}
      <main className="max-w-7xl mx-auto px-6 lg:px-16 py-10 flex flex-col gap-8">

        {/* Metric Cards Matrix */}
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm flex justify-between items-center transition-all hover:shadow-md">
            <div>
              <h3 className="text-3xl font-bold tracking-tight text-gray-900">{needsReviewCount}</h3>
              <span className="text-xs font-semibold text-gray-400 tracking-tight mt-1 inline-block">Needs Review</span>
            </div>
            <div className="p-3 rounded-xl bg-orange-50 text-orange-600">
              <AlertCircle className="w-5 h-5" />
            </div>
          </div>

          <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm flex justify-between items-center transition-all hover:shadow-md">
            <div>
              <h3 className="text-3xl font-bold tracking-tight text-gray-900">{reviewedCount}</h3>
              <span className="text-xs font-semibold text-gray-400 tracking-tight mt-1 inline-block">Reviewed</span>
            </div>
            <div className="p-3 rounded-xl bg-emerald-50 text-emerald-505">
              <CheckCircle className="w-5 h-5 text-emerald-500" />
            </div>
          </div>

          <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm flex justify-between items-center transition-all hover:shadow-md">
            <div>
              <h3 className="text-3xl font-bold tracking-tight text-gray-900">{totalCount}</h3>
              <span className="text-xs font-semibold text-gray-400 tracking-tight mt-1 inline-block">Total</span>
            </div>
            <div className="p-3 rounded-xl bg-gray-50 text-gray-500">
              <BarChart3 className="w-5 h-5" />
            </div>
          </div>

          <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm flex justify-between items-center transition-all hover:shadow-md">
            <div>
              <h3 className="text-3xl font-bold tracking-tight text-gray-900">{avgConfidence}%</h3>
              <span className="text-xs font-semibold text-gray-400 tracking-tight mt-1 inline-block">Avg Confidence</span>
            </div>
            <div className="p-3 rounded-xl bg-gray-50 text-gray-700">
              <Settings className="w-5 h-5" />
            </div>
          </div>
        </section>

        {/* Unified Controls Panel */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white border border-gray-100 p-3 rounded-2xl shadow-sm">
          <div className="flex items-center gap-3 px-1">
            <Filter className="w-4 h-4 text-gray-400 shrink-0" />
            <span className="text-xs font-semibold text-gray-400 tracking-tight mr-1">Filter:</span>
            <div className="flex gap-2">
              {(['needs_review', 'manually_reviewed', 'all'] as ReviewFilter[]).map((filter) => (
                <button
                  key={filter}
                  onClick={() => setReviewFilter(filter)}
                  className={`px-4 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${reviewFilter === filter
                    ? 'bg-gradient-to-r from-violet-500 to-indigo-500 text-white shadow-md shadow-violet-500/20'
                    : 'bg-[#F1F5F9] text-gray-600 hover:bg-gray-200'
                    }`}
                >
                  {filter === 'needs_review' && 'Needs Review'}
                  {filter === 'manually_reviewed' && 'Reviewed'}
                  {filter === 'all' && 'All'}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-3 w-full md:w-auto">
            {/* View Mode Toggle Ribbon */}
            <div className="flex bg-[#F1F5F9] p-1 rounded-xl gap-1 shrink-0 border border-gray-100">
              <button
                onClick={() => setViewMode('grid')}
                className={`px-3 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${viewMode === 'grid'
                  ? 'bg-white text-gray-900 shadow-sm'
                  : 'text-gray-400 hover:text-gray-600'
                  }`}
              >
                Grid View
              </button>
              <button
                onClick={() => setViewMode('map')}
                className={`px-3 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${viewMode === 'map'
                  ? 'bg-white text-gray-900 shadow-sm'
                  : 'text-gray-400 hover:text-gray-600'
                  }`}
              >
                Map View
              </button>
            </div>

            <div className="relative flex-1 md:w-72">
              <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search reports, type, address..."
                className="w-full pl-9 pr-4 py-1.5 bg-gray-50 border border-gray-200 focus:border-violet-400 rounded-xl text-xs font-medium focus:outline-none focus:ring-4 focus:ring-violet-500/10 transition-all placeholder:text-gray-400"
              />
              {searchTerm && (
                <button
                  onClick={() => setSearchTerm('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 p-0.5 rounded-md"
                >
                  <X className="w-3 h-3" />
                </button>
              )}
            </div>

            <button
              onClick={handleRefresh}
              disabled={isRefreshing}
              className="p-2 text-gray-500 hover:text-gray-900 bg-gray-50 hover:bg-gray-100 active:scale-95 border border-gray-200 rounded-xl transition-all h-[34px] w-[34px] flex items-center justify-center shrink-0 cursor-pointer"
              title="Refresh logs"
            >
              <RefreshCw className={`w-4 h-4 ${isRefreshing ? 'animate-spin text-violet-600' : ''}`} />
            </button>

            <button
              onClick={exportToCSV}
              className="px-3 py-1.5 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-200 text-xs font-bold rounded-xl transition-all flex items-center gap-1.5 cursor-pointer shrink-0"
              title="Export report logs to CSV"
            >
              <Download className="w-3.5 h-3.5" />
              Export CSV
            </button>
          </div>
        </div>

        {/* Display Container */}
        {viewMode === 'map' ? (
          <div className="w-full">
            <AdminHeatmap />
          </div>
        ) : filteredReports.length === 0 ? (
          <div className="bg-white border border-gray-100 rounded-3xl py-20 px-6 text-center shadow-sm flex flex-col items-center justify-center min-h-[280px]">
            <div className="w-16 h-16 bg-[#DCFCE7] rounded-2xl flex items-center justify-center mb-4 text-[#22C55E]">
              <CheckCircle className="w-8 h-8" />
            </div>
            <h4 className="text-sm font-semibold text-gray-700 tracking-tight">
              {searchTerm ? 'No results found matching your search' : 'All reports reviewed!'}
            </h4>
          </div>
        ) : (
          <div className="grid gap-6 grid-cols-1 md:grid-cols-2 lg:grid-cols-3 animate-in fade-in duration-200">
            {filteredReports.map((report) => (
              <div key={report.id} className="bg-white border border-gray-100 rounded-2xl shadow-sm overflow-hidden flex flex-col justify-between group hover:border-gray-200 transition-all">
                <div className="relative">
                  <img
                    src={report.photo_url}
                    alt="Waste entry photo"
                    className="w-full h-44 object-cover"
                  />
                  <div className="absolute top-3 right-3">
                    <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold tracking-wider uppercase shadow-sm ${report.ai_classification_status === 'needs_review' ? 'bg-amber-500 text-white' : 'bg-emerald-500 text-white'
                      }`}>
                      {report.ai_classification_status === 'needs_review' ? 'Needs Review' : 'Reviewed'}
                    </span>
                  </div>
                </div>

                <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                  <div>
                    <div className="flex flex-wrap items-center gap-1.5 mb-3">
                      {getStatusBadge(report.status)}
                      {report.waste_type !== 'unclassified' && (
                        <span className="px-2 py-0.5 text-xs font-semibold rounded-md bg-gray-50 border border-gray-200 text-gray-600 capitalize">
                          {report.waste_type}
                        </span>
                      )}
                    </div>

                    <div className="space-y-1.5 text-xs text-gray-500 font-medium">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2 overflow-hidden">
                          <MapPin className="w-3.5 h-3.5 text-gray-400 shrink-0" />
                          <span className="truncate">{report.address || `${report.latitude.toFixed(4)}, ${report.longitude.toFixed(4)}`}</span>
                        </div>
                        <a
                          href={`https://www.google.com/maps?q=${report.latitude},${report.longitude}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-violet-600 hover:text-violet-800 shrink-0 p-0.5"
                          title="Open GPS in Google Maps"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                      </div>
                      <div className="flex items-center gap-2">
                        <Clock className="w-3.5 h-3.5 text-gray-400 shrink-0" />
                        <span>{formatDate(report.created_at)}</span>
                      </div>
                      {report.ai_confidence !== null && (
                        <div className="space-y-1 pt-1">
                          <div className="flex justify-between items-center text-[11px]">
                            <span className="font-semibold text-gray-600 flex items-center gap-1">
                              <Sparkles className="w-3 h-3 text-violet-500" /> AI Confidence
                            </span>
                            <span className="font-bold text-gray-900">{report.ai_confidence}%</span>
                          </div>
                          <div className="w-full bg-gray-100 rounded-full h-1.5 overflow-hidden">
                            <div
                              className={`h-full transition-all duration-300 ${
                                report.ai_confidence >= 75
                                  ? 'bg-emerald-500'
                                  : report.ai_confidence >= 50
                                  ? 'bg-amber-500'
                                  : 'bg-rose-500'
                              }`}
                              style={{ width: `${report.ai_confidence}%` }}
                            />
                          </div>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="flex gap-2">
                    <button
                      onClick={() => setSelectedReport(report)}
                      className="flex-1 py-2 bg-gray-50 border border-gray-200 text-gray-700 font-bold text-xs rounded-xl hover:bg-violet-600 hover:text-white hover:border-transparent transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      Review Classification
                    </button>
                    <button
                      onClick={() => handleDeleteReport(report.id)}
                      className="p-2 bg-rose-50 border border-rose-200 text-rose-600 hover:bg-rose-600 hover:text-white hover:border-transparent rounded-xl transition-all flex items-center justify-center cursor-pointer"
                      title="Delete Report"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>

      {/* --- RE-CLASSIFIED POPUP MODAL DIALOG --- */}
      {selectedReport && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-xl relative flex flex-col border border-gray-100">
            <div className="relative">
              <img
                src={selectedReport.photo_url || selectedReport.bounded_photo_url}
                alt="Inspected context"
                className="w-full h-64 object-cover"
              />
              <button
                onClick={() => setSelectedReport(null)}
                className="absolute top-4 right-4 p-2 bg-white/90 rounded-full hover:bg-white text-gray-700 shadow-sm transition-colors cursor-pointer z-10"
              >
                <X className="w-4 h-4" />
              </button>

              <div className="absolute bottom-4 left-4">
                <span className={`px-2.5 py-1 rounded-full text-xs font-bold border shadow-sm ${selectedReport.ai_classification_status === 'needs_review' ? 'bg-amber-500 border-amber-400 text-white' : 'bg-emerald-500 border-emerald-400 text-white'
                  }`}>
                  {selectedReport.ai_classification_status === 'needs_review' ? 'Awaiting Review' : 'Manually Reviewed'}
                </span>
              </div>
            </div>

            <div className="p-6">
              {/* Lifecycle Status Change Action Ribbon */}
              <div className="mb-6 pb-4 border-b border-gray-100">
                <label className="text-xs font-bold text-gray-700 block mb-2 tracking-tight">
                  Update Cleanup Status
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  <button
                    onClick={() => handleUpdateReportStatus(selectedReport.id, 'acknowledged')}
                    className={`py-2 px-3 rounded-xl text-xs font-bold border transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                      selectedReport.status === 'acknowledged'
                        ? 'bg-blue-600 text-white border-blue-600 shadow-sm'
                        : 'bg-blue-50 text-blue-700 border-blue-200 hover:bg-blue-100'
                    }`}
                  >
                    <CheckSquare className="w-3.5 h-3.5" />
                    Acknowledge
                  </button>
                  <button
                    onClick={() => handleUpdateReportStatus(selectedReport.id, 'in_progress')}
                    className={`py-2 px-3 rounded-xl text-xs font-bold border transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                      selectedReport.status === 'in_progress'
                        ? 'bg-indigo-600 text-white border-indigo-600 shadow-sm'
                        : 'bg-indigo-50 text-indigo-700 border-indigo-200 hover:bg-indigo-100'
                    }`}
                  >
                    <Play className="w-3.5 h-3.5" />
                    In Progress
                  </button>
                  <button
                    onClick={() => handleUpdateReportStatus(selectedReport.id, 'resolved')}
                    className={`py-2 px-3 rounded-xl text-xs font-bold border transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                      selectedReport.status === 'resolved'
                        ? 'bg-emerald-600 text-white border-emerald-600 shadow-sm'
                        : 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100'
                    }`}
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Resolved
                  </button>
                  <button
                    onClick={() => handleUpdateReportStatus(selectedReport.id, 'rejected')}
                    className={`py-2 px-3 rounded-xl text-xs font-bold border transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                      selectedReport.status === 'rejected'
                        ? 'bg-rose-600 text-white border-rose-600 shadow-sm'
                        : 'bg-rose-50 text-rose-700 border-rose-200 hover:bg-rose-100'
                    }`}
                  >
                    <XCircle className="w-3.5 h-3.5" />
                    Reject
                  </button>
                </div>
              </div>

              <h3 className="text-xs font-bold text-gray-700 mb-2 tracking-tight">
                Waste Category Breakdown
              </h3>
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 mb-6">
                {(['paper', 'plastic', 'biodegradable', 'cardboard', 'metal'] as const).map((type) => {
                  const colors: Record<string, string> = {
                    paper: 'bg-sky-400', plastic: 'bg-rose-400', biodegradable: 'bg-emerald-400',
                    cardboard: 'bg-amber-400', metal: 'bg-slate-400',
                  };
                  const isSelected = selectedReport.waste_type === type;
                  return (
                    <div
                      key={type}
                      className={`p-3 rounded-xl border transition-all flex flex-col items-center gap-2 ${
                        isSelected
                          ? 'border-violet-500 bg-violet-50/40 text-violet-700 font-bold shadow-sm'
                          : 'border-gray-100 bg-gray-50/50 text-gray-400 opacity-60'
                      }`}
                    >
                      <div className={`w-4 h-4 rounded-md ${colors[type]} ${!isSelected ? 'opacity-40' : ''}`} />
                      <span className="text-xs font-semibold capitalize tracking-tight">{type}</span>
                    </div>
                  );
                })}
              </div>


              <div className="flex items-center justify-between pt-4 border-t border-gray-100">
                <span className="text-[11px] text-gray-400 font-medium flex items-center gap-1">
                  <Clock className="w-3 h-3" /> Created: {formatDate(selectedReport.created_at)}
                </span>
                <div className="flex gap-2">
                  <button
                    onClick={() => handleDeleteReport(selectedReport.id)}
                    className="px-3 py-1.5 bg-rose-50 border border-rose-200 hover:bg-rose-100 text-rose-700 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Delete Record
                  </button>
                  <button
                    onClick={() => setSelectedReport(null)}
                    className="px-4 py-1.5 bg-gray-50 text-gray-600 rounded-xl text-xs font-bold border border-gray-200 hover:bg-gray-100 transition-colors cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}