/**
 * Admin API Service
 * Handles all admin-related API calls
 */

import { API_CONFIG, getAuthHeaders } from './config';
import { AdminUser, DashboardStats, UpdateRoleRequest, VisitChartData } from '@/app/types/admin';

const API_BASE_URL = API_CONFIG.BASE_URLS.BACKEND;

/**
 * Get all users (admin only)
 */
export const getAllUsers = async (token: string): Promise<AdminUser[]> => {
  const url = `${API_BASE_URL}/api/Admin/users`;

  const response = await fetch(url, {
    method: 'GET',
    headers: getAuthHeaders(token),
  });

  if (!response.ok) {
    if (response.status === 403) {
      throw new Error('Access denied. Admin privileges required.');
    }
    throw new Error('Failed to fetch users');
  }

  return response.json();
};

/**
 * Get dashboard statistics (admin only)
 */
export const getDashboardStats = async (token: string): Promise<DashboardStats> => {
  const url = `${API_BASE_URL}/api/Admin/dashboard/stats`;

  const response = await fetch(url, {
    method: 'GET',
    headers: getAuthHeaders(token),
  });

  if (!response.ok) {
    if (response.status === 403) {
      throw new Error('Access denied. Admin privileges required.');
    }
    throw new Error('Failed to fetch dashboard stats');
  }

  return response.json();
};

/**
 * Get visits chart data (admin only)
 * ✅ NEW
 */
export const getVisitsChart = async (
  token: string,
  days: number = 30
): Promise<VisitChartData[]> => {
  const url = `${API_BASE_URL}/api/Admin/analytics/chart?days=${days}`;

  const response = await fetch(url, {
    method: 'GET',
    headers: getAuthHeaders(token),
  });

  if (!response.ok) {
    if (response.status === 403) {
      throw new Error('Access denied. Admin privileges required.');
    }
    throw new Error('Failed to fetch visits chart');
  }

  return response.json();
};

/**
 * Update user role (admin only)
 */
export const updateUserRole = async (
  token: string,
  userId: number,
  newRole: number
): Promise<void> => {
  const url = `${API_BASE_URL}/api/Admin/users/${userId}/role`;

  const response = await fetch(url, {
    method: 'PUT',
    headers: getAuthHeaders(token),
    body: JSON.stringify({ newRole }),
  });

  if (!response.ok) {
    if (response.status === 403) {
      throw new Error('Access denied. Admin privileges required.');
    }
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.message || 'Failed to update user role');
  }
};