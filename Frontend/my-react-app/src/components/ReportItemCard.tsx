import React from 'react';
import { Eye, Image as ImageIcon, MapPin, Clock } from 'lucide-react';
import type { WasteReport } from '../services/api';
import { STATUS_STYLES, WASTE_EMOJI } from '../constants/citizen';

interface ReportItemCardProps {
  report: WasteReport;
  onPreviewImage: (url: string) => void;
}

export const ReportItemCard: React.FC<ReportItemCardProps> = ({ report, onPreviewImage }) => {
  const st = STATUS_STYLES[report.status] || STATUS_STYLES.reported;

  return (
    <div className="bg-white border border-gray-100 rounded-2xl p-4 shadow-sm flex gap-4 hover:shadow-md transition-shadow">
      {/* Thumbnail */}
      <div
        className="w-24 h-24 sm:w-28 sm:h-28 bg-gray-100 rounded-xl overflow-hidden shrink-0 border border-gray-50 relative group cursor-pointer"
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

          <div className="text-xs text-gray-500 font-medium mb-2">
            Type: <span className="text-gray-800 capitalize">{report.waste_type.toLowerCase()}</span>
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
};