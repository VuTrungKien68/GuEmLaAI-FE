/**
 * API Services Index
 * 
 * Central export point for all API services
 */

// Configuration
export * from './config';
export * from './analytics';

// Services
export * from './admin';
export * from './auth';
export * from './workshop';
export * from './credit';
export * from './user';
export * from './weather';

// Re-export everything for convenience
import * as AdminAPI from './admin';
import * as AnalyticsAPI from './analytics';
import * as AuthAPI from './auth';
import * as WorkshopAPI from './workshop';
import * as CreditAPI from './credit';
import * as UserAPI from './user';
import * as WeatherAPI from './weather';
import { API_ENDPOINTS, API_CONFIG } from './config';

export const API = {
  // Configuration
  ENDPOINTS: API_ENDPOINTS,
  CONFIG: API_CONFIG,
  
  // Services
  Auth: AuthAPI,
  Admin: AdminAPI,
  Analytics: AnalyticsAPI,
  Workshop: WorkshopAPI,
  Credit: CreditAPI,
  User: UserAPI,
  Weather: WeatherAPI,
} as const;

export default API;