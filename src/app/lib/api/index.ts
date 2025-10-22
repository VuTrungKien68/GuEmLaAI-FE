/**
 * API Services Index
 * 
 * Central export point for all API services
 */

// Configuration
export * from './config';

// Services
export * from './auth';
export * from './workshop';
export * from './credit';

// Re-export everything for convenience
import * as AuthAPI from './auth';
import * as WorkshopAPI from './workshop';
import * as CreditAPI from './credit';
import { API_ENDPOINTS, API_CONFIG } from './config';

export const API = {
  // Configuration
  ENDPOINTS: API_ENDPOINTS,
  CONFIG: API_CONFIG,
  
  // Services
  Auth: AuthAPI,
  Workshop: WorkshopAPI,
  Credit: CreditAPI,
} as const;

export default API;