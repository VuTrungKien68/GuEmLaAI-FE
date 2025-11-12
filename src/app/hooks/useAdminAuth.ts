'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '../contexts/AuthContext';
import { isAdmin } from '../types/admin';

/**
 * Hook to protect admin routes
 * Redirects non-admin users to home page
 */
export const useAdminAuth = () => {
  const { user, isAuthenticated } = useAuth();
  const router = useRouter();

  useEffect(() => {
    // If not authenticated, redirect to login
    if (!isAuthenticated) {
      router.push('/login');
      return;
    }

    // If authenticated but not admin, redirect to home
    if (user && !isAdmin(user.role)) {
      router.push('/');
    }
  }, [user, isAuthenticated, router]);

  return {
    isAdmin: user ? isAdmin(user.role) : false,
    user,
  };
};