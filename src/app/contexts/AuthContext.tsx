"use client";

import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  ReactNode,
} from "react";
import { User } from "../types/auth";
import {
  isTokenExpired,
  clearAuthData,
  refreshAccessToken,
} from "../lib/tokenUtils";
import { getUserProfile } from "../lib/api/user";

interface AuthContextType {
  user: User | null;
  setUser: (user: User | null) => void;
  logout: () => void;
  isAuthenticated: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

interface AuthProviderProps {
  children: ReactNode;
}

export const AuthProvider: React.FC<AuthProviderProps> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);

  useEffect(() => {
    // Check if user is already logged in on app start
    const bootstrap = async () => {
      const storedUser = localStorage.getItem("user");
      const storedToken = localStorage.getItem("accessToken");

      if (storedUser && storedToken) {
        let tokenToUse = storedToken;

        // Refresh if expired
        if (isTokenExpired(storedToken)) {
          const refreshed = await refreshAccessToken();
          if (!refreshed) {
            console.log("🔒 Token expired on app start, logging out...");
            clearAuthData();
            setUser(null);
            return;
          }
          tokenToUse = refreshed;
        }

        try {
          const userData = JSON.parse(storedUser);
          setUser(userData);
          console.log("✅ Valid token found, user logged in");

          // Fetch complete user profile from backend to get profilePictureUrl and other data
          // This ensures the profile image is available immediately on page load
          fetchAndUpdateUserProfile(tokenToUse, userData);
        } catch (error) {
          console.error("Error parsing stored user data:", error);
          clearAuthData();
        }
      }
    };

    bootstrap();
  }, []);

  // Periodic token expiration check (every 60 seconds)
  useEffect(() => {
    if (!user) return;

    const intervalId = setInterval(() => {
      const storedToken = localStorage.getItem("accessToken");

      if (!storedToken || isTokenExpired(storedToken)) {
        (async () => {
          const refreshed = await refreshAccessToken();
          if (refreshed) {
            return;
          }
          console.log("🔒 Token expired during session, logging out...");
          alert("Your session has expired. Please log in again.");
          logout();
        })();
      }
    }, 60000); // Check every 60 seconds

    return () => clearInterval(intervalId);
  }, [user]);

  /**
   * Fetch complete user profile from backend and update localStorage
   * This ensures avatar, bio, and other profile data are available immediately
   * Also fetches fresh presigned URLs for model pictures (expires every 120 seconds)
   */
  const fetchAndUpdateUserProfile = async (token: string, storedUser: User) => {
    try {
      console.log(
        "📋 USER PROFILE FETCH: Requesting fresh user profile from backend..."
      );
      const fullProfile = await getUserProfile(token);
      console.log(
        "✅ USER PROFILE FETCH: Backend responded with profile data",
        {
          hasModelPicture: !!fullProfile.modelPicture,
          hasModelPictureUrl: !!fullProfile.modelPictureUrl,
          hasDisplayName: !!fullProfile.displayName,
          hasProfilePicture: !!fullProfile.profilePictureUrl,
        }
      );

      // Merge fetched profile with stored user data
      const updatedUser: User = {
        ...storedUser,
        displayName: fullProfile.displayName || storedUser.displayName,
        avatar: fullProfile.profilePictureUrl, // Add the profile picture URL
        modelPicture: fullProfile.modelPicture || storedUser.modelPicture,
        modelPictureUrl:
          fullProfile.modelPictureUrl || storedUser.modelPictureUrl,
        // Keep other existing fields
      };

      // Update localStorage with complete profile data
      localStorage.setItem("user", JSON.stringify(updatedUser));
      console.log("💾 USER PROFILE FETCH: Profile saved to localStorage");

      // Update React state to trigger re-render in Header and other components
      setUser(updatedUser);
      console.log(
        "✅ USER PROFILE FETCH: React state updated, components will re-render"
      );

      console.log("✅ User profile fetched and updated in localStorage");
    } catch (error) {
      // If profile fetch fails, just continue with stored user data
      console.warn("⚠️ Could not fetch user profile from backend:", error);
      // User can still use the app with incomplete profile data
    }
  };

  const logout = () => {
    setUser(null);
    clearAuthData();
    console.log("👋 User logged out");
  };

  const value: AuthContextType = {
    user,
    setUser,
    logout,
    isAuthenticated: !!user,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
};
