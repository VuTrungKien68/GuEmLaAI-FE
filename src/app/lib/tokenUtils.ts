/**
 * Token Utility Functions
 * 
 * Helper functions for JWT token validation and expiration checking
 */

interface JWTPayload {
  exp?: number; // Expiration time (seconds since epoch)
  iat?: number; // Issued at time
  sub?: string; // Subject (user ID)
  [key: string]: any;
}

/**
 * Decode JWT token without verification
 * Note: This only decodes the payload, does not verify signature
 */
export const decodeJWT = (token: string): JWTPayload | null => {
  try {
    // JWT has 3 parts separated by dots: header.payload.signature
    const parts = token.split('.');
    
    if (parts.length !== 3) {
      console.error('Invalid JWT format');
      return null;
    }

    // Decode the payload (second part)
    const payload = parts[1];
    
    // Base64 URL decode
    const base64 = payload.replace(/-/g, '+').replace(/_/g, '/');
    const jsonPayload = decodeURIComponent(
      atob(base64)
        .split('')
        .map((c) => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
        .join('')
    );

    return JSON.parse(jsonPayload);
  } catch (error) {
    console.error('Error decoding JWT:', error);
    return null;
  }
};

/**
 * Check if JWT token is expired
 * Returns true if token is expired or invalid
 */
export const isTokenExpired = (token: string): boolean => {
  const payload = decodeJWT(token);
  
  if (!payload || !payload.exp) {
    // If we can't decode or no expiration, consider it expired
    return true;
  }

  // exp is in seconds, Date.now() is in milliseconds
  const expirationTime = payload.exp * 1000;
  const currentTime = Date.now();

  // Add a 30 second buffer to prevent edge cases
  const isExpired = currentTime >= (expirationTime - 30000);

  if (isExpired) {
    console.log('🔒 Token expired:', {
      expirationTime: new Date(expirationTime).toISOString(),
      currentTime: new Date(currentTime).toISOString(),
    });
  }

  return isExpired;
};

/**
 * Get token expiration time in milliseconds
 */
export const getTokenExpirationTime = (token: string): number | null => {
  const payload = decodeJWT(token);
  
  if (!payload || !payload.exp) {
    return null;
  }

  return payload.exp * 1000; // Convert to milliseconds
};

/**
 * Get time remaining until token expires (in milliseconds)
 */
export const getTokenTimeRemaining = (token: string): number | null => {
  const expirationTime = getTokenExpirationTime(token);
  
  if (!expirationTime) {
    return null;
  }

  const remaining = expirationTime - Date.now();
  return remaining > 0 ? remaining : 0;
};

/**
 * Clear all authentication data from localStorage
 */
export const clearAuthData = (): void => {
  localStorage.removeItem('user');
  localStorage.removeItem('accessToken');
  localStorage.removeItem('authToken');
  console.log('🔓 Authentication data cleared from localStorage');
};

/**
 * Validate and get token from localStorage
 * Returns null if token is missing or expired
 */
export const getValidToken = (): string | null => {
  const token = localStorage.getItem('accessToken');
  
  if (!token) {
    console.log('🔒 No token found in localStorage');
    return null;
  }

  if (isTokenExpired(token)) {
    console.log('🔒 Token is expired, clearing auth data');
    clearAuthData();
    return null;
  }

  return token;
};
