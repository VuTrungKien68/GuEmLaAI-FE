/**
 * API Request Wrapper with Token Validation
 * 
 * Provides a fetch wrapper that automatically validates tokens before making requests
 * and handles token expiration errors
 */

import { isTokenExpired, clearAuthData } from './tokenUtils';

export interface FetchOptions extends RequestInit {
  requiresAuth?: boolean;
}

/**
 * Enhanced fetch that validates token before making authenticated requests
 * Automatically redirects to login if token is expired
 */
export const apiFetch = async (
  url: string,
  options: FetchOptions = {}
): Promise<Response> => {
  const { requiresAuth = false, ...fetchOptions } = options;

  // If authentication is required, validate token
  if (requiresAuth) {
    const token = localStorage.getItem('accessToken');
    
    if (!token) {
      console.error('🔒 No token found, authentication required');
      clearAuthData();
      
      // Redirect to login page
      if (typeof window !== 'undefined') {
        window.location.href = '/login';
      }
      
      throw new Error('Authentication required. Please log in.');
    }

    // Check if token is expired
    if (isTokenExpired(token)) {
      console.error('🔒 Token expired, clearing auth data');
      clearAuthData();
      
      // Show alert and redirect
      if (typeof window !== 'undefined') {
        alert('Your session has expired. Please log in again.');
        window.location.href = '/login';
      }
      
      throw new Error('Token expired. Please log in again.');
    }
  }

  try {
    const response = await fetch(url, fetchOptions);
    
    // Check for 401 Unauthorized (token invalid/expired)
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
