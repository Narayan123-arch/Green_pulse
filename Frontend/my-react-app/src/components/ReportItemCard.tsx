import React from 'react';
import { Eye, Image as ImageIcon, MapPin, Clock, CheckCircle2, CircleDashed, ShieldCheck, Truck } from 'lucide-react';
import type { WasteReport } from '../services/api';
import { STATUS_STYLES } from '../constants/citizen';

interface ReportItemCardProps {
  report: WasteReport;
  onPreviewImage: (url: string) => void;
}

const STEPS = [
  { key: 'reported',     label: 'Submitted',   icon: CircleDashed },
  { key: 'acknowledged', label: 'Acknowledged',icon: ShieldCheck },
  { key: 'in_progress',  label: 'In Progress', icon: Truck },
  { key: 'resolved',     label: 'Resolved',    icon: CheckCircle2 },
];

export const ReportItemCard: React.FC<ReportItemCardProps> = ({ report, onPreviewImage }) => {
  const currentStatusKey = report.status?.toLowerCase() || 'reported';
  const currentStyle = STATUS_STYLES[currentStatusKey] || STATUS_STYLES.reported;
  const currentStepNum = currentStyle.step || 1;

  return (
    <div className="bg-white border border-gray-100 rounded-2xl p-4 shadow-sm flex flex-col sm:flex-row gap-4 hover:shadow-md transition-shadow">
      {/* Thumbnail */}
      <div
        className="w-full sm:w-28 sm:h-28 h-40 bg-gray-100 rounded-xl overflow-hidden shrink-0 border border-gray-50 relative group cursor-pointer"
        onClick={() => report.photo_url && onPreviewImage(report.photo_url)}
      >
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
      </div>

      {/* Info & Progress */}
      <div className="flex-1 flex flex-col justify-between min-w-0">
        <div>
          <div className="flex items-center justify-between gap-2 mb-2 flex-wrap">
            <span className="text-xs font-extrabold text-gray-900">Report #{report.id}</span>
            <span className={`px-2.5 py-0.5 rounded-full text-[9px] font-extrabold uppercase tracking-wide border flex items-center gap-1.5 ${currentStyle.badge}`}>
              <span className={`w-1.5 h-1.5 rounded-full ${currentStyle.dot} inline-block`} />
              {currentStyle.label}
            </span>
          </div>

          {report.description && (
            <p className="text-[11px] text-gray-500 italic bg-gray-50 px-2 py-1 rounded-lg border border-gray-100 truncate mb-3">
              "{report.description}"
            </p>
          )}

          {/* Progress Tracker Bar */}
          <div className="my-3 bg-gray-50/80 border border-gray-100 rounded-xl p-2.5">
            <div className="text-[10px] font-extrabold text-gray-400 uppercase tracking-wider mb-2 flex justify-between">
              <span>Report Progress</span>
              <span className="text-emerald-600 font-bold">
                {currentStatusKey === 'resolved' ? 'Completed' : `Step ${currentStepNum} of 4`}
              </span>
            </div>
            <div className="grid grid-cols-4 gap-1.5 relative">
              {STEPS.map((s, idx) => {
                const stepNum = idx + 1;
                const isPassed = currentStepNum >= stepNum;
                const isCurrent = currentStepNum === stepNum;
                const IconComponent = s.icon;

                return (
                  <div key={s.key} className="flex flex-col items-center gap-1 text-center">
                    <div
                      className={`w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-bold transition-all ${
                        isCurrent
                          ? 'bg-emerald-500 text-white ring-4 ring-emerald-100 shadow-sm'
                          : isPassed
                          ? 'bg-emerald-100 text-emerald-700'
                          : 'bg-gray-200 text-gray-400'
                      }`}
                    >
                      <IconComponent className="w-3.5 h-3.5" />
                    </div>
                    <span
                      className={`text-[9px] leading-tight font-semibold ${
                        isCurrent
                          ? 'text-emerald-700 font-bold'
                          : isPassed
                          ? 'text-gray-700'
                          : 'text-gray-400'
                      }`}
                    >
                      {s.label}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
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
};