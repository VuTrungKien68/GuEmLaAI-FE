/**
 * Admin Dashboard Type Definitions
 */

export interface AdminUser {
  id: number;
  email: string;
  displayName: string;
  role: number;
  createDate: string;
}

export interface DashboardStats {
  totalUsers: number;
  totalItems: number;
  totalOutfits: number;
  timestamp: string;
}

export interface UpdateRoleRequest {
  newRole: number;
}

export enum UserRole {
  Admin = 1,
  User = 3,  
}

export const isAdmin = (role: number): boolean => {
  return role === UserRole.Admin;  // role === 1
};