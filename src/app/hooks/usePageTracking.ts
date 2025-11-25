'use client';

import { useEffect } from 'react';
import { usePathname } from 'next/navigation';
import { trackPageVisit } from '../lib/api/analytics';

/**
 * Hook to automatically track page visits
 * Call this in your root layout or page component
 */
export const usePageTracking = () => {
  const pathname = usePathname();

  useEffect(() => {
    // Track visit when pathname changes
    const fullUrl = window.location.href;
    trackPageVisit(fullUrl);
  }, [pathname]);
};