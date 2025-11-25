"use client";

import { useState, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Mail, Lock, Eye, EyeOff } from "lucide-react";
import { authService } from "../../lib/auth";
import { API } from "../../lib/api";
import { useAuth } from "../../contexts/AuthContext";

// Google SVG Icon Component
const GoogleIcon = () => (
  <svg className="w-5 h-5" viewBox="0 0 24 24">
    <path
      fill="#4285F4"
      d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
    />
    <path
      fill="#34A853"
      d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
    />
    <path
      fill="#FBBC05"
      d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
    />
    <path
      fill="#EA4335"
      d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
    />
  </svg>
);

export const LoginForm = ({
  referralCode,
  returnUrl,
}: {
  referralCode?: string | null;
  returnUrl?: string | null;
} = {}) => {
  const router = useRouter();
  const { setUser } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);
  const searchParams = useSearchParams();
  const showVerificationMessage = searchParams.get("verified") === "true";
  const [showMessage, setShowMessage] = useState(false);
  const [isMounted, setIsMounted] = useState(false); // for DOM mounting

  useEffect(() => {
    if (showVerificationMessage) {
      setIsMounted(true); // mount the message
      setShowMessage(true);

      const timer = setTimeout(() => {
        setShowMessage(false);
        setTimeout(() => setIsMounted(false), 500);
      }, 2000);

      return () => clearTimeout(timer);
    }
  }, [showVerificationMessage]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      const response = await fetch(API.ENDPOINTS.AUTH.LEGACY_LOGIN, {
        method: "POST",
        mode: "cors",
        headers: API.CONFIG.DEFAULT_HEADERS,
        body: JSON.stringify({
          email,
          password,
        }),
      });

      if (response.ok) {
        const responseText = await response.text();
        const data = responseText ? JSON.parse(responseText) : {};

        // Store role as number, not string
        const userData = {
          id: data.id || Date.now().toString(),
          displayName: data.displayName || email,
          email: email,
          role: data.role || 3,
          accessToken: data.accessToken,
          referralCode: data.referralCode,
          referralStatus: data.referralStatus,
          referredById: data.referredById,
          itemUploadCount: data.itemUploadCount,
          outfitUploadCount: data.outfitUploadCount,
          virtualTryOnUsedCount: data.virtualTryOnUsedCount,
        };

        // Store everything in localStorage
        localStorage.setItem("user", JSON.stringify(userData));
        localStorage.setItem("accessToken", data.accessToken);
        localStorage.setItem("authToken", data.accessToken);
        if (data.refreshToken || data.refresh_token) {
          localStorage.setItem(
            "refreshToken",
            data.refreshToken || data.refresh_token
          );
        }
        localStorage.setItem("userRole", data.role?.toString() || "3");

        // Decode and log token expiration for debugging
        try {
          const tokenParts = data.accessToken.split(".");
          if (tokenParts.length === 3) {
            const payload = tokenParts[1];
            const base64 = payload.replace(/-/g, "+").replace(/_/g, "/");
            const jsonPayload = decodeURIComponent(
              atob(base64)
                .split("")
                .map(
                  (c: string) =>
                    "%" + ("00" + c.charCodeAt(0).toString(16)).slice(-2)
                )
                .join("")
            );
            const decoded = JSON.parse(jsonPayload);

            if (decoded.exp) {
              const expirationDate = new Date(decoded.exp * 1000);
              console.log(
                "✅ Token will expire at:",
                expirationDate.toLocaleString()
              );
            }
          }
        } catch (error) {
          console.warn("Could not decode token expiration:", error);
        }

        // Update auth context
        setUser(userData);

        // Show success message
        alert(`Login successful! Welcome back ${data.displayName || email}!`);

        // Role-based redirect
        console.log("🔍 User role:", userData.role);

        if (userData.role === 1) {
          console.log("🎯 Redirecting to admin dashboard");
          router.push("/admin");
        } else {
          console.log("🎯 Redirecting to home");
          router.push("/");
        }

        return;
      } else {
        const errorText = await response.text();
        let errorMessage;

        try {
          const errorData = JSON.parse(errorText);
          errorMessage = errorData.message || errorData.title || "Login failed";
        } catch {
          errorMessage = errorText || "Login failed";
        }

        alert(`Login failed: ${errorMessage}`);
      }
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : "Network error occurred";
      alert(`Login failed: ${errorMessage}`);
    } finally {
      setIsLoading(false);
    }
  };
  const handleGoogleLogin = async () => {
    setIsGoogleLoading(true);

    try {
      // Pass referral code to Google login handler
      await authService.loginWithGoogle(referralCode);
    } catch (error) {
      alert("Google login failed. Please try again.");
      setIsGoogleLoading(false);
    }
  };

  return (
    <div className="bg-base-200 p-8 rounded-3xl shadow-lg border border-base-300">
      {isMounted && (
        <p
          className={`text-success font-medium text-center transition-opacity duration-500 ${showMessage ? "opacity-100" : "opacity-0"
            }`}
        >
          Please check your email to verify your account before logging in.
        </p>
      )}
      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Email Input */}
        <div>
          <label
            htmlFor="email"
            className="block text-sm font-medium text-base-content mb-2"
          >
            Email
          </label>
          <div className="relative">
            <Mail className="absolute left-3 top-1/2 transform -translate-y-1/2 text-base-content/50 w-5 h-5" />
            <input
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              onBlur={(e) => e.target.reportValidity()}
              className="w-full pl-10 pr-4 py-3 bg-base-100 border border-base-300 rounded-lg focus:ring-2 focus:ring-accent focus:border-transparent text-base-content placeholder-base-content/50 transition-all"
              placeholder="Enter your email"
              required
              onInvalid={(e) =>
                (e.target as HTMLInputElement).setCustomValidity(
                  "Invalid email format"
                )
              }
              onInput={(e) =>
                (e.target as HTMLInputElement).setCustomValidity("")
              }
            />
          </div>
        </div>

        {/* Password Input */}
        <div>
          <label
            htmlFor="password"
            className="block text-sm font-medium text-base-content mb-2"
          >
            Password
          </label>
          <div className="relative">
            <Lock className="absolute left-3 top-1/2 transform -translate-y-1/2 text-base-content/50 w-5 h-5" />
            <input
              id="password"
              type={showPassword ? "text" : "password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full pl-10 pr-12 py-3 bg-base-100 border border-base-300 rounded-lg focus:ring-2 focus:ring-accent focus:border-transparent text-base-content placeholder-base-content/50 transition-all"
              placeholder="Enter your password"
              required
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute right-3 top-1/2 transform -translate-y-1/2 text-base-content/50 hover:text-base-content transition-colors"
            >
              {showPassword ? (
                <EyeOff className="w-5 h-5" />
              ) : (
                <Eye className="w-5 h-5" />
              )}
            </button>
          </div>
        </div>

        {/* Submit Button */}
        <button
          type="submit"
          disabled={isLoading || isGoogleLoading}
          className="w-full bg-gradient-to-r from-accent to-error text-accent-content py-3 rounded-lg font-medium hover:shadow-lg focus:outline-none focus:ring-2 focus:ring-accent focus:ring-offset-2 focus:ring-offset-base-200 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200 hover:scale-105"
        >
          {isLoading ? "Signing in..." : "Sign in"}
        </button>

        {/* Divider */}
        <div className="relative">
          <div className="absolute inset-0 flex items-center">
            <div className="w-full border-t border-base-300" />
          </div>
          <div className="relative flex justify-center text-sm">
            <span className="px-2 bg-base-200 text-base-content/60">
              Or continue with
            </span>
          </div>
        </div>

        {/* Google Login Button */}
        <button
          type="button"
          onClick={handleGoogleLogin}
          disabled={isLoading || isGoogleLoading}
          className="w-full flex items-center justify-center px-4 py-3 border border-base-300 rounded-lg bg-base-100 text-base-content hover:bg-base-200 focus:outline-none focus:ring-2 focus:ring-accent focus:ring-offset-2 focus:ring-offset-base-200 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200"
        >
          {isGoogleLoading ? (
            <div className="w-5 h-5 border-2 border-base-300 border-t-accent rounded-full animate-spin mr-3" />
          ) : (
            <GoogleIcon />
          )}
          <span className="ml-3 font-medium">
            {isGoogleLoading ? "Signing in..." : "Continue with Google"}
          </span>
        </button>

        {/* Links */}
        <div className="flex items-center justify-between text-sm">
          <a
            href="/forgot-password"
            className="text-accent hover:text-accent/80 transition-colors"
          >
            Forgot password?
          </a>
          <a
            href="/signup"
            className="text-accent hover:text-accent/80 transition-colors"
          >
            Create account
          </a>
        </div>
      </form>
    </div>
  );
};
