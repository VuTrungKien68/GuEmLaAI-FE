/**
 * API Request Wrapper with Token Validation
 * 
 * Provides a fetch wrapper that automatically validates tokens before making requests
 * and handles token expiration errors
 */

import { isTokenExpired, clearAuthData, refreshAccessToken } from './tokenUtils';

export interface FetchOptions extends RequestInit {
  requiresAuth?: boolean;
}

const withAuthHeader = (options: RequestInit, token?: string): RequestInit => {
  if (!token) return options;
  const headers = new Headers(options.headers || {});
  headers.set('Authorization', `Bearer ${token}`);
  return { ...options, headers };
};

/**
 * Enhanced fetch that validates token before making authenticated requests
 * Automatically redirects to login if token is expired
 */
export const apiFetch = async (
  url: string,
  options: FetchOptions = {}
): Promise<Response> => {
  const { requiresAuth = false, ...fetchOptions } = options;
  let authToken = localStorage.getItem('accessToken') || undefined;

  // If token is missing or expired, try to refresh before proceeding
  if (requiresAuth) {
    if (!authToken || isTokenExpired(authToken)) {
      const refreshed = await refreshAccessToken();
      if (!refreshed) {
        console.error('🔒 Token missing or expired and refresh failed');
        clearAuthData();

        if (typeof window !== 'undefined') {
          alert('Your session has expired. Please log in again.');
          window.location.href = '/login';
        }

        throw new Error('Authentication required. Please log in.');
      }
      authToken = refreshed;
    }
  }

  // If authentication is required, validate token
  const initialRequestOptions = requiresAuth
    ? withAuthHeader(fetchOptions, authToken)
    : fetchOptions;

  try {
    let response = await fetch(url, initialRequestOptions);
    // If unauthorized, try a one-time refresh and retry
    if (response.status === 401 && requiresAuth) {
      const refreshed = await refreshAccessToken();
      if (refreshed) {
        const retryOptions = withAuthHeader(fetchOptions, refreshed);
        response = await fetch(url, retryOptions);
      }
    }

    if (response.status === 401) {
      console.error('🔒 Received 401 Unauthorized - token may be invalid');
      clearAuthData();

      if (typeof window !== 'undefined') {
        alert('Your session has expired. Please log in again.');
        window.location.href = '/login';
      }

      throw new Error('Unauthorized. Please log in again.');
    }

    return response;
  } catch (error) {
    // Re-throw the error for the caller to handle
    throw error;
  }
};

/**
 * Helper to get valid token or redirect to login
 * Returns token if valid, otherwise redirects and throws
 */
export const getValidTokenOrRedirect = (): string => {
  const token = localStorage.getItem('accessToken');
  
  if (!token) {
    console.error('🔒 No token found');
    clearAuthData();
    
    if (typeof window !== 'undefined') {
      alert('Please log in to continue.');
      window.location.href = '/login';
    }
    
    throw new Error('Authentication required');
  }

  if (isTokenExpired(token)) {
    console.error('🔒 Token expired');
    clearAuthData();
    
    if (typeof window !== 'undefined') {
      alert('Your session has expired. Please log in again.');
      window.location.href = '/login';
    }
    
    throw new Error('Token expired');
  }

  return token;
};
