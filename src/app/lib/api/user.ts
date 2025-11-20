/**
 * User Profile API Functions
 */

import { API_ENDPOINTS, getAuthHeaders } from './config';

export interface UserProfile {
  id: number;
  username?: string;
  displayName?: string;
  email: string;
  profilePicture?: string;
  profilePictureUrl?: string;
  modelPicture?: string;
  modelPictureUrl?: string;
  bio?: string;
  height?: number;
  weight?: number;
  bmi?: number;
  createDate?: string;
  updatedAt?: string;
  availableToken?: number;
  referralCode?: string;
  todayModelPictureCreatedCount?: number;
  todayImageGeneratedCount?: number;
}

/**
 * Model User Response - Lightweight version of UserProfile
 * Contains only essential model and count data
 */
export interface ModelUserResponse {
  modelPicture?: string;
  modelPictureUrl?: string;
  todayModelPictureCreatedCount: number;
  todayImageGeneratedCount: number;
}

/**
 * Get user's profile information
 */
export const getUserProfile = async (token: string): Promise<UserProfile> => {
  const response = await fetch(API_ENDPOINTS.USER.GET_PROFILE, {
    method: 'GET',
    headers: getAuthHeaders(token),
  });

  if (!response.ok) {
    throw new Error('Failed to fetch user profile');
  }

  return response.json();
};

/**
 * Get model user data - lightweight endpoint for try-on page
 * Returns only model picture URL, filename, and daily counts
 */
export const getModelUser = async (token: string): Promise<ModelUserResponse> => {
  const response = await fetch(API_ENDPOINTS.USER.GET_MODEL_USER, {
    method: 'GET',
    headers: getAuthHeaders(token),
  });

  if (!response.ok) {
    throw new Error('Failed to fetch model user data');
  }

  return response.json();
};

/**
 * Update user's profile (including avatar if provided)
 * Uses FormData to support file upload
 */
export const updateUserProfile = async (
  token: string,
  profileData: {
    displayName?: string;
    bio?: string;
    height?: number;
    weight?: number;
    profileImage?: File; // Changed from avatar to profileImage
  }
): Promise<UserProfile> => {
  const formData = new FormData();
  
  // Only append fields that are provided
  // Backend expects: DisplayName, Bio, Height, Weight, ProfileImage
  if (profileData.displayName !== undefined) {
    formData.append('DisplayName', profileData.displayName);
  }
  if (profileData.bio !== undefined) {
    formData.append('Bio', profileData.bio);
  }
  if (profileData.height !== undefined) {
    formData.append('Height', profileData.height.toString());
  }
  if (profileData.weight !== undefined) {
    formData.append('Weight', profileData.weight.toString());
  }
  if (profileData.profileImage) {
    formData.append('ProfileImage', profileData.profileImage);
  }

  const response = await fetch(API_ENDPOINTS.USER.UPDATE_PROFILE, {
    method: 'PUT',
    headers: {
      'Authorization': `Bearer ${token}`,
      // Don't set Content-Type - let browser set it with boundary for FormData
    },
    body: formData,
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: 'Failed to update profile' }));
    console.error('Update profile error:', error);
    // If it's a ModelState validation error, show the specific field errors
    if (error.errors) {
      const errorMessages = Object.entries(error.errors)
        .map(([field, messages]) => `${field}: ${messages}`)
        .join(', ');
      throw new Error(`Validation failed: ${errorMessages}`);
    }
    throw new Error(error.error || error.message || 'Failed to update profile');
  }

  // Backend returns: { message: "...", profile: {...} }
  const result = await response.json();
  return result.profile;
};
