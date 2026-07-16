const BASE_URL = "http://localhost:8000/api";

export interface WasteReport {
  id: number;
  citizen_name: string;
  citizen_email: string;
  photo_url: string;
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

export async function getMyReports(): Promise<FetchReportsResponse> {
  const token = localStorage.getItem("accessToken");
  if (!token) {
    throw new Error("No access token found");
  }

  const response = await fetch(`${BASE_URL}/reports/my-reports/`, {
    method: "GET",
    headers: {
      "Authorization": `Bearer ${token}`,
      "Content-Type": "application/json",
    },
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.detail || "Failed to fetch my reports");
  }

  return response.json();
}

export async function submitReport(
  photo: File,
  latitude: number,
  longitude: number,
  description: string
): Promise<any> {
  const token = localStorage.getItem("accessToken");
  if (!token) {
    throw new Error("No access token found");
  }

  const formData = new FormData();
  formData.append("photo", photo);
  formData.append("latitude", latitude.toString());
  formData.append("longitude", longitude.toString());
  formData.append("description", description);

  const response = await fetch(`${BASE_URL}/reports/submit/`, {
    method: "POST",
    headers: {
      "Authorization": `Bearer ${token}`,
    },
    body: formData,
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.error || errorData.detail || "Failed to submit report");
  }

  return response.json();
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

export async function getAllReports(): Promise<FetchReportsResponse> {
  const token = localStorage.getItem("accessToken");
  if (!token) {
    throw new Error("No access token found");
  }

  const response = await fetch(`${BASE_URL}/reports/all/`, {
    method: "GET",
    headers: {
      "Authorization": `Bearer ${token}`,
      "Content-Type": "application/json",
    },
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.detail || "Failed to fetch all reports");
  }

  return response.json();
}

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
    throw new Error(errorData.detail || "Failed to fetch heatmap data");
  }

  return response.json();
}

export async function updateStatus(
  reportId: number,
  data: { status: string }
): Promise<any> {
  const token = localStorage.getItem("accessToken");
  if (!token) {
    throw new Error("No access token found");
  }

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

