"use client";

import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  ReactNode,
} from "react";
import { User } from "../types/auth";
import { isTokenExpired, clearAuthData } from "../lib/tokenUtils";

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
    const storedUser = localStorage.getItem("user");
    const storedToken = localStorage.getItem("accessToken");

    if (storedUser && storedToken) {
      // Check if token is expired
      if (isTokenExpired(storedToken)) {
        console.log("🔒 Token expired on app start, logging out...");
        clearAuthData();
        setUser(null);
        return;
      }

      try {
        const userData = JSON.parse(storedUser);
        setUser(userData);
        console.log("✅ Valid token found, user logged in");
      } catch (error) {
        console.error("Error parsing stored user data:", error);
        clearAuthData();
      }
    }
  }, []);

  // Periodic token expiration check (every 60 seconds)
  useEffect(() => {
    if (!user) return;

    const intervalId = setInterval(() => {
      const storedToken = localStorage.getItem("accessToken");

      if (!storedToken || isTokenExpired(storedToken)) {
        console.log("🔒 Token expired during session, logging out...");
        alert("Your session has expired. Please log in again.");
        logout();
      }
    }, 60000); // Check every 60 seconds

    return () => clearInterval(intervalId);
  }, [user]);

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
