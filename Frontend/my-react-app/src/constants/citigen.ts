export const STATUS_STYLES: Record<string, { badge: string; dot: string; label: string }> = {
  resolved:     { badge: 'bg-emerald-50 border-emerald-200 text-emerald-700', dot: 'bg-emerald-500', label: 'Resolved' },
  in_progress:  { badge: 'bg-blue-50 border-blue-200 text-blue-700',         dot: 'bg-blue-500',    label: 'In Progress' },
  acknowledged: { badge: 'bg-amber-50 border-amber-200 text-amber-700',      dot: 'bg-amber-500',   label: 'Acknowledged' },
  reported:     { badge: 'bg-red-50 border-red-200 text-red-700',            dot: 'bg-red-500',     label: 'Reported' },
};

export const WASTE_EMOJI: Record<string, string> = {
  PLASTIC: '🧴', PAPER: '📄', CARDBOARD: '📦',
  METAL: '🔩', BIODEGRADABLE: '🌿', GLASS: '🍶', UNKNOWN: '🗑️',
};

export const HOW_IT_WORKS_STEPS = [
  'Take or upload a photo of the waste',
  'Photo is stored securely in Cloudinary',
  'AI classifies waste type & category',
  'Municipality schedules a cleanup dispatch',
] as const;