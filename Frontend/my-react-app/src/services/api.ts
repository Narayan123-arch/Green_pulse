const BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:8000/api";

// ==========================================
// Types & Interfaces
// ==========================================

export interface WasteReport {
  id: number;
  citizen_name: string;
  citizen_email: string;
  photo_url: string;
  bounded_photo_url?: string;
  latitude: number;
  longitude: number;
  waste_type: string;
  category: string;
  confidence: number;
  needs_review: boolean;
  description: string;
  status: "reported" | "acknowledged" | "in_progress" | "resolved";
  confirmations: number;
  created_at: string;
  updated_at: string;
  resolved_at: string | null;
}

export interface FetchReportsResponse {
  success: boolean;
  count: number;
  reports: WasteReport[];
}

export interface SubmitReportResponse {
  success: boolean;
  message: string;
  report: WasteReport;
  report_id?: number;
  waste_type?: string;
  is_duplicate?: boolean;
}

export interface HeatmapPoint {
  lat: number;
  lng: number;
  waste_type: string;
  category: string;
  intensity: number;
}

export interface HeatmapResponse {
  success: boolean;
  count: number;
  data: HeatmapPoint[];
}

// ==========================================
// Helper Functions
// ==========================================

/**
 * Retrieves the JWT access token from localStorage.
 */
function getAuthToken(): string {
  const token = localStorage.getItem("accessToken");
  if (!token) {
    throw new Error("No access token found. Please log in.");
  }
  return token;
}

// ==========================================
// API Functions
// ==========================================

/**
 * Fetch all waste reports submitted by the logged-in citizen.
 */
export async function getMyReports(): Promise<FetchReportsResponse> {
  const token = getAuthToken();

  const response = await fetch(`${BASE_URL}/reports/my-reports/`, {
    method: "GET",
    headers: {
      "Authorization": `Bearer ${token}`,
      "Content-Type": "application/json",
    },
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.error || errorData.detail || "Failed to fetch my reports");
  }

  return response.json();
}

/**
 * Submit a new waste report with a photo, GPS location, and optional description.
 * Form Data is sent as `multipart/form-data`.
 */
export async function submitReport(
  photo: File,
  latitude: number,
  longitude: number,
  description: string = ""
): Promise<SubmitReportResponse> {
  const token = getAuthToken();

  const formData = new FormData();
  formData.append("photo", photo);
  formData.append("latitude", latitude.toString());
  formData.append("longitude", longitude.toString());
  formData.append("description", description);

  const response = await fetch(`${BASE_URL}/reports/submit/`, {
    method: "POST",
    headers: {
      "Authorization": `Bearer ${token}`,
      // Note: Do NOT set Content-Type header here; 
      // the browser automatically sets 'multipart/form-data' with boundary
    },
    body: formData,
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.error || errorData.detail || "Failed to submit report");
  }

  return response.json();
}

/**
 * Fetch all waste reports in the system (used for Admin Dashboard & management).
 */
export async function getAllReports(): Promise<FetchReportsResponse> {
  const token = getAuthToken();

  const response = await fetch(`${BASE_URL}/reports/all/`, {
    method: "GET",
    headers: {
      "Authorization": `Bearer ${token}`,
      "Content-Type": "application/json",
    },
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.error || errorData.detail || "Failed to fetch all reports");
  }

  return response.json();
}

/**
 * Fetch spatial coordinates and waste intensity for Leaflet/Google Maps heatmap rendering.
 */
export async function getHeatmap(): Promise<HeatmapResponse> {
  const token = localStorage.getItem("accessToken");
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };
  
  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }

  const response = await fetch(`${BASE_URL}/reports/heatmap/`, {
    method: "GET",
    headers,
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.error || errorData.detail || "Failed to fetch heatmap data");
  }

  return response.json();
}

/**
 * Update report status (e.g., 'acknowledged', 'in_progress', 'resolved').
 */
export async function updateStatus(
  reportId: number,
  data: { status: "reported" | "acknowledged" | "in_progress" | "resolved" }
): Promise<SubmitReportResponse> {
  const token = getAuthToken();

  const response = await fetch(`${BASE_URL}/reports/update-status/${reportId}/`, {
    method: "PATCH",
    headers: {
      "Authorization": `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(data),
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.error || errorData.detail || "Failed to update report status");
  }

  return response.json();
}

/**
 * Delete a waste report by ID.
 */
export async function deleteReport(reportId: number): Promise<{ success: boolean; message: string }> {
  const token = getAuthToken();

  const response = await fetch(`${BASE_URL}/reports/delete/${reportId}/`, {
    method: "DELETE",
    headers: {
      "Authorization": `Bearer ${token}`,
      "Content-Type": "application/json",
    },
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.error || errorData.detail || "Failed to delete report");
  }

  return response.json();
}