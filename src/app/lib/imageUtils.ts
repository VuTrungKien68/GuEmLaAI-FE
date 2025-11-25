/**
 * Image Utility Functions
 * 
 * Handles conversion between image filenames and presigned URLs
 */

import { API_ENDPOINTS } from './api/config';

/**
 * Generate a presigned URL from an image filename
 * 
 * @param filename - The image filename (e.g., "b6f54640-1a2b-4959-ae18-1a7d2ea2686c.webp")
 * @returns The full presigned URL from the API, or fallback if generation fails
 */
export const getPresignedUrl = async (filename: string): Promise<string> => {
  if (!filename) return '';

  try {
    const token = localStorage.getItem('accessToken');
    
    const headers: HeadersInit = {
      'Content-Type': 'application/json',
    };
    
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    // Call backend API to get presigned URL for the filename
    // Assuming an endpoint like /api/Item/presigned-url?filename=...
    const backendBaseUrl = process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:3001';
    const response = await fetch(
      `${backendBaseUrl}/api/Item/presigned-url?filename=${encodeURIComponent(filename)}`,
      {
        method: 'GET',
        headers,
      }
    );

    if (response.ok) {
      const data = await response.json();
      return data.presignedUrl || '';
    }
  } catch (error) {
    console.warn('Failed to generate presigned URL for:', filename, error);
  }

  return '';
};

/**
 * Cache for presigned URLs to avoid repeated API calls
 * Key: filename, Value: { url: string, timestamp: number }
 */
const presignedUrlCache = new Map<
  string,
  { url: string; timestamp: number }
>();

const CACHE_DURATION = 55 * 60 * 1000; // 55 minutes (presigned URLs typically valid for 60 min)

/**
 * Get cached or generate presigned URL
 * 
 * @param filename - The image filename
 * @returns Promise resolving to presigned URL
 */
export const getCachedPresignedUrl = async (
  filename: string
): Promise<string> => {
  if (!filename) return '';

  // Check cache first
  const cached = presignedUrlCache.get(filename);
  if (cached && Date.now() - cached.timestamp < CACHE_DURATION) {
    return cached.url;
  }

  // Generate new URL
  const url = await getPresignedUrl(filename);
  
  // Store in cache
  if (url) {
    presignedUrlCache.set(filename, {
      url,
      timestamp: Date.now(),
    });
  }

  return url;
};

/**
 * Clear presigned URL cache (useful on logout)
 */
export const clearPresignedUrlCache = () => {
  presignedUrlCache.clear();
};
