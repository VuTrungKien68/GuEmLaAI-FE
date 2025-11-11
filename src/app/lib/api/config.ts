/**
 * Centralized API Configuration
 * 
 * This file contains all API endpoints and configuration.
 * Change the base URLs here to update all API calls across the application.
 */

// Base URLs - Change these to update all API endpoints
const API_BASE_URLS = {
  // Backend API base URL
  // Falls back to local development value if env var not provided
  BACKEND: process.env.NEXT_PUBLIC_BACKEND_API_URL ,

  // Backend AI Model base URL
  // Falls back to local development value if env var not provided
  MODEL_BACKEND: process.env.NEXT_PUBLIC_MODEL_BACKEND_URL,

  // Frontend API routes (Next.js internal)
  // Falls back to local development value if env var not provided
  FRONTEND: process.env.NEXT_PUBLIC_FRONTEND_API_URL,

  // Google OAuth
  // Falls back to local development callback URL if env var not provided
  GOOGLE_REDIRECT_URI: process.env.NEXT_PUBLIC_GOOGLE_REDIRECT_URI,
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

  // Board/Wardrobe endpoints
  BOARD: {
    GET_USER_BOARDS: (userId: number) => `${API_BASE_URLS.BACKEND}/api/Board/${userId}/boards`,
    CREATE_BOARD: `${API_BASE_URLS.BACKEND}/api/Board/create`,
    GET_BOARD_IMAGES: (boardId: number) => `${API_BASE_URLS.BACKEND}/api/Board/${boardId}/images`,
    GET_HISTORY_BOARD_IMAGES: (userId: number, urlExpiryMinutes: number = 60) => `${API_BASE_URLS.BACKEND}/api/Board/history/${userId}/images?urlExpiryMinutes=${urlExpiryMinutes}`,
    SAVE_IMAGE_TO_BOARD: (boardId: number) => `${API_BASE_URLS.BACKEND}/api/Board/save-to-board?boardId=${boardId}`,
    SAVE_URL_TO_BOARD: (boardId: number) => `${API_BASE_URLS.BACKEND}/api/Board/save-url-to-board?boardId=${boardId}`,
    REMOVE_BOARD: (boardId: number) => `${API_BASE_URLS.BACKEND}/api/Board/remove-board/${boardId}`,
    REMOVE_IMAGE: (imageId: number) => `${API_BASE_URLS.BACKEND}/api/Board/remove-image/${imageId}`,
  },

  // Item endpoints
  ITEM: {
    CREATE_ITEM: `${API_BASE_URLS.BACKEND}/api/Item/create`,
    GET_USER_ITEMS: (userId: number) => `${API_BASE_URLS.BACKEND}/api/Item/${userId}/items`,
    GET_ITEM_IMAGE: (itemId: number) => `${API_BASE_URLS.BACKEND}/api/Item/${itemId}/image`,
    UPDATE_ITEM: (itemId: number) => `${API_BASE_URLS.BACKEND}/api/Item/update/${itemId}`,
    DELETE_ITEM: (itemId: number) => `${API_BASE_URLS.BACKEND}/api/Item/${itemId}`,
    GET_ITEM: (itemId: number) => `${API_BASE_URLS.BACKEND}/api/Item/${itemId}`,
    GENERATE_CLEAN_GARMENT: `${API_BASE_URLS.BACKEND}/api/Item/generateCleanGarment`,
    REMOVE_BACKGROUND: `${API_BASE_URLS.BACKEND}/api/Item/remove-background`,
  },

  // Outfit endpoints
  OUTFIT: {
    CREATE_OUTFIT: `${API_BASE_URLS.BACKEND}/api/Outfit/create`,
    GET_USER_OUTFITS: (userId: number) => `${API_BASE_URLS.BACKEND}/api/Outfit/${userId}/outfits`,
    GET_OUTFIT: (outfitId: number) => `${API_BASE_URLS.BACKEND}/api/Outfit/${outfitId}`,
    UPDATE_OUTFIT: (outfitId: number) => `${API_BASE_URLS.BACKEND}/api/Outfit/update/${outfitId}`,
    DELETE_OUTFIT: (outfitId: number) => `${API_BASE_URLS.BACKEND}/api/Outfit/${outfitId}`,
  },

  // Collection endpoints
  COLLECTION: {
    CREATE_COLLECTION: `${API_BASE_URLS.BACKEND}/api/Collection/create`,
    GET_COLLECTION: (collectionId: number) => `${API_BASE_URLS.BACKEND}/api/Collection/${collectionId}`,
    GET_COLLECTION_DETAILS: (collectionId: number) => `${API_BASE_URLS.BACKEND}/api/Collection/${collectionId}/details`,
    GET_USER_COLLECTIONS: (userId: number) => `${API_BASE_URLS.BACKEND}/api/Collection/user/${userId}`,
    GET_MY_COLLECTIONS: `${API_BASE_URLS.BACKEND}/api/Collection/my-collections`,
    GET_PUBLIC_COLLECTIONS: `${API_BASE_URLS.BACKEND}/api/Collection/public`,
    UPDATE_COLLECTION: (collectionId: number) => `${API_BASE_URLS.BACKEND}/api/Collection/${collectionId}`,
    DELETE_COLLECTION: (collectionId: number) => `${API_BASE_URLS.BACKEND}/api/Collection/${collectionId}`,
    ADD_OUTFIT_TO_COLLECTION: (collectionId: number) => `${API_BASE_URLS.BACKEND}/api/Collection/${collectionId}/outfits`,
    REMOVE_OUTFIT_FROM_COLLECTION: (collectionId: number, outfitId: number) => `${API_BASE_URLS.BACKEND}/api/Collection/${collectionId}/outfits/${outfitId}`,
  },

  // User profile endpoints
  USER: {
    GET_PROFILE: `${API_BASE_URLS.BACKEND}/api/UserProfile/profile`,
    UPDATE_PROFILE: `${API_BASE_URLS.BACKEND}/api/UserProfile/profile`,
    GET_REFERRAL_INFO: `${API_BASE_URLS.BACKEND}/api/Referral/referral-info`,
    APPLY_REFERRAL: `${API_BASE_URLS.BACKEND}/api/Referral/apply-referral`,
  },

  // Credit endpoints
  CREDIT: {
    GET_BALANCE: `${API_BASE_URLS.BACKEND}/api/Credit/balance`,
    GET_HISTORY: `${API_BASE_URLS.BACKEND}/api/Credit/history`,
    USE_CREDITS: `${API_BASE_URLS.BACKEND}/api/Credit/use`,
    AWARD_BONUS: `${API_BASE_URLS.BACKEND}/api/Credit/award-bonus`,
  },

  // Payment endpoints
  PAYMENT: {
    CREATE_PAYMENT_LINK: (userId: number) => `${API_BASE_URLS.BACKEND}/api/Payment/create-embedded-payment-link?userId=${userId}`,
    GET_PAYMENT_INFO: (orderCode: number) => `${API_BASE_URLS.BACKEND}/api/Payment/source-info?orderCode=${orderCode}`,
    GET_PAYMENTS: (userId: number, status?: string) =>
      `${API_BASE_URLS.BACKEND}/api/Payment/list?userId=${userId}${status ? `&status=${status}` : ''}`,
    PROCESS_RETURN: `${API_BASE_URLS.BACKEND}/api/Payment/process`,
  },

  NOTIFICATION: {
    GET_NOTIFICATIONS: `${API_BASE_URLS.BACKEND}/api/notification`,
    GET_UNREAD_COUNT: `${API_BASE_URLS.BACKEND}/api/notification/unread-count`,
    MARK_AS_READ: (notificationId: number) => `${API_BASE_URLS.BACKEND}/api/notification/${notificationId}/read`,
    MARK_ALL_AS_READ: `${API_BASE_URLS.BACKEND}/api/notification/read-all`,
    DELETE_NOTIFICATION: (notificationId: number) => `${API_BASE_URLS.BACKEND}/api/notification/${notificationId}`,
    DELETE_READ_NOTIFICATIONS: `${API_BASE_URLS.BACKEND}/api/notification/read`,
    TEST_NOTIFICATION: `${API_BASE_URLS.BACKEND}/api/notification/test`
  },

  // Google OAuth
  GOOGLE: {
    REDIRECT_URI: API_BASE_URLS.GOOGLE_REDIRECT_URI,
  },

  WASABI: {
    GET_PRESIGNED_URL: (itemName: string) => `${API_BASE_URLS.BACKEND}/api/Wasabi/presigned-url/${itemName}`,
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
    // Import token validation inline to avoid circular dependencies
    // Check if token is expired before using it
    try {
      const parts = token.split('.');
      if (parts.length === 3) {
        const payload = parts[1];
        const base64 = payload.replace(/-/g, '+').replace(/_/g, '/');
        const jsonPayload = decodeURIComponent(
          atob(base64)
            .split('')
            .map((c) => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
            .join('')
        );
        const decoded = JSON.parse(jsonPayload);

        if (decoded.exp) {
          const expirationTime = decoded.exp * 1000;
          const currentTime = Date.now();

          if (currentTime >= (expirationTime - 30000)) {
            console.warn('⚠️ Token is expired or about to expire, clearing auth data');
            localStorage.removeItem('user');
            localStorage.removeItem('accessToken');
            localStorage.removeItem('authToken');
            throw new Error('Token expired');
          }
        }
      }
    } catch (error) {
      if (error instanceof Error && error.message === 'Token expired') {
        throw error;
      }
      // If we can't decode, just log warning but still use the token
      console.warn('⚠️ Could not validate token expiration:', error);
    }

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

/**
 * Helper function to proxy Wasabi S3 images through Next.js API to bypass CORS
 * @param imageUrl - The original Wasabi S3 presigned URL
 * @returns Proxied URL through Next.js API route
 * 
 */
export const getProxiedImageUrl = (imageUrl: string): string => {
  // Feature flag: Set to false once Wasabi CORS is properly configured
  const USE_PROXY = true; // Change to false to load images directly from Wasabi

  if (!imageUrl) return '';
  if (!USE_PROXY) return imageUrl;
  if (!imageUrl.includes('wasabisys.com') || imageUrl.includes('/api/proxy-image')) {
    return imageUrl;
  }

  const encodedUrl = encodeURIComponent(imageUrl);
  return `/api/proxy-image?url=${encodedUrl}`;
};

export default API_ENDPOINTS;