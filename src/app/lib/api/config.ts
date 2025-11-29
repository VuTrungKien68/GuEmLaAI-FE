
const API_BASE_URLS = {

  BACKEND: process.env.NEXT_PUBLIC_BACKEND_URL,
  MODEL_BACKEND: process.env.NEXT_PUBLIC_BACKEND_MODEL_URL,
  FRONTEND: process.env.NEXT_PUBLIC_FRONTEND_URL,
} as const;

export const API_ENDPOINTS = {
  AUTH: {
    REGISTER: `${API_BASE_URLS.BACKEND}/api/auth/register`,
    LOGIN: `${API_BASE_URLS.BACKEND}/api/Authentication/Login`,
    GOOGLE_LOGIN: `${API_BASE_URLS.BACKEND}/api/auth/login-google`,
    LOGOUT: '/api/auth/logout',
    ME: '/api/auth/me',
    LEGACY_LOGIN: `${API_BASE_URLS.BACKEND}/api/auth/Login`,
    VERIFY: `${API_BASE_URLS.BACKEND}/api/auth/verify`,
    FORGOT_PASSWORD: `${API_BASE_URLS.BACKEND}/api/auth/forgot-password/request`,
    RESET_PASSWORD: `${API_BASE_URLS.BACKEND}/api/auth/forgot-password/reset`,
    REFRESH: `${API_BASE_URLS.BACKEND}/api/auth/refresh`,
  },

  WORKSHOP: {
    FASHN_TRY_ON: `${API_BASE_URLS.BACKEND}/api/Workshop/fashnTryOn`,
    GEMINI_TRY_ON: `${API_BASE_URLS.BACKEND}/api/Workshop/multiTryOn`,
    GEMINI_TRY_ON_BG: `${API_BASE_URLS.BACKEND}/api/Workshop/multiTryOnBG`,
    GEMINI_MODEL_ENHANCE: `${API_BASE_URLS.BACKEND}/api/Workshop/backgroundGeminiImageGenerate`,
    POSE_VARIATION: `${API_BASE_URLS.BACKEND}/api/Workshop/poseVariation`,
    MODEL_PICTURE: `${API_BASE_URLS.BACKEND}/api/Workshop/modelPicture`,
    SUGGEST: `${API_BASE_URLS.MODEL_BACKEND}/suggest-outfit`,
    HEALTH_CHECK: `${API_BASE_URLS.BACKEND}`,
  },

  BOARD: {
    GET_USER_BOARDS: (userId: number) => `${API_BASE_URLS.BACKEND}/api/Board/${userId}/boards`,
    CREATE_BOARD: `${API_BASE_URLS.BACKEND}/api/Board/create`,
    GET_BOARD_IMAGES: (boardId: number) => `${API_BASE_URLS.BACKEND}/api/Board/${boardId}/images`,
    GET_HISTORY_BOARD_IMAGES: (userId: number, urlExpiryMinutes: number = 60) => `${API_BASE_URLS.BACKEND}/api/Board/history/${userId}/images?urlExpiryMinutes=${urlExpiryMinutes}`,
    GET_HISTORY_BOARD_IMAGES_INFO: (boardId: number) => `${API_BASE_URLS.BACKEND}/api/Board/history/${boardId}`,
    SAVE_IMAGE_TO_BOARD: (boardId: number) => `${API_BASE_URLS.BACKEND}/api/Board/save-to-board?boardId=${boardId}`,
    SAVE_URL_TO_BOARD: (boardId: number) => `${API_BASE_URLS.BACKEND}/api/Board/save-url-to-board?boardId=${boardId}`,
    REMOVE_BOARD: (boardId: number) => `${API_BASE_URLS.BACKEND}/api/Board/remove-board/${boardId}`,
    REMOVE_IMAGE: (imageId: number) => `${API_BASE_URLS.BACKEND}/api/Board/remove-image/${imageId}`,
  },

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

  OUTFIT: {
    CREATE_OUTFIT: `${API_BASE_URLS.BACKEND}/api/Outfit/create`,
    GET_USER_OUTFITS: (userId: number) => `${API_BASE_URLS.BACKEND}/api/Outfit/${userId}/outfits`,
    GET_OUTFIT: (outfitId: number) => `${API_BASE_URLS.BACKEND}/api/Outfit/${outfitId}`,
    GET_OUTFIT_IMAGE: (itemId: number) => `${API_BASE_URLS.BACKEND}/api/Outfit/${itemId}/image`,
    UPDATE_OUTFIT: (outfitId: number) => `${API_BASE_URLS.BACKEND}/api/Outfit/update/${outfitId}`,
    DELETE_OUTFIT: (outfitId: number) => `${API_BASE_URLS.BACKEND}/api/Outfit/${outfitId}`,
    SAVE_FROM_TRYON: `${API_BASE_URLS.BACKEND}/api/Outfit/save-from-tryon`,
  },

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

    PUBLIC_COLLECTION: {
    // Public endpoints (for all users)
    GET_OUTFITS: `${API_BASE_URLS.BACKEND}/api/PublicCollection/outfits`,
    GET_OUTFIT_DETAIL: (id: number) => `${API_BASE_URLS.BACKEND}/api/PublicCollection/outfits/${id}`,
    SAVE_OUTFIT_TO_WARDROBE: (id: number) => `${API_BASE_URLS.BACKEND}/api/PublicCollection/outfits/${id}/save-to-wardrobe`,
    SAVE_ITEM_TO_WARDROBE: (id: number) => `${API_BASE_URLS.BACKEND}/api/PublicCollection/items/${id}/save-to-wardrobe`,
    
    // Admin endpoints
    ADMIN_GET_OUTFITS: `${API_BASE_URLS.BACKEND}/api/PublicCollection/admin/outfits`,
    ADMIN_GET_OUTFIT_DETAIL: (id: number) => `${API_BASE_URLS.BACKEND}/api/PublicCollection/admin/outfits/${id}`,
    ADMIN_CREATE_OUTFIT: `${API_BASE_URLS.BACKEND}/api/PublicCollection/admin/outfits`,
    ADMIN_UPDATE_OUTFIT: (id: number) => `${API_BASE_URLS.BACKEND}/api/PublicCollection/admin/outfits/${id}`,
    ADMIN_DELETE_OUTFIT: (id: number) => `${API_BASE_URLS.BACKEND}/api/PublicCollection/admin/outfits/${id}`,
    ADMIN_GET_OUTFIT_ITEMS: (outfitId: number) => `${API_BASE_URLS.BACKEND}/api/PublicCollection/admin/outfits/${outfitId}/items`,
    ADMIN_ADD_ITEM: (outfitId: number) => `${API_BASE_URLS.BACKEND}/api/PublicCollection/admin/outfits/${outfitId}/items`,
    ADMIN_UPDATE_ITEM: (itemId: number) => `${API_BASE_URLS.BACKEND}/api/PublicCollection/admin/items/${itemId}`,
    ADMIN_DELETE_ITEM: (itemId: number) => `${API_BASE_URLS.BACKEND}/api/PublicCollection/admin/items/${itemId}`,
  },
  
  CALENDAR: {
    GET_MY_CALENDAR: `${API_BASE_URLS.BACKEND}/api/Calendar/my-calendar-days`,
    UPDATE_CALENDAR: `${API_BASE_URLS.BACKEND}/api/Calendar/update-calendar`,
    GET_ASSOCIATED_ITEMS_FROM_OUTFITS: (outfitId: number) => `${API_BASE_URLS.BACKEND}/api/Calendar/associated-items-from-outfits?outfitId=${outfitId}`,
  },

  WEATHER: {
    FORECAST_BY_LOCATION: `${API_BASE_URLS.BACKEND}/api/Weather/forecast-location`,
  },

  USER: {
    GET_PROFILE: `${API_BASE_URLS.BACKEND}/api/UserProfile/profile`,
    UPDATE_PROFILE: `${API_BASE_URLS.BACKEND}/api/UserProfile/profile`,
    GET_REFERRAL_INFO: `${API_BASE_URLS.BACKEND}/api/Referral/referral-info`,
    APPLY_REFERRAL: `${API_BASE_URLS.BACKEND}/api/Referral/apply-referral`,
    GET_MODEL_USER: `${API_BASE_URLS.BACKEND}/api/UserProfile/loadModelPicture`,
    GET_WARDROBE_RAW: (userId: number) => `${API_BASE_URLS.BACKEND}/api/User/item-descriptions/${userId}/raw`,
  },

  CREDIT: {
    GET_BALANCE: `${API_BASE_URLS.BACKEND}/api/Credit/balance`,
    GET_HISTORY: `${API_BASE_URLS.BACKEND}/api/Credit/history`,
    USE_CREDITS: `${API_BASE_URLS.BACKEND}/api/Credit/use`,
    AWARD_BONUS: `${API_BASE_URLS.BACKEND}/api/Credit/award-bonus`,
  },

  PAYMENT: {
    CREATE_PAYMENT_LINK: (userId: number) => `${API_BASE_URLS.BACKEND}/api/Payment/create-embedded-payment-link?userId=${userId}`,
    // Use DB endpoint for efficient polling (doesn't hit PayOS API every time)
    GET_PAYMENT_INFO: (orderCode: number) => `${API_BASE_URLS.BACKEND}/api/Payment/info?orderCode=${orderCode}`,
    // Direct PayOS API check (use sparingly)
    GET_PAYMENT_INFO_FROM_SOURCE: (orderCode: number) => `${API_BASE_URLS.BACKEND}/api/Payment/source-info?orderCode=${orderCode}`,
    GET_PAYMENTS: (userId: number, status?: string) =>
      `${API_BASE_URLS.BACKEND}/api/Payment/list?userId=${userId}${status ? `&status=${status}` : ''}`,
    CANCEL_PAYMENT: (orderCode: number) => `${API_BASE_URLS.BACKEND}/api/Payment/cancel?orderCode=${orderCode}`,
  },

  NOTIFICATION: {
    GET_NOTIFICATIONS: `${API_BASE_URLS.BACKEND}/api/notification`,
    GET_UNREAD_COUNT: `${API_BASE_URLS.BACKEND}/api/notification/unread-count`,
    MARK_AS_READ: (notificationId: number) => `${API_BASE_URLS.BACKEND}/api/notification/${notificationId}/read`,
    MARK_ALL_AS_READ: `${API_BASE_URLS.BACKEND}/api/notification/read-all`,
    //DELETE_NOTIFICATION: (notificationId: number) => `${API_BASE_URLS.BACKEND}/api/notification/${notificationId}`,
    //DELETE_READ_NOTIFICATIONS: `${API_BASE_URLS.BACKEND}/api/notification/read`,
  },

  WASABI: {
    GET_PRESIGNED_URL: (itemName: string) => `${API_BASE_URLS.BACKEND}/api/Wasabi/presigned-url/${itemName}`,
  },
} as const;

// API Configuration
export const API_CONFIG = {
  DEFAULT_HEADERS: {
    'Content-Type': 'application/json',
  },
  TIMEOUT: 30000,
  BASE_URLS: API_BASE_URLS,
} as const;

// Helper function to get authorization headers
export const getAuthHeaders = (token?: string, isFormData: boolean = false): HeadersInit => {
  const headers: HeadersInit = isFormData ? {} : { ...API_CONFIG.DEFAULT_HEADERS };

  if (token) {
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
export default API_ENDPOINTS;
