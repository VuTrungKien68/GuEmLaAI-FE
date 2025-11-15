'use client';

import { usePageTracking } from '../hooks/usePageTracking';

/**
 * Client component wrapper for page tracking
 * This component should be included in the root layout
 */
export default function PageTracker() {
  usePageTracking();
  return null; // This component doesn't render anything
}