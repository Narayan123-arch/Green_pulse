import React, { type RefObject } from 'react';
import { Camera, Upload, MapPin, RefreshCw, Sparkles, X, CheckCircle2, AlertCircle, Image as ImageIcon } from 'lucide-react';
import { HOW_IT_WORKS_STEPS } from '../constants/citizen';

interface ReportWasteFormProps {
  photoPreview: string | null;
  photoFile: File | null;
  latitude: number | null;
  longitude: number | null;
  isLocating?: boolean;
  locationError: string | null;
  locationDetails: string;
  isSubmitting: boolean;
  submitError: string | null;
  submitSuccess: string | null;
  fileInputRef: RefObject<HTMLInputElement | null>;
  cameraInputRef: RefObject<HTMLInputElement | null>;
  onLocationDetailsChange: (val: string) => void;
  onDetectLocation: () => void;
  onLocationSelect?: (lat: number, lng: number) => void;
  onClearPhoto: () => void;
  onSubmit: (e: React.FormEvent) => void;
  onFileSelect: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onOpenCamera?: () => void;
}

export const ReportWasteForm: React.FC<ReportWasteFormProps> = ({
  photoPreview,
  photoFile,
  latitude,
  longitude,
  isLocating,
  locationError,
  locationDetails,
  isSubmitting,
  submitError,
  submitSuccess,
  fileInputRef,
  cameraInputRef,
  onLocationDetailsChange,
  onDetectLocation,
  onClearPhoto,
  onSubmit,
  onOpenCamera,
}) => {
  return (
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

      <form onSubmit={onSubmit} className="space-y-5">
        {/* Photo upload area */}
        {!photoPreview ? (
          <div className="grid grid-cols-2 gap-4">
            <button
              type="button"
              onClick={() => (onOpenCamera ? onOpenCamera() : cameraInputRef.current?.click())}
              className="border-2 border-dashed border-emerald-200 hover:border-emerald-400 rounded-xl py-10 flex flex-col items-center gap-2.5 bg-emerald-50/30 hover:bg-emerald-50/60 transition-all cursor-pointer group"
            >
              <div className="w-11 h-11 bg-white shadow border border-emerald-100 rounded-xl flex items-center justify-center text-emerald-400 group-hover:text-emerald-600 transition-colors">
                <Camera className="w-5 h-5" />
              </div>
              <span className="text-xs font-bold text-gray-700">Take Photo</span>
              <span className="text-[10px] text-gray-400">Use your camera</span>
            </button>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="border-2 border-dashed border-emerald-200 hover:border-emerald-400 rounded-xl py-10 flex flex-col items-center gap-2.5 bg-emerald-50/30 hover:bg-emerald-50/60 transition-all cursor-pointer group"
            >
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
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="px-3 py-1.5 bg-white/90 text-gray-800 text-xs font-bold rounded-lg cursor-pointer hover:bg-white transition-colors"
              >
                Change Photo
              </button>
            </div>
            <button
              type="button"
              onClick={onClearPhoto}
              className="absolute top-3 right-3 p-1.5 bg-gray-900/75 hover:bg-gray-900 text-white rounded-full transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
            <div className="absolute bottom-3 left-3 bg-black/60 text-white text-[10px] font-semibold px-2 py-1 rounded-lg flex items-center gap-1">
              <ImageIcon className="w-3 h-3" /> {photoFile?.name}
            </div>
          </div>
        )}

        {/* GPS Status Row */}
        <div className="bg-gray-50 border border-gray-100 rounded-xl p-3.5 flex justify-between items-center">
          <div className="flex items-center gap-2 text-xs text-gray-600">
            <MapPin className="w-4 h-4 text-emerald-500 shrink-0" />
            {isLocating ? (
              <span className="font-semibold text-amber-600 animate-pulse">Detecting GPS location…</span>
            ) : latitude !== null && longitude !== null ? (
              <span className="font-semibold text-emerald-700">
                GPS: {latitude.toFixed(5)}, {longitude.toFixed(5)}
              </span>
            ) : (
              <span className="font-semibold text-gray-400">Upload photo or click refresh to fetch location</span>
            )}
          </div>
          <button
            type="button"
            onClick={onDetectLocation}
            className="text-[10px] font-bold text-emerald-600 hover:underline flex items-center gap-1 cursor-pointer"
          >
            <RefreshCw className={`w-3 h-3 ${isLocating ? 'animate-spin' : ''}`} /> Refresh
          </button>
        </div>
        {locationError && <p className="text-[10px] text-amber-600 font-medium -mt-2">⚠️ {locationError}</p>}

        {/* Description Field */}
        <div>
          <label className="text-xs font-bold text-gray-700 block mb-1.5">
            Location Details <span className="text-gray-400 font-normal">(optional)</span>
          </label>
          <input
            type="text"
            value={locationDetails}
            onChange={(e) => onLocationDetailsChange(e.target.value)}
            placeholder="e.g., Behind the park bench, near the blue dumpster…"
            className="w-full px-3.5 py-2.5 text-xs bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 font-medium text-gray-800 placeholder:text-gray-400 transition-all"
          />
        </div>

        {/* Submit Button */}
        <button
          type="submit"
          disabled={isSubmitting || !photoFile || latitude === null || longitude === null}
          className="w-full py-3 bg-gradient-to-r from-emerald-500 to-emerald-600 disabled:opacity-50 hover:from-emerald-600 hover:to-emerald-700 text-white font-bold text-sm rounded-xl transition-all flex items-center justify-center gap-2 shadow-lg shadow-emerald-500/20 active:scale-[0.99] cursor-pointer"
        >
          <Sparkles className={`w-4 h-4 ${isSubmitting ? 'animate-spin' : ''}`} />
          {isSubmitting ? 'Uploading & Submitting…' : 'Submit Report'}
        </button>
      </form>

      {/* How it works section */}
      <div className="mt-6 pt-6 border-t border-gray-50">
        <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-4">How it works</p>
        <ol className="space-y-3">
          {HOW_IT_WORKS_STEPS.map((step: string, i: number) => (
            <li key={i} className="flex items-center gap-3 text-xs font-semibold text-gray-600">
              <div className="w-6 h-6 rounded-full bg-emerald-500 text-white font-extrabold flex items-center justify-center text-[11px] shrink-0">
                {i + 1}
              </div>
              {step}
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
};