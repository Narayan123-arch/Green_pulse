import AsyncStorage from '@react-native-async-storage/async-storage';
import { getApiBaseUrl } from './config';

export const TOKEN_KEY = '@safa_city_access_token';
export const REFRESH_TOKEN_KEY = '@safa_city_refresh_token';
export const USER_INFO_KEY = '@safa_city_user_info';

export interface UserProfile {
  id?: number;
  username: string;
  email: string;
  role?: string;
}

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
  status: 'reported' | 'acknowledged' | 'in_progress' | 'resolved';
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
  duplicate_type?: string;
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

// Token & Storage Management
export async function getStoredToken(): Promise<string | null> {
  try {
    return await AsyncStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export async function getStoredUser(): Promise<UserProfile | null> {
  try {
    const raw = await AsyncStorage.getItem(USER_INFO_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export async function logoutUser(): Promise<void> {
  try {
    await AsyncStorage.multiRemove([TOKEN_KEY, REFRESH_TOKEN_KEY, USER_INFO_KEY]);
  } catch (error) {
    console.error('Error logging out user:', error);
  }
}

// Authentication APIs
export async function loginUser(emailOrUsername: string, password: string): Promise<{ access: string; refresh: string }> {
  const baseUrl = await getApiBaseUrl();
  const response = await fetch(`${baseUrl}/login/`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      username: emailOrUsername,
      email: emailOrUsername,
      password,
    }),
  });

  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.error || data.detail || 'Invalid login credentials');
  }

  await AsyncStorage.setItem(TOKEN_KEY, data.access);
  if (data.refresh) {
    await AsyncStorage.setItem(REFRESH_TOKEN_KEY, data.refresh);
  }

  // Attempt to fetch and save user profile immediately
  try {
    const profile = await getProfile(data.access);
    await AsyncStorage.setItem(USER_INFO_KEY, JSON.stringify(profile));
  } catch (err) {
    console.warn('Could not fetch user profile on login:', err);
  }

  return data;
}

export async function registerUser(
  username: string,
  email: string,
  password: string,
  confirmPassword?: string,
  role: string = 'citizen'
) {
  const baseUrl = await getApiBaseUrl();

  // Format valid Django username (no spaces or special chars)
  let cleanUsername = username.trim().toLowerCase().replace(/[^a-z0-9_]/g, '_');
  if (!cleanUsername) {
    cleanUsername = email.split('@')[0].toLowerCase().replace(/[^a-z0-9_]/g, '_');
  }

  const response = await fetch(`${baseUrl}/register/`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      username: cleanUsername,
      email: email.trim(),
      password,
      password2: confirmPassword || password,
      role,
    }),
  });

  const data = await response.json();
  if (!response.ok) {
    let errorMessage = 'Registration failed';
    if (data && typeof data === 'object') {
      const messages = Object.entries(data).map(([field, err]) => {
        const fieldStr = field === 'detail' || field === 'error' ? '' : `${field}: `;
        const errStr = Array.isArray(err) ? err.join(', ') : String(err);
        return `${fieldStr}${errStr}`;
      });
      if (messages.length > 0) errorMessage = messages.join(' | ');
    }
    throw new Error(errorMessage);
  }

  return data;
}

export async function loginWithGoogle(payload: {
  id_token?: string;
  email?: string;
  name?: string;
  otp?: string;
}): Promise<{ requires_verification?: boolean; email?: string; access?: string; refresh?: string }> {
  const baseUrl = await getApiBaseUrl();
  const response = await fetch(`${baseUrl}/google/`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.error || data.detail || 'Google authentication failed');
  }

  if (data.requires_verification) {
    return { requires_verification: true, email: data.email || payload.email };
  }

  if (!data.tokens) {
    throw new Error('Google authentication response invalid');
  }

  const { access, refresh } = data.tokens;
  await AsyncStorage.setItem(TOKEN_KEY, access);
  if (refresh) {
    await AsyncStorage.setItem(REFRESH_TOKEN_KEY, refresh);
  }

  if (data.user) {
    await AsyncStorage.setItem(USER_INFO_KEY, JSON.stringify(data.user));
  }

  return { access, refresh };
}

export async function getProfile(authToken?: string): Promise<UserProfile> {
  const baseUrl = await getApiBaseUrl();
  const token = authToken || (await getStoredToken());
  if (!token) {
    throw new Error('Not authenticated');
  }

  const response = await fetch(`${baseUrl}/profile/`, {
    method: 'GET',
    headers: {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
  });

  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.error || data.detail || 'Failed to fetch user profile');
  }

  return data;
}

// Waste Reports APIs
export async function getMyReports(): Promise<FetchReportsResponse> {
  const baseUrl = await getApiBaseUrl();
  const token = await getStoredToken();
  if (!token) {
    throw new Error('Not authenticated');
  }

  const response = await fetch(`${baseUrl}/reports/my-reports/`, {
    method: 'GET',
    headers: {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
  });

  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.error || data.detail || 'Failed to fetch your reports');
  }

  return data;
}

export async function submitReport(
  photoUri: string,
  latitude: number,
  longitude: number,
  description: string = ''
): Promise<SubmitReportResponse> {
  const baseUrl = await getApiBaseUrl();
  const token = await getStoredToken();
  if (!token) {
    throw new Error('Not authenticated');
  }

  const formData = new FormData();
  const fileExtension = photoUri.split('.').pop() || 'jpg';

  formData.append('photo', {
    uri: photoUri,
    name: `waste_report_${Date.now()}.${fileExtension}`,
    type: `image/${fileExtension === 'png' ? 'png' : 'jpeg'}`,
  } as any);

  formData.append('latitude', latitude.toString());
  formData.append('longitude', longitude.toString());
  formData.append('description', description);

  const response = await fetch(`${baseUrl}/reports/submit/`, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${token}`,
      // Note: Header Content-Type is omitted so FormData boundary is set automatically
    },
    body: formData,
  });

  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.error || data.detail || 'Failed to submit waste report');
  }

  return data;
}

export async function getHeatmap(): Promise<HeatmapResponse> {
  const baseUrl = await getApiBaseUrl();
  const token = await getStoredToken();

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const response = await fetch(`${baseUrl}/reports/heatmap/`, {
    method: 'GET',
    headers,
  });

  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.error || data.detail || 'Failed to fetch heatmap data');
  }

  return data;
}
