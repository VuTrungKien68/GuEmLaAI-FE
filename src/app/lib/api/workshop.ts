/**
 * Workshop/Try-On API Service
 * 
 * Centralized Workshop and AI Try-On API calls
 */

import { API_ENDPOINTS, getAuthHeaders, API_CONFIG } from './config';

export interface TryOnRequest {
  ModelBase64: string;
  GarmentBase64: string;
  Mode: string;
  GarmentType: string;
}

export interface GeminiTryOnRequest {
  Images: string[]; // Backend TryOnRequest class expects "Images" property
}

export interface TryOnResponse {
  success: boolean;
  resultImage?: string;
  message?: string;
  error?: string;
}

/**
 * Health check for backend server
 */
export const checkBackendHealth = async (): Promise<boolean> => {
  try {
    const response = await fetch(API_ENDPOINTS.WORKSHOP.HEALTH_CHECK, { 
      method: 'GET',
      signal: AbortSignal.timeout(5000), // 5 second timeout
    });
    return response.ok;
  } catch (error) {
    console.warn('Backend health check failed:', error);
    return false;
  }
};

/**
 * FASHN AI Try-On API call
 */
export const fashnTryOn = async (
  data: TryOnRequest, 
  token: string
): Promise<TryOnResponse> => {
  const response = await fetch(API_ENDPOINTS.WORKSHOP.FASHN_TRY_ON, {
    method: 'POST',
    headers: getAuthHeaders(token),
    body: JSON.stringify(data),
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.message || errorData.error || 'Try-on failed');
  }

  return response.json();
};

/**
 * Gemini Try-On API calls (both 2-image and 3-image variants)
 */
export const geminiTryOn = async (
  data: GeminiTryOnRequest, 
  token: string,
  endpoint: string
): Promise<TryOnResponse> => {
  const response = await fetch(endpoint, {
    method: 'POST',
    headers: getAuthHeaders(token),
    body: JSON.stringify(data),
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.message || errorData.error || 'Try-on failed');
  }

  return response.json();
};