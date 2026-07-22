import { WasteReport } from '../services/api';

export interface CitizenDashboardProps {
  onSignOut?: () => void;
}

export type TabType = 'report' | 'my-reports';
export type FilterType = 'all' | 'reported' | 'acknowledged' | 'in_progress' | 'resolved';

export interface ReportStats {
  total: number;
  resolved: number;
  inProgress: number;
  pending: number;
}