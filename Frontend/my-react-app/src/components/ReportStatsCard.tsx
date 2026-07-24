import React from 'react';
import { FileText, TrendingUp, Award, CheckCircle2 } from 'lucide-react';
import type { ReportStats } from '../types/citizen';

interface ReportStatsCardProps {
  stats: ReportStats;
}

export const ReportStatsCard: React.FC<ReportStatsCardProps> = ({ stats }) => {
  const statItems = [
    { icon: FileText,     label: 'Total',       value: stats.total,      color: 'text-indigo-600', bg: 'bg-indigo-50',  border: 'border-indigo-100' },
    { icon: TrendingUp,   label: 'Pending',     value: stats.pending,    color: 'text-red-600',    bg: 'bg-red-50',     border: 'border-red-100'    },
    { icon: Award,        label: 'In Progress', value: stats.inProgress, color: 'text-blue-600',   bg: 'bg-blue-50',    border: 'border-blue-100'   },
    { icon: CheckCircle2, label: 'Resolved',    value: stats.resolved,   color: 'text-emerald-600',bg: 'bg-emerald-50', border: 'border-emerald-100'},
  ];

  return (
    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
      {statItems.map(({ icon: Icon, label, value, color, bg, border }) => (
        <div key={label} className={`${bg} ${border} border rounded-2xl p-4 flex flex-col gap-1`}>
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold text-gray-500 uppercase tracking-wide">{label}</span>
            <Icon className={`w-4 h-4 ${color}`} />
          </div>
          <span className={`text-2xl font-extrabold ${color}`}>{value}</span>
        </div>
      ))}
    </div>
  );
};