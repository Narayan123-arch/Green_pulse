export const STATUS_STYLES: Record<string, { badge: string; dot: string; label: string; step: number }> = {
  reported:     { badge: 'bg-rose-50 border-rose-200 text-rose-700',       dot: 'bg-rose-500',    label: 'Report Submitted', step: 1 },
  acknowledged: { badge: 'bg-amber-50 border-amber-200 text-amber-700',   dot: 'bg-amber-500',   label: 'Acknowledged',     step: 2 },
  in_progress:  { badge: 'bg-blue-50 border-blue-200 text-blue-700',      dot: 'bg-blue-500',    label: 'In Progress',      step: 3 },
  resolved:     { badge: 'bg-emerald-50 border-emerald-200 text-emerald-700', dot: 'bg-emerald-500', label: 'Resolved',        step: 4 },
};

export const HOW_IT_WORKS_STEPS = [
  'Take or capture a photo of the waste location',
  'GPS location is automatically recorded',
  'Submit report & receive instant acknowledgement',
  'Track progress in real-time as team cleans up',
] as const;