/**
 * Weather API Service
 * Handles all weather-related API calls
 */

import { API_CONFIG, getAuthHeaders } from './config';
import { OutfitSuggestionResponse, ForecastResponse } from '@/app/types/weather';

const API_BASE_URL = API_CONFIG.BASE_URLS.BACKEND;

/**
 * Get outfit suggestions based on current weather at user's location
 */
export const getWeatherOutfitSuggestions = async (
  latitude: number,
  longitude: number,
  token: string
): Promise<OutfitSuggestionResponse> => {
  const url = `${API_BASE_URL}/api/Weather/suggest-outfits?latitude=${latitude}&longitude=${longitude}`;

  const response = await fetch(url, {
    method: 'GET',
    headers: getAuthHeaders(token),
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.error || 'Failed to fetch weather outfit suggestions');
  }

  return response.json();
};

/**
 * Get current weather by GPS coordinates
 */
export const getCurrentWeather = async (
  latitude: number,
  longitude: number,
  token: string
) => {
  const url = `${API_BASE_URL}/api/Weather/current-location?latitude=${latitude}&longitude=${longitude}`;

  const response = await fetch(url, {
    method: 'GET',
    headers: getAuthHeaders(token),
  });

  if (!response.ok) {
    throw new Error('Failed to fetch current weather');
  }

  return response.json();
};

export const getForecastByLocation = async (
  latitude: number,
  longitude: number,
  token: string
): Promise<ForecastResponse> => {
  if (latitude < -90 || latitude > 90) {
    throw new Error('Invalid latitude. Must be between -90 and 90.');
  }

  if (longitude < -180 || longitude > 180) {
    throw new Error('Invalid longitude. Must be between -180 and 180.');
  }

  const url = `${API_BASE_URL}/api/Weather/forecast-location?latitude=${latitude}&longitude=${longitude}`;

  const response = await fetch(url, {
    method: 'GET',
    headers: getAuthHeaders(token),
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(
      errorData.error || 'Failed to fetch forecast data for this location'
    );
  }

  return response.json();
};

/**
 * Helper function to request user's geolocation
 */
export const getUserLocation = (): Promise<GeolocationPosition> => {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) {
      reject(new Error('Geolocation is not supported by your browser'));
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => resolve(position),
      (error) => {
        switch (error.code) {
          case error.PERMISSION_DENIED:
            reject(new Error('Location permission denied. Please enable location access.'));
            break;
          case error.POSITION_UNAVAILABLE:
            reject(new Error('Location information is unavailable.'));
            break;
          case error.TIMEOUT:
            reject(new Error('Location request timed out.'));
            break;
          default:
            reject(new Error('An unknown error occurred.'));
        }
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 0,
      }
    );
  });
};