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
}

export interface TryOnResponse {
  imageUrl: string;
  fileName: string;
  imageBase64?: string;
  mimeType?: string;
}

export interface GeminiImageResponse {
  imageBase64: string;
  mimeType?: string;
}

export interface ModelPictureRequest {
  ImageBase64: string;
}

export interface ModelPictureResponse {
  fileName: string;
  imageUrl: string;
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
): Promise<GeminiImageResponse> => {
  return postWorkshop<GeminiImageResponse>(
    API_ENDPOINTS.WORKSHOP.GEMINI_MODEL_ENHANCE,
    token,
    data
  );
};

export const requestPoseVariation = async (
  data: GeminiTryOnRequest, 
  token: string
): Promise<GeminiImageResponse> => {
  return postWorkshop<GeminiImageResponse>(
    API_ENDPOINTS.WORKSHOP.POSE_VARIATION,
    token,
    data
  );
};

export const saveModelPicture = async (
  data: ModelPictureRequest,
  token: string
): Promise<ModelPictureResponse> => {
  return postWorkshop<ModelPictureResponse>(
    API_ENDPOINTS.WORKSHOP.MODEL_PICTURE,
    token,
    data
  );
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
