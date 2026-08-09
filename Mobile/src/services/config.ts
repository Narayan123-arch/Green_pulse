import AsyncStorage from '@react-native-async-storage/async-storage';

// Default backend API URL pointing to the local Django server IP
export const DEFAULT_API_BASE_URL = 'http://10.51.12.107:8000/api';

const CUSTOM_API_URL_KEY = '@safa_city_api_base_url';

export async function getApiBaseUrl(): Promise<string> {
  try {
    const customUrl = await AsyncStorage.getItem(CUSTOM_API_URL_KEY);
    if (customUrl) {
      // If cached URL points to outdated IP 192.168.1.24, automatically reset to current DEFAULT_API_BASE_URL
      if (customUrl.includes('192.168.1.24')) {
        await AsyncStorage.removeItem(CUSTOM_API_URL_KEY);
        return DEFAULT_API_BASE_URL;
      }
      return customUrl;
    }
  } catch (error) {
    console.warn('Error reading custom API URL from storage:', error);
  }
  return DEFAULT_API_BASE_URL;
}

export async function setCustomApiBaseUrl(url: string): Promise<void> {
  try {
    let formattedUrl = url.trim();
    if (formattedUrl.endsWith('/')) {
      formattedUrl = formattedUrl.slice(0, -1);
    }
    if (!formattedUrl.endsWith('/api')) {
      formattedUrl = `${formattedUrl}/api`;
    }
    await AsyncStorage.setItem(CUSTOM_API_URL_KEY, formattedUrl);
  } catch (error) {
    console.error('Error saving custom API URL to storage:', error);
  }
}

export async function resetCustomApiBaseUrl(): Promise<void> {
  try {
    await AsyncStorage.removeItem(CUSTOM_API_URL_KEY);
  } catch (error) {
    console.error('Error resetting API URL:', error);
  }
}

