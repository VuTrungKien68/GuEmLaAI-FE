/**
 * Authentication API Service
 * 
 * Centralized authentication API calls
 */

import { API_ENDPOINTS, getAuthHeaders, API_CONFIG } from './config';

export interface LoginRequest {
  email: string;
  password: string;
}

export interface RegisterRequest {
  email: string;
  password: string;
  confirmPassword?: string;
  firstName?: string;
  lastName?: string;
}

export interface AuthResponse {
  success: boolean;
  token?: string;
  message?: string;
  user?: any;
  accessToken?: string;
  displayName?: string;
  id?: number;
  role?: number;
  referralCode?: string;
  referralStatus?: string;
  referredById?: number;
  itemUploadCount?: number;
  outfitUploadCount?: number;
  virtualTryOnUsedCount?: number;
}

/**
 * Register a new user
 */
export const register = async (data: RegisterRequest): Promise<AuthResponse> => {
  const response = await fetch(API_ENDPOINTS.AUTH.REGISTER, {
    method: 'POST',
    headers: API_CONFIG.DEFAULT_HEADERS,
    body: JSON.stringify(data),
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.message || 'Registration failed');
  }

  return response.json();
};

/**
 * Login user
 */
export const login = async (data: LoginRequest): Promise<AuthResponse> => {
  const response = await fetch(API_ENDPOINTS.AUTH.LOGIN, {
    method: 'POST',
    headers: API_CONFIG.DEFAULT_HEADERS,
    body: JSON.stringify(data),
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.message || 'Login failed');
  }

  return response.json();
};

/**
 * Legacy login (keeping for compatibility)
 */
export const legacyLogin = async (data: LoginRequest): Promise<AuthResponse> => {
  const response = await fetch(API_ENDPOINTS.AUTH.LEGACY_LOGIN, {
    method: 'POST',
    headers: API_CONFIG.DEFAULT_HEADERS,
    body: JSON.stringify(data),
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.message || 'Login failed');
  }

  return response.json();
};

/**
 * Logout user
 */
export const logout = async (): Promise<void> => {
  await fetch(API_ENDPOINTS.AUTH.LOGOUT, { method: 'POST' });
};

/**
 * Get current user info
 */
export const getCurrentUser = async (): Promise<any> => {
  const response = await fetch(API_ENDPOINTS.AUTH.ME);
  
  if (!response.ok) {
    throw new Error('Failed to get user info');
  }
  
  return response.json();
};

/**
 * Redirect to Google OAuth
 */
export const loginWithGoogle = (returnUrl: string = '/'): void => {
  const params = new URLSearchParams({ returnUrl });
  window.location.href = `${API_ENDPOINTS.AUTH.GOOGLE_LOGIN}?${params.toString()}`;
};