/**
 * Centralized API Configuration
 * 
 * This file contains all API endpoints and configuration.
 * Change the base URLs here to update all API calls across the application.
 */

// Base URLs - Change these to update all API endpoints
const API_BASE_URLS = {
  // Backend API base URL
  BACKEND: process.env.NEXT_PUBLIC_BACKEND_URL || 'https://localhost:7016',

  // Backend AI Model base URL
  MODEL_BACKEND: process.env.NEXT_PRIVATE_BACKEND_MODEL_URL || 'http://localhost:8000',

  // Frontend API routes (Next.js internal)
  FRONTEND: process.env.NEXT_PUBLIC_FRONTEND_URL || 'http://localhost:3000',

  // Google OAuth
  GOOGLE_REDIRECT_URI: process.env.NEXT_PUBLIC_GOOGLE_REDIRECT_URI || 'http://localhost:3000/api/auth/google/callback',
} as const;

// API Endpoints Configuration
export const API_ENDPOINTS = {
  // Authentication endpoints
  AUTH: {
    REGISTER: `${API_BASE_URLS.BACKEND}/api/auth/register`,
    LOGIN: `${API_BASE_URLS.BACKEND}/api/Authentication/Login`,
    GOOGLE_LOGIN: `${API_BASE_URLS.BACKEND}/api/auth/login-google`,
    LOGOUT: '/api/auth/logout', // Frontend route
    ME: '/api/auth/me', // Frontend route
    LEGACY_LOGIN: `${API_BASE_URLS.BACKEND}/api/auth/Login`,
    VERIFY: `${API_BASE_URLS.BACKEND}/api/auth/verify`,
    FORGOT_PASSWORD: `${API_BASE_URLS.BACKEND}/api/auth/forgot-password/request`,
    RESET_PASSWORD: `${API_BASE_URLS.BACKEND}/api/auth/forgot-password/reset`,
  },

  // Workshop/AI Try-On endpoints
  WORKSHOP: {
    FASHN_TRY_ON: `${API_BASE_URLS.BACKEND}/api/Workshop/fashnTryOn`,
    GEMINI_TRY_ON: `${API_BASE_URLS.BACKEND}/api/Workshop/multiTryOn`,
    GEMINI_TRY_ON_BG: `${API_BASE_URLS.BACKEND}/api/Workshop/multiTryOnBG`,
    SUGGEST: `${API_BASE_URLS.MODEL_BACKEND}/suggest-outfit`,

    // Health check
    HEALTH_CHECK: `${API_BASE_URLS.BACKEND}`,
  },

  // Google OAuth
  GOOGLE: {
    REDIRECT_URI: API_BASE_URLS.GOOGLE_REDIRECT_URI,
  },
} as const;

// API Configuration
export const API_CONFIG = {
  // Default headers
  DEFAULT_HEADERS: {
    'Content-Type': 'application/json',
  },

  // Request timeout (in milliseconds)
  TIMEOUT: 30000,

  // Base URLs (for direct access if needed)
  BASE_URLS: API_BASE_URLS,
} as const;

// Helper function to get authorization headers
export const getAuthHeaders = (token?: string): HeadersInit => {
  const headers: HeadersInit = { ...API_CONFIG.DEFAULT_HEADERS };

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  return headers;
};

// Helper function to build API URL with query parameters
export const buildApiUrl = (baseUrl: string, params?: Record<string, string>): string => {
  if (!params) return baseUrl;

  const url = new URL(baseUrl);
  Object.entries(params).forEach(([key, value]) => {
    url.searchParams.append(key, value);
  });

  return url.toString();
};

export default API_ENDPOINTS;