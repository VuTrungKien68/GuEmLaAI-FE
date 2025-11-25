
import API_ENDPOINTS from './config';
import { apiFetch } from '../apiFetch';
import { CalendarData, OutfitDetailsResponse } from '@/app/(calendar)/calendar/types';

export const fetchUserCalendar = async (): Promise<CalendarData> => {
  try {

    const token = localStorage.getItem('accessToken');

    const headers: HeadersInit = {
      'Content-Type': 'application/json',
    };

    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    const response = await fetch(API_ENDPOINTS.CALENDAR.GET_MY_CALENDAR, {
      method: 'GET',
      headers,
    });

    if (response.status === 401) {
      localStorage.removeItem('accessToken');
      localStorage.removeItem('user');

      if (typeof window !== 'undefined') {
        window.location.href = '/login';
      }
      throw new Error('Your session has expired. Please log in again.');
    }

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.error || `Failed to fetch calendar: ${response.statusText}`);
    }

    const data = await response.json();

    // Parse the JSON string if it's a string, otherwise return as is
    const calendarData = typeof data.calendarJson === 'string'
      ? JSON.parse(data.calendarJson)
      : data.calendarJson;

    return calendarData as CalendarData;
  } catch (error) {
    throw error;
  }
};

export const updateUserCalendar = async (
  calendarData: CalendarData
): Promise<CalendarData> => {
  try {
    const token = localStorage.getItem('accessToken');

    const headers: HeadersInit = {
      'Content-Type': 'application/json',
    };

    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    const response = await fetch(API_ENDPOINTS.CALENDAR.UPDATE_CALENDAR, {
      method: 'PUT',
      headers,
      body: JSON.stringify({
        jsonTemplate: JSON.stringify(calendarData),
      }),
    });

    // Handle 401 Unauthorized
    if (response.status === 401) {
      localStorage.removeItem('accessToken');
      localStorage.removeItem('user');

      if (typeof window !== 'undefined') {
        window.location.href = '/login';
      }
      throw new Error('Your session has expired. Please log in again.');
    }

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.error || `Failed to update calendar: ${response.statusText}`);
    }

    const data = await response.json();

    const updatedCalendar = typeof data.calendarJson === 'string'
      ? JSON.parse(data.calendarJson)
      : data.calendarJson;

    return updatedCalendar as CalendarData;
  } catch (error) {
    throw error;
  }
};

export const getAssociatedItemsFromOutfit = async (
  outfitId: number
): Promise<OutfitDetailsResponse> => {
  try {
    const token = localStorage.getItem('accessToken');

    const headers: HeadersInit = {
      'Content-Type': 'application/json',
    };

    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    const endpoint = API_ENDPOINTS.CALENDAR.GET_ASSOCIATED_ITEMS_FROM_OUTFITS(outfitId);
    console.log(`🔗 API Endpoint: ${endpoint}`);
    console.log(`🔐 Token exists: ${!!token}`);

    const response = await fetch(endpoint, {
      method: 'GET',
      headers,
    });

    console.log(`📊 Response Status: ${response.status} ${response.statusText}`);

    if (response.status === 401) {
      localStorage.removeItem('accessToken');
      localStorage.removeItem('user');

      if (typeof window !== 'undefined') {
        window.location.href = '/login';
      }
      throw new Error('Your session has expired. Please log in again.');
    }

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      console.error("❌ API Error Response:", errorData);

      // Build more informative error message
      let errorMessage = errorData.error || errorData.message || `Failed to fetch outfit details: ${response.statusText}`;

      if (response.status === 404) {
        errorMessage = "Outfit not found or has no associated items. It may have been deleted.";
      }

      throw new Error(`${response.status} - ${errorMessage}`);
    }

    const data = await response.json();
    console.log("✅ API Response Data:", data);
    return data as OutfitDetailsResponse;
  } catch (error) {
    throw error;
  }
};

export default {
  fetchUserCalendar,
  updateUserCalendar,
  getAssociatedItemsFromOutfit,
};