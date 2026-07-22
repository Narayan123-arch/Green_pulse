import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Leaf, MapPin, AlertCircle, Filter, BarChart2, Sparkles } from 'lucide-react';

import { getMyReports, submitReport } from '../services/api';
import type { WasteReport } from '../services/api';
import CitizenMap from './Map/CitizenMap';

import { CitizenDashboardProps, TabType, FilterType, ReportStats } from '../types/citizen';
import { Lightbox } from './Lightbox';
import { Header } from './Header';
import { TabNavigation } from './TabNavigation';
import { ReportWasteForm } from './ReportWasteForm';
import { ReportStatsCard } from './ReportStatsCard';
import { ReportItemCard } from './ReportItemCard';
import exifr from 'exifr';

export function CitizenDashboard({ onSignOut }: CitizenDashboardProps) {
  const [activeTab, setActiveTab]           = useState<TabType>('report');
  const [reports, setReports]               = useState<WasteReport[]>([]);
  const [loadingReports, setLoadingReports] = useState(true);
  const [fetchError, setFetchError]         = useState<string | null>(null);
  const [filter, setFilter]                 = useState<FilterType>('all');

  // Upload state
  const [photoFile, setPhotoFile]       = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [locationDetails, setLocationDetails] = useState('');
  const fileInputRef   = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);

  // Location state
  const [latitude, setLatitude]           = useState<number | null>(null);
  const [longitude, setLongitude]         = useState<number | null>(null);
  const [isLocating, setIsLocating]       = useState(false);
  const [locationError, setLocationError] = useState<string | null>(null);

  // Submission state
  const [isSubmitting, setIsSubmitting]   = useState(false);
  const [submitError, setSubmitError]     = useState<string | null>(null);
  const [submitSuccess, setSubmitSuccess] = useState<string | null>(null);

  // Lightbox state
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
    setIsLocating(true);

    if (!navigator.geolocation) {
      setLocationError("Geolocation is not supported by your browser.");
      setIsLocating(false);
      return;
    }

    // Clear previous position so UI enters "Detecting location..." state
    setLatitude(null);
    setLongitude(null);

    navigator.geolocation.getCurrentPosition(
      (position) => {
        setLatitude(position.coords.latitude);
        setLongitude(position.coords.longitude);
        setIsLocating(false);
      },
      (error) => {
        setIsLocating(false);
        switch (error.code) {
          case error.PERMISSION_DENIED:
            setLocationError("Location permission denied. Please allow GPS access in your browser settings.");
            break;
          case error.POSITION_UNAVAILABLE:
            setLocationError("GPS signal unavailable. Please select your exact position on the map.");
            break;
          case error.TIMEOUT:
            setLocationError("Location request timed out. Please click Refresh.");
            break;
          default:
            setLocationError("An unknown location error occurred.");
            break;
        }
      },
      {
        enableHighAccuracy: true, // Request hardware GPS
        timeout: 12000,
        maximumAge: 0,            // Force non-cached coordinates
      }
    );
  }, []);

  // ONLY fetch user reports on initial load (Removed auto detectLocation)
  useEffect(() => {
    fetchReports();
  }, [fetchReports]);

  // Handle file upload and trigger GPS location request
 

const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
  const file = e.target.files?.[0];
  if (!file) return;

  setPhotoFile(file);
  setPhotoPreview(URL.createObjectURL(file));

  // Reset coordinates to show loading state
  setLatitude(null);
  setLongitude(null);
  setIsLocating(true);

  try {
    // 1. Try reading real GPS metadata directly from the photo
    const gps = await exifr.gps(file);
    
    if (gps && gps.latitude && gps.longitude) {
      console.log("Extracted exact photo GPS:", gps.latitude, gps.longitude);
      setLatitude(gps.latitude);
      setLongitude(gps.longitude);
      setIsLocating(false);
      return;
    }
  } catch (err) {
    console.warn("Could not read EXIF data from photo:", err);
  }

  // 2. Fallback to device browser location if photo has no EXIF data
  detectLocation();
};

  const clearPhoto = () => {
    setPhotoFile(null);
    if (photoPreview) URL.revokeObjectURL(photoPreview);
    setPhotoPreview(null);
    setLatitude(null);
    setLongitude(null);
    setLocationError(null);
    if (fileInputRef.current)   fileInputRef.current.value   = '';
    if (cameraInputRef.current) cameraInputRef.current.value = '';
  };

  // Callback to allow adjusting location via map pin click/drag
  const handleLocationSelect = (lat: number, lng: number) => {
    setLatitude(lat);
    setLongitude(lng);
    setLocationError(null);
  };

