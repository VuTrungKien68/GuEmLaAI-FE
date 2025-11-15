/**
 * Analytics Tracking Service
 * Client-side analytics tracking
 */

import { API_CONFIG } from './config';

const API_BASE_URL = API_CONFIG.BASE_URLS.BACKEND;

/**
 * Track page visit
 * Public endpoint - no auth required
 */
export const trackPageVisit = async (pageUrl: string): Promise<void> => {
  try {
    const url = `${API_BASE_URL}/api/Analytics/track`;

    await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ pageUrl }),
    });

    console.log('📊 Page visit tracked:', pageUrl);
  } catch (error) {
    // Don't fail - just log
    console.warn('Failed to track visit:', error);
  }
};