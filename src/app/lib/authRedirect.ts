import { AppRouterInstance } from 'next/dist/shared/lib/app-router-context.shared-runtime';

/**
 * Redirect to login page with optional message and return URL
 * @param router - Next.js router instance
 * @param message - Optional message to display on login page
 * @param returnUrl - Optional URL to return to after login
 */
export function redirectToLogin(
  router: AppRouterInstance,
  options?: {
    message?: string;
    returnUrl?: string;
  }
) {
  const params = new URLSearchParams();
  
  if (options?.message) {
    params.set('message', options.message);
  }
  
  if (options?.returnUrl) {
    params.set('returnUrl', options.returnUrl);
  } else if (typeof window !== 'undefined') {
    // Default to current page as return URL
    params.set('returnUrl', window.location.pathname + window.location.search);
  }
  
  const queryString = params.toString();
  const loginUrl = queryString ? `/login?${queryString}` : '/login';
  
  router.push(loginUrl);
}

/**
 * Check if user is authenticated and redirect to login if not
 * @param router - Next.js router instance
 * @param isAuthenticated - Whether user is authenticated
 * @param currentPath - Current page path (optional)
 * @returns true if authenticated, false if redirected
 */
export function requireAuth(
  router: AppRouterInstance,
  isAuthenticated: boolean,
  currentPath?: string
): boolean {
  if (!isAuthenticated) {
    redirectToLogin(router, {
      message: 'Please log in to access this page',
      returnUrl: currentPath || (typeof window !== 'undefined' ? window.location.pathname : undefined),
    });
    return false;
  }
  return true;
}