const handleSubmit = async (e: React.FormEvent) => {
  e.preventDefault();
  setSubmitError(null);
  setSubmitSuccess(null);

  // 1. Client-side Validation
  if (!photoFile) {
    return setSubmitError('Please select or capture a photo first.');
  }
  if (latitude === null || longitude === null) {
    return setSubmitError('GPS coordinates required. Allow location access.');
  }

  setIsSubmitting(true);

  try {
    // 2. Call backend submission service
    const res = await submitReport(photoFile, latitude, longitude, locationDetails);

    const newReport = res.report;
    const reportId = newReport?.id || res.report_id || '';
    const wasteType = newReport?.waste_type || res.waste_type || 'Analyzing…';

    // 3. OPTIMISTIC UPDATE: Update local reports state immediately!
    // This guarantees your Leaflet map and list render the new pin right away
    if (newReport) {
      setReports((prevReports) => {
        // Prevent duplicate injection if report ID already exists
        const exists = prevReports.some((r) => r.id === newReport.id);
        if (exists) {
          return prevReports.map((r) => (r.id === newReport.id ? newReport : r));
        }
        return [newReport, ...prevReports];
      });
    } else {
      // Fallback: Re-fetch all reports if response object lacked complete report body
      await fetchReports();
    }

    // 4. Success UI Feedback
    if (res.is_duplicate) {
      setSubmitSuccess(`Nearby report found! Added +1 confirmation (Total: ${newReport?.confirmations || 1}).`);
    } else {
      setSubmitSuccess(`Report #${reportId} submitted! AI detected: ${wasteType}`);
    }

    // Reset form fields
    setLocationDetails('');
    clearPhoto();

    // 5. Auto-switch to 'my-reports' tab to view the map/list
    setTimeout(() => {
      setActiveTab('my-reports');
      setSubmitSuccess(null);
    }, 2500);

  } catch (err: any) {
    console.error("Submission Error:", err);
    setSubmitError(err?.response?.data?.error || err.message || 'Submission failed. Try again.');
  } finally {
    setIsSubmitting(false);
  }
};

  const stats: ReportStats = {
    total:       reports.length,
    resolved:    reports.filter(r => r.status === 'resolved').length,
    inProgress:  reports.filter(r => r.status === 'in_progress' || r.status === 'acknowledged').length,
    pending:     reports.filter(r => r.status === 'reported').length,
  };

  const filteredReports = filter === 'all' ? reports : reports.filter(r => r.status === filter);

  return (
    <div className="min-h-screen bg-[#F0FDF8] font-sans antialiased text-gray-900">
      <Lightbox imageUrl={lightboxUrl} onClose={() => setLightboxUrl(null)} />

      <Header onSignOut={onSignOut} />

      <TabNavigation activeTab={activeTab} reportsCount={reports.length} onTabChange={setActiveTab} />

      {/* Hidden File Inputs */}
      <input type="file" accept="image/*" ref={fileInputRef} onChange={handleFileChange} className="hidden" />
      <input type="file" accept="image/*" capture="environment" ref={cameraInputRef} onChange={handleFileChange} className="hidden" />

      <main className="max-w-3xl mx-auto px-6 py-8 flex flex-col gap-6">
        {/* REPORT TAB */}
        {activeTab === 'report' && (
          <ReportWasteForm
            photoPreview={photoPreview}
            photoFile={photoFile}
            latitude={latitude}
            longitude={longitude}
            isLocating={isLocating}
            locationError={locationError}
            locationDetails={locationDetails}
            isSubmitting={isSubmitting}
            submitError={submitError}
            submitSuccess={submitSuccess}
            fileInputRef={fileInputRef}
            cameraInputRef={cameraInputRef}
            onLocationDetailsChange={setLocationDetails}
            onDetectLocation={detectLocation}
            onLocationSelect={handleLocationSelect}
            onClearPhoto={clearPhoto}
            onSubmit={handleSubmit}
            onFileSelect={handleFileChange}
          />
        )}

        {/* MY REPORTS TAB */}
        {activeTab === 'my-reports' && (
          <div className="space-y-5">
            <ReportStatsCard stats={stats} />

            <div className="bg-white border border-gray-100 rounded-2xl p-4 shadow-sm">
              <h3 className="text-sm font-bold text-gray-800 mb-3 flex items-center gap-1.5">
                <MapPin className="w-4 h-4 text-emerald-500" /> My Reports Map
              </h3>
              <CitizenMap reports={reports} />
            </div>

            <div className="flex items-center justify-between gap-3 flex-wrap">
              <h3 className="text-sm font-bold text-gray-800 flex items-center gap-2">
                <BarChart2 className="w-4 h-4 text-emerald-500" /> Reports History
              </h3>
              <div className="flex items-center gap-2">
                <Filter className="w-3.5 h-3.5 text-gray-400" />
                <div className="flex gap-1 flex-wrap">
                  {(['all', 'reported', 'acknowledged', 'in_progress', 'resolved'] as FilterType[]).map((f) => (
                    <button
                      key={f}
                      onClick={() => setFilter(f)}
                      className={`px-2.5 py-1 rounded-lg text-[10px] font-bold uppercase tracking-wide transition-all cursor-pointer ${
                        filter === f
                          ? 'bg-emerald-500 text-white shadow-sm'
                          : 'bg-white border border-gray-200 text-gray-500 hover:border-emerald-300 hover:text-emerald-600'
                      }`}
                    >
                      {f.replace('_', ' ')}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {fetchError && (
              <div className="p-4 bg-red-50 border border-red-200 text-red-800 text-xs font-semibold rounded-xl flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" /> {fetchError}
                <button onClick={fetchReports} className="ml-auto text-red-600 underline cursor-pointer">
                  Retry
                </button>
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
                  {filter === 'all' ? 'No reports yet' : `No ${filter.replace('_', ' ')} reports`}
                </h3>
                <p className="text-xs text-gray-400 mt-1">
                  {filter === 'all' ? 'Submit your first waste report above!' : 'Try a different filter.'}
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {filteredReports.map((report) => (
                  <ReportItemCard key={report.id} report={report} onPreviewImage={setLightboxUrl} />
                ))}
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}