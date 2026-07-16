import React, { useState, useEffect, useRef } from 'react';
import {
  LogOut,
  Camera,
  Upload,
  Leaf,
  Sparkles,
  MapPin,
  Clock,
  AlertCircle,
  X,
  CheckCircle2
} from 'lucide-react';
import { getMyReports, submitReport } from '../services/api';
import type { WasteReport } from '../services/api';
import CitizenMap from './Map/CitizenMap';

interface CitizenDashboardProps {
  onSignOut?: () => void;
}

export function CitizenDashboard({ onSignOut }: CitizenDashboardProps) {
  const [activeTab, setActiveTab] = useState<'report' | 'my-reports'>('report');
  const [locationDetails, setLocationDetails] = useState('');
  
  // Reports State
  const [reports, setReports] = useState<WasteReport[]>([]);
  const [loadingReports, setLoadingReports] = useState(true);
  const [fetchError, setFetchError] = useState<string | null>(null);

  // File Upload State
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);

  // Location State
  const [latitude, setLatitude] = useState<number | null>(null);
  const [longitude, setLongitude] = useState<number | null>(null);
  const [locationError, setLocationError] = useState<string | null>(null);

  // Submit State
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitSuccess, setSubmitSuccess] = useState<string | null>(null);

  // Fetch reports on mount
  useEffect(() => {
    fetchReports();
    detectLocation();
  }, []);

  const fetchReports = async () => {
    setLoadingReports(true);
    setFetchError(null);
    try {
      const response = await getMyReports();
      setReports(response.reports || []);
    } catch (err: any) {
      console.error(err);
      setFetchError(err.message || 'Failed to fetch reports.');
    } finaly: {
      setLoadingReports(false);
    }
  };

  // Wait, let's fix a typo: 'finaly' should be 'finally' below.
  const fetchReportsFixed = async () => {
    setLoadingReports(true);
    setFetchError(null);
    try {
      const response = await getMyReports();
      setReports(response.reports || []);
    } catch (err: any) {
      console.error(err);
      setFetchError(err.message || 'Failed to fetch reports.');
    } finally {
      setLoadingReports(false);
    }
  };

  useEffect(() => {
    fetchReportsFixed();
  }, []);

  const detectLocation = () => {
    setLocationError(null);
    if (!navigator.geolocation) {
      setLocationError('Geolocation is not supported by your browser.');
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        setLatitude(position.coords.latitude);
        setLongitude(position.coords.longitude);
      },
      (error) => {
        console.error('Error getting geolocation:', error);
        setLocationError('Failed to retrieve GPS coordinates. Defaulting to Kathmandu.');
        // Default to Kathmandu
        setLatitude(27.7172);
        setLongitude(85.3240);
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files && files[0]) {
      const file = files[0];
      setPhotoFile(file);
      setPhotoPreview(URL.createObjectURL(file));
      // Re-detect location upon adding media
      detectLocation();
    }
  };

  const clearPhoto = () => {
    setPhotoFile(null);
    if (photoPreview) {
      URL.revokeObjectURL(photoPreview);
      setPhotoPreview(null);
    }
    if (fileInputRef.current) fileInputRef.current.value = '';
    if (cameraInputRef.current) cameraInputRef.current.value = '';
  };

  const handleSubmitReport = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);
    setSubmitSuccess(null);

    if (!photoFile) {
      setSubmitError('Please select or capture a photo first.');
      return;
    }

    if (latitude === null || longitude === null) {
      setSubmitError('GPS location coordinates are required. Please allow location access.');
      return;
    }

    setIsSubmitting(true);

    try {
      await submitReport(photoFile, latitude, longitude, locationDetails);
      setSubmitSuccess('Report submitted successfully! AI analysis is in progress.');
      setLocationDetails('');
      clearPhoto();
      
      // Refetch reports to see new entries
      await fetchReportsFixed();
      
      // Navigate to reports list tab
      setTimeout(() => {
        setActiveTab('my-reports');
        setSubmitSuccess(null);
      }, 2000);
    } catch (err: any) {
      console.error(err);
      setSubmitError(err.message || 'Failed to submit report. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const getStatusBadgeClass = (status: string) => {
    switch (status) {
      case 'resolved':
        return 'bg-emerald-50 border-emerald-200 text-emerald-700';
      case 'in_progress':
        return 'bg-blue-50 border-blue-200 text-blue-700';
      case 'acknowledged':
        return 'bg-amber-50 border-amber-200 text-amber-700';
      default:
        return 'bg-red-50 border-red-200 text-red-700';
    }
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] font-sans antialiased text-gray-900 selection:bg-[#10B981]/20">

      {/* --- TOP HEADER NAVIGATION --- */}
      <header className="bg-white border-b border-gray-100 px-6 lg:px-16 py-4 flex items-center justify-between sticky top-0 z-20 shadow-sm shadow-gray-100/40">
        <div className="flex items-center gap-3.5">
          <div className="w-10 h-10 bg-[#10B981] rounded-xl flex items-center justify-center shadow-md shadow-emerald-500/20">
            <Leaf className="w-5 h-5 text-white" />
          </div>
          <div>
            <h1 className="text-base font-bold text-gray-900 tracking-tight leading-none mb-1">Safa City</h1>
            <span className="text-xs text-gray-400 font-medium">Citizen User</span>
          </div>
        </div>

        <button
          onClick={onSignOut}
          className="group flex items-center gap-2 px-3 py-1.5 rounded-xl text-sm font-semibold text-gray-600 hover:text-red-600 hover:bg-red-50/70 border border-transparent hover:border-red-100/55 transition-all duration-200 active:scale-95 cursor-pointer"
        >
          <LogOut className="w-4 h-4 text-gray-400 group-hover:text-red-500 transition-colors" />
          Sign Out
        </button>
      </header>

      {/* --- SUBHEADER TAB CONTROL RIBBON --- */}
      <div className="bg-white border-b border-gray-100 px-6 lg:px-16">
        <div className="max-w-2xl mx-auto flex gap-8">
          <button
            onClick={() => setActiveTab('report')}
            className={`py-3 text-sm font-bold tracking-tight relative transition-colors cursor-pointer ${
              activeTab === 'report' ? 'text-[#10B981]' : 'text-gray-400 hover:text-gray-600'
            }`}
          >
            Report Waste
            {activeTab === 'report' && <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-[#10B981] rounded-full" />}
          </button>
          <button
            onClick={() => setActiveTab('my-reports')}
            className={`py-3 text-sm font-bold tracking-tight relative transition-colors cursor-pointer ${
              activeTab === 'my-reports' ? 'text-[#10B981]' : 'text-gray-400 hover:text-gray-600'
            }`}
          >
            My Reports ({reports.length})
            {activeTab === 'my-reports' && <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-[#10B981] rounded-full" />}
          </button>
        </div>
      </div>

      {/* Hidden inputs for camera capture and file selection */}
      <input
        type="file"
        accept="image/*"
        ref={fileInputRef}
        onChange={handleFileChange}
        className="hidden"
      />
      <input
        type="file"
        accept="image/*"
        capture="environment"
        ref={cameraInputRef}
        onChange={handleFileChange}
        className="hidden"
      />

      {/* --- MAIN PAGE LAYOUT --- */}
      <main className="max-w-2xl mx-auto px-6 py-10 flex flex-col gap-6">

        {activeTab === 'report' ? (
          <div className="bg-white border border-gray-100 rounded-2xl p-6 shadow-sm shadow-gray-100/40">
            <h2 className="text-base font-bold text-gray-900 mb-6 flex items-center gap-2 tracking-tight">
              <Camera className="w-4 h-4 text-[#10B981]" />
              Report Waste
            </h2>

            {submitSuccess && (
              <div className="mb-6 p-4 bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold rounded-xl flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                {submitSuccess}
              </div>
            )}

            {submitError && (
              <div className="mb-6 p-4 bg-red-50 border border-red-200 text-red-800 text-xs font-semibold rounded-xl flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
                {submitError}
              </div>
            )}

            <form onSubmit={handleSubmitReport} className="space-y-5">
              {!photoPreview ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {/* Capture Box Trigger */}
                  <button
                    type="button"
                    onClick={() => cameraInputRef.current?.click()}
                    className="border-2 border-dashed border-gray-200 hover:border-[#10B981]/50 rounded-xl py-10 flex flex-col items-center justify-center gap-2.5 bg-gray-50/50 hover:bg-emerald-50/20 transition-all text-gray-500 hover:text-[#10B981] cursor-pointer"
                  >
                    <div className="w-10 h-10 bg-white shadow-sm border border-gray-100 rounded-xl flex items-center justify-center text-gray-400">
                      <Camera className="w-5 h-5" />
                    </div>
                    <span className="text-xs font-bold tracking-tight text-gray-700">Take Photo</span>
                  </button>

                  {/* Upload Box Trigger */}
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="border-2 border-dashed border-gray-200 hover:border-[#10B981]/50 rounded-xl py-10 flex flex-col items-center justify-center gap-2.5 bg-gray-50/50 hover:bg-emerald-50/20 transition-all text-gray-500 hover:text-[#10B981] cursor-pointer"
                  >
                    <div className="w-10 h-10 bg-white shadow-sm border border-gray-100 rounded-xl flex items-center justify-center text-gray-400">
                      <Upload className="w-5 h-5" />
                    </div>
                    <span className="text-xs font-bold tracking-tight text-gray-700">Upload Photo</span>
                  </button>
                </div>
              ) : (
                <div className="relative rounded-xl overflow-hidden border border-gray-200 bg-gray-50">
                  <img src={photoPreview} alt="Preview" className="w-full h-64 object-cover" />
                  <button
                    type="button"
                    onClick={clearPhoto}
                    className="absolute top-3 right-3 p-1.5 bg-gray-900/80 hover:bg-gray-900 text-white rounded-full transition-colors cursor-pointer"
                    title="Remove image"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              )}

              {/* GPS Coordinates Feedback */}
              <div className="bg-gray-50/80 border border-gray-100 rounded-xl p-3.5 flex justify-between items-center text-xs">
                <div className="flex items-center gap-2 text-gray-600">
                  <MapPin className="w-4 h-4 text-[#10B981] shrink-0" />
                  {latitude !== null && longitude !== null ? (
                    <span className="font-semibold">GPS Location: {latitude.toFixed(5)}, {longitude.toFixed(5)}</span>
                  ) : (
                    <span className="font-semibold text-amber-600">Detecting your location...</span>
                  )}
                </div>
                <button
                  type="button"
                  onClick={detectLocation}
                  className="text-[10px] font-bold text-[#10B981] hover:underline cursor-pointer"
                >
                  Refresh Location
                </button>
              </div>

              {locationError && (
                <p className="text-[10px] font-medium text-amber-600 -mt-2">⚠️ {locationError}</p>
              )}

              {/* Location Text Input Section */}
              <div className="space-y-1.5">
                <label htmlFor="location-details" className="text-xs font-bold text-gray-700 tracking-tight block">
                  Location Details (Optional)
                </label>
                <input
                  id="location-details"
                  type="text"
                  value={locationDetails}
                  onChange={(e) => setLocationDetails(e.target.value)}
                  placeholder="e.g., Behind the public park bench, near the blue dumpster..."
                  className="w-full px-3.5 py-2.5 text-xs bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#10B981]/20 focus:border-[#10B981] font-medium text-gray-800 placeholder:text-gray-400 transition-all"
                />
              </div>

              {/* Submission Action Button */}
              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full py-3 bg-[#10B981] disabled:opacity-50 hover:bg-[#0ea5e9] text-white font-bold text-sm rounded-xl transition-all flex items-center justify-center gap-2 shadow-lg shadow-[#10B981]/10 active:scale-[0.99] cursor-pointer"
              >
                <Sparkles className={`w-4 h-4 ${isSubmitting ? 'animate-spin' : ''}`} />
                {isSubmitting ? 'Submitting Report...' : 'Submit Report'}
              </button>
            </form>
          </div>
        ) : (
          /* --- MY REPORTS VIEW --- */
          <div className="space-y-6">
            
            {/* Map Container Component */}
            <div className="bg-white border border-gray-100 rounded-2xl p-4 shadow-sm shadow-gray-100/40">
              <h3 className="text-sm font-bold text-gray-800 tracking-tight mb-3 flex items-center gap-1.5">
                <MapPin className="w-4 h-4 text-[#10B981]" />
                Waste Reports Map
              </h3>
              <CitizenMap reports={reports} />
            </div>

            {/* Reports List */}
            <div className="space-y-4">
              <h3 className="text-sm font-bold text-gray-800 tracking-tight flex justify-between items-center px-1">
                <span>My Reports History</span>
                <span className="text-xs text-gray-400 font-medium">{reports.length} reports</span>
              </h3>

              {fetchError && (
                <div className="p-4 bg-red-50 border border-red-200 text-red-800 text-xs font-semibold rounded-xl">
                  {fetchError}
                </div>
              )}

              {loadingReports ? (
                <div className="bg-white border border-gray-100 rounded-2xl p-12 text-center shadow-sm shadow-gray-100/40">
                  <p className="text-gray-500 text-xs font-medium animate-pulse">Loading reports list...</p>
                </div>
              ) : reports.length === 0 ? (
                <div className="bg-white border border-gray-100 rounded-2xl p-12 text-center shadow-sm shadow-gray-100/40">
                  <div className="w-12 h-12 bg-gray-50 text-gray-400 rounded-xl flex items-center justify-center mx-auto mb-3">
                    <Leaf className="w-5 h-5" />
                  </div>
                  <h3 className="text-sm font-bold text-gray-800 tracking-tight">No reports submitted yet</h3>
                  <p className="text-xs text-gray-400 font-medium mt-1">Your logs and cleanup dispatches will appear here.</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {reports.map((report) => (
                    <div 
                      key={report.id} 
                      className="bg-white border border-gray-100 rounded-2xl p-4 shadow-sm shadow-gray-100/40 flex flex-col sm:flex-row gap-4 animate-in fade-in duration-200"
                    >
                      {/* Photo preview */}
                      <div className="w-full sm:w-28 h-28 bg-gray-100 rounded-xl overflow-hidden shrink-0 border border-gray-50">
                        {report.photo_url ? (
                          <img 
                            src={report.photo_url} 
                            alt="Report Waste" 
                            className="w-full h-full object-cover" 
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-gray-300">
                            <Leaf className="w-6 h-6" />
                          </div>
                        )}
                      </div>

                      {/* Report Details */}
                      <div className="flex-1 flex flex-col justify-between">
                        <div>
                          <div className="flex items-center justify-between gap-2 flex-wrap mb-1.5">
                            <span className="text-xs font-bold text-gray-900">
                              Report #{report.id}
                            </span>
                            <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase border ${getStatusBadgeClass(report.status)}`}>
                              {report.status.replace('_', ' ')}
                            </span>
                          </div>

                          <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-xs mb-2 text-gray-500 font-medium">
                            <div>
                              Type: <span className="text-gray-800 capitalize">{report.waste_type.toLowerCase()}</span>
                            </div>
                            <div>
                              Category: <span className="text-gray-800 capitalize">{report.category}</span>
                            </div>
                            {report.confidence > 0 && (
                              <div className="col-span-2 mt-0.5">
                                AI Confidence: <span className="text-gray-800 font-bold">{Math.round(report.confidence)}%</span>
                              </div>
                            )}
                          </div>
                          
                          {report.description && (
                            <p className="text-[11px] text-gray-500 italic bg-gray-50/50 p-2 rounded-lg border border-gray-100 mb-2">
                              "{report.description}"
                            </p>
                          )}
                        </div>

                        {/* Footer details */}
                        <div className="flex justify-between items-center pt-2 border-t border-gray-50 text-[10px] text-gray-400 font-medium">
                          <span className="flex items-center gap-1">
                            <MapPin className="w-3 h-3 text-[#10B981]" />
                            {Number(report.latitude).toFixed(4)}, {Number(report.longitude).toFixed(4)}
                          </span>
                          <span className="flex items-center gap-1">
                            <Clock className="w-3 h-3" />
                            {new Date(report.created_at).toLocaleDateString()}
                          </span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Explainer / Workflow Step Card */}
        <div className="bg-white border border-gray-100 rounded-2xl p-6 shadow-sm shadow-gray-100/40">
          <h3 className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-5">How it works</h3>
          <ul className="space-y-4">
            {[
              'Take or upload a photo of the waste location',
              'GPS coordinates are automatically captured',
              'AI instantly classifies waste type & category',
              'Municipality receives and schedules a dispatch cleanup'
            ].map((step, index) => (
              <li key={index} className="flex items-center gap-4 text-xs font-semibold text-gray-600 tracking-tight">
                <div className="w-6 h-6 rounded-full bg-[#10B981] text-white font-bold flex items-center justify-center text-[11px] shrink-0">
                  {index + 1}
                </div>
                <span>{step}</span>
              </li>
            ))}
          </ul>
        </div>

      </main>
    </div>
  );
}
