
import API_ENDPOINTS from './config';
import { apiFetch } from '../apiFetch';
import { CalendarData } from '@/app/(calendar)/calendar/types';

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

export default {
  fetchUserCalendar,
  updateUserCalendar,
};
