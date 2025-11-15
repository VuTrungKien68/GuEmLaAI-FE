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
    
    // Get user from localStorage if logged in
    const userStr = localStorage.getItem('user');
    const userId = userStr ? JSON.parse(userStr).id : null;

    await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      credentials: 'include',
      body: JSON.stringify({ 
        pageUrl,
        userId  // ← Send userId explicitly
      }),
    });

    console.log('📊 Page visit tracked:', pageUrl, 'UserId:', userId);
  } catch (error) {
    console.warn('Failed to track visit:', error);
  }
};