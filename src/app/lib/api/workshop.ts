/**
 * Workshop/Try-On API Service
 * 
 * Centralized Workshop and AI Try-On API calls
 */

import { API_ENDPOINTS, getAuthHeaders } from './config';

export interface TryOnRequest {
  ModelBase64: string;
  GarmentBase64: string;
  Mode: string;
  GarmentType: string;
}

export interface GeminiTryOnRequest {
  Images: string[]; // Array of filenames: [modelFileName, garment1FileName, garment2FileName, ...] or [modelFileName, outfitFileName]
  Prompt?: string;
  PoseInstruction?: string;
  clothingItemIds?: number[];
}

export interface TryOnResponse {
  imageUrl: string;
  fileName: string;
  imageBase64?: string;
  mimeType?: string;
  historyBoardId?: number;
}

export interface GeminiImageResponse {
  imageBase64: string;
  mimeType?: string;
  imageUrl?: string;
  fileName?: string;
}

export interface ModelPictureRequest {
  ImageBase64: string | File;
}

export interface ModelPictureResponse {
  fileName: string;
  imageUrl: string;
  imageBase64: string;
  mimeType?: string;
}

// Add these interfaces
export interface SaveTryOnOutfitRequest {
  HistoryBoardId: number;
  Name?: string;
  Comment?: string;
  TotalClothingItems?: number;
  Seasons?: string[];
  IsFavorite?: boolean;
  ClothingItemIds?: number[];
}

export interface SaveTryOnOutfitResponse {
  outfitId: number;
  message: string;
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
  return postWorkshop<TryOnResponse>(API_ENDPOINTS.WORKSHOP.FASHN_TRY_ON, token, data);
};

/**
 * Gemini Try-On API calls (both 2-image and 3-image variants)
 */
export const geminiTryOn = async (
  data: GeminiTryOnRequest,
  token: string,
  endpoint: string
): Promise<TryOnResponse> => {
  return postWorkshop<TryOnResponse>(endpoint, token, data);
};

export const generateModelEnhancement = async (
  data: GeminiTryOnRequest,
  token: string
): Promise<TryOnResponse> => {
  return postWorkshop<TryOnResponse>(
    API_ENDPOINTS.WORKSHOP.GEMINI_MODEL_ENHANCE,
    token,
    data
  );
};

export const requestPoseVariation = async (
  data: GeminiTryOnRequest,
  token: string
): Promise<TryOnResponse> => {
  return postWorkshop<TryOnResponse>(
    API_ENDPOINTS.WORKSHOP.POSE_VARIATION,
    token,
    data
  );
};

export const saveModelPicture = async (
  data: ModelPictureRequest,
  token: string
): Promise<ModelPictureResponse> => {
  // Use FormData for both File and base64 data
  const formData = new FormData();

  if (data.ImageBase64 instanceof File) {
    // If it's already a File object, use it directly
    formData.append('image', data.ImageBase64, data.ImageBase64.name);
  } else {
    // If it's a base64 string, convert to blob
    const base64Data = data.ImageBase64;
    const byteCharacters = atob(base64Data.split(',')[1]);
    const byteNumbers = new Array(byteCharacters.length);
    for (let i = 0; i < byteCharacters.length; i++) {
      byteNumbers[i] = byteCharacters.charCodeAt(i);
    }
    const byteArray = new Uint8Array(byteNumbers);
    const blob = new Blob([byteArray], { type: 'image/png' });
    formData.append('image', blob, 'model.png');
  }

  const response = await fetch(API_ENDPOINTS.WORKSHOP.MODEL_PICTURE, {
    method: 'POST',
    headers: getAuthHeaders(token, true), // Pass true to skip content-type (let browser set it for FormData)
    body: formData,
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.message || errorData.error || 'Failed to save model picture');
  }

  return response.json();
};

const postWorkshop = async <TResponse>(
  endpoint: string,
  token: string,
  body: unknown
): Promise<TResponse> => {
  const response = await fetch(endpoint, {
    method: 'POST',
    headers: getAuthHeaders(token),
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.message || errorData.error || 'Try-on failed');
  }

  return response.json();
};

// Add this function
export const saveTryOnAsOutfit = async (
  data: SaveTryOnOutfitRequest,
  token: string
): Promise<SaveTryOnOutfitResponse> => {
  const response = await fetch(API_ENDPOINTS.OUTFIT.SAVE_FROM_TRYON, {
    method: 'POST',
    headers: getAuthHeaders(token),
    body: JSON.stringify(data),
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.error || 'Failed to save outfit from try-on');
  }

  return response.json();
};