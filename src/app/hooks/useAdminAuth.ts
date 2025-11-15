'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '../contexts/AuthContext';
import { isAdmin } from '../types/admin';

export const useAdminAuth = () => {
  const { user, isAuthenticated } = useAuth(); 
  const router = useRouter();
  const [isChecking, setIsChecking] = useState(true);

  useEffect(() => {
    // ✅ Wait until we have a definitive answer about auth
    if (user === undefined) {
      // Still loading from localStorage/context
      return;
    }

    // ✅ Now we know the auth state
    setIsChecking(false);

    if (!isAuthenticated) {
      router.push('/login');
      return;
    }

    if (user && !isAdmin(user.role)) {
      router.push('/');
    }
  }, [user, isAuthenticated, router]); 

  return {
    isAdmin: user ? isAdmin(user.role) : false,
    user,
    loading: isChecking,
  };
};