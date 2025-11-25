'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '../contexts/AuthContext';
import { isAdmin } from '../types/admin';

export const useAdminAuth = () => {
  const { user, isAuthenticated } = useAuth(); 
  const router = useRouter();
  const [isChecking, setIsChecking] = useState(true);
  const [hasChecked, setHasChecked] = useState(false);

  useEffect(() => {
    // ✅ Wait until we have a definitive answer about auth
    if (user === undefined && !hasChecked) {
      // Still loading from localStorage/context
      return;
    }

    // ✅ Now we know the auth state
    setIsChecking(false);
    setHasChecked(true);

    // ✅ Only redirect if we're SURE the user is not authenticated
    // Wait a tick to ensure AuthContext is fully loaded
    const timeoutId = setTimeout(() => {
      if (!isAuthenticated || !user) {
        router.push('/login');
        return;
      }

      if (user && !isAdmin(user.role)) {
        router.push('/');
      }
    }, 50); // Small delay to ensure auth state is stable

    return () => clearTimeout(timeoutId);
  }, [user, isAuthenticated, router, hasChecked]); 

  return {
    isAdmin: user ? isAdmin(user.role) : false,
    user,
    loading: isChecking || user === undefined,
  };
};