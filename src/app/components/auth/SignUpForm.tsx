"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { User, Lock, Eye, EyeOff, Mail } from "lucide-react";
import { authService } from "../../lib/auth";
import { API } from "../../lib/api";
import { AlertCircle } from "lucide-react";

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

export const SignUpForm = ({
  referralCode,
}: {
  referralCode?: string | null;
}) => {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);
  const [errors, setErrors] = useState({
    email: "",
    username: "",
    password: "",
    confirmPassword: "",
  });

  const PasswordRule = ({ valid, text }: { valid: boolean; text: string }) => (
    <li
      className={`flex items-center space-x-2 ${
        valid ? "text-success" : "text-error"
      }`}
    >
      {valid ? (
        <span className="text-success">✔</span>
      ) : (
        <span className="text-error">✖</span>
      )}
      <span>{text}</span>
    </li>
  );

  const isPasswordValid =
    password.length >= 8 &&
    /[A-Z]/.test(password) &&
    /[a-z]/.test(password) &&
    /[0-9]/.test(password) &&
    /[^A-Za-z0-9]/.test(password);

  const isPasswordMatch = password === confirmPassword;

  const validateForm = () => {
    const newErrors = {
      email: "",
      username: "",
      password: "",
      confirmPassword: "",
    };

    // Email validation
    if (!email.trim()) {
      newErrors.email = "Email is required";
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      newErrors.email = "Please enter a valid email address";
    }

    // Username validation
    if (!username.trim()) {
      newErrors.username = "Username is required";
    } else if (username.length < 3) {
      newErrors.username = "Username must be at least 3 characters";
    }

    // Password validation
    if (!password) {
      newErrors.password = "Password is required";
    } else if (password.length < 8) {
      newErrors.password = "Password must be at least 8 characters";
    }

    // Confirm password validation
    if (!confirmPassword) {
      newErrors.confirmPassword = "Please confirm your password";
    } else if (password !== confirmPassword) {
      newErrors.confirmPassword = "Passwords do not match";
    }

    setErrors(newErrors);
    return !Object.values(newErrors).some((error) => error !== "");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!validateForm()) {
      return;
    }

    setIsLoading(true);

    try {
      const requestBody: {
        username: string;
        password: string;
        confirmPassword: string;
        email: string;
        referralCode?: string;
      } = {
        username,
        password,
        confirmPassword,
        email,
      };

      // Include referralCode if it exists
      if (referralCode) {
        requestBody.referralCode = referralCode;
      }

      const response = await fetch(API.ENDPOINTS.AUTH.REGISTER, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify(requestBody),
      });

      if (response.ok) {
        let data;
        const responseText = await response.text();

        try {
          data = responseText ? JSON.parse(responseText) : {};
        } catch (jsonError) {
          console.warn(
            "⚠️ Response is not valid JSON, using fallback:",
            responseText
          );
          data = { message: "Registration successful" };
        }

        console.log("✅ Registration successful:", data);
        // Show success message briefly then redirect
        const welcomeMessage = data.displayName
          ? `Registration successful! Welcome ${data.displayName}! Redirecting to login...`
          : "Registration successful! Redirecting to login...";
        alert(welcomeMessage);

        // Redirect to login page after a short delay
        setTimeout(() => {
          router.push("/login?verified=true");
        }, 1000);
      } else {
        const errorText = await response.text();
        console.error("❌ Registration failed:", errorText);

        let errorMessage;
        try {
          const errorData = JSON.parse(errorText);
          errorMessage = errorData.message || errorData.title || "asd";
        } catch {
          errorMessage = errorText || "asd";
        }

        if (errorMessage.includes("Email") || errorMessage.includes("email")) {
          setErrors((prev) => ({ ...prev, email: "Email đã được đăng ký" }));
        } else {
          setErrors((prev) => ({ ...prev, email: errorMessage }));
        }
      }
    } catch (error) {
      console.error("🔥 Network error:", error);

      const errorMessage =
        error instanceof Error ? error.message : "Unknown error";

      // Handle SSL certificate issues common with localhost HTTPS
      if (
        errorMessage.includes("SSL") ||
        errorMessage.includes("certificate") ||
        errorMessage.includes("ERR_CERT")
      ) {
        alert("SSL Certificate Error:");
      } else if (error instanceof TypeError && errorMessage.includes("fetch")) {
        alert(
          "Cannot connect to server. Please check if the API server is running"
        );
      } else {
        alert(`Network error: ${errorMessage}`);
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleGoogleSignUp = async () => {
    setIsGoogleLoading(true);

    try {
      // Pass referral code to Google login handler
      await authService.loginWithGoogle(referralCode);
    } catch (error) {
      console.error("Google signup failed:", error);
      setIsGoogleLoading(false);
      // TODO: Show error message to user
    }
  };

  return (
    <div className="bg-base-200 p-8 rounded-3xl shadow-lg border border-base-300">
      <form onSubmit={handleSubmit} className="space-y-6">
        <h2 className="text-3xl sm:text-4xl font-bold text-base-content break-words">
          Đăng Kí Tài Khoản
        </h2>
        {/* Links */}
        <div className="text-center text-sm">
          <span className="text-base-content/60">
            Already have an account?{" "}
          </span>
          <a
            href="/login"
            className="text-accent hover:text-accent/80 font-medium transition-colors"
          >
            Sign in
          </a>
        </div>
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
              className={`w-full pl-10 pr-4 py-3 bg-base-100 border rounded-lg focus:ring-2 focus:ring-accent focus:border-transparent transition-all ${
                errors.email ? "border-error" : "border-base-300"
              }`}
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
          {errors.email && (
            <div className="mt-1 flex items-center text-sm text-error">
              <AlertCircle className="w-4 h-4 mr-1" />
              {/* <span>{errors.email}</span> */}
              <span>Email already exists.</span>
            </div>
          )}
        </div>

        {/* Username Input */}
        <div>
          <label
            htmlFor="username"
            className="block text-sm font-medium text-base-content mb-2"
          >
            Username
          </label>
          <div className="relative">
            <User className="absolute left-3 top-1/2 transform -translate-y-1/2 text-base-content/50 w-5 h-5" />
            <input
              id="username"
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className={`w-full pl-10 pr-4 py-3 bg-base-100 border rounded-lg focus:ring-2 focus:ring-accent focus:border-transparent transition-all ${
                errors.username ? "border-error" : "border-base-300"
              }`}
              placeholder="Enter your username"
              required
            />
          </div>
          {errors.username && (
            <p className="mt-1 text-sm text-error">{errors.username}</p>
          )}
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
              className={`w-full pl-10 pr-12 py-3 bg-base-100 border rounded-lg focus:ring-2 focus:ring-accent focus:border-transparent transition-all ${
                password && !isPasswordValid
                  ? "border-error"
                  : "border-base-300"
              }`}
              placeholder="Enter your password"
              required
            />
            <button
              type="button"
              tabIndex={-1}
              onClick={() => setShowPassword(!showPassword)}
              className="absolute right-3 top-1/2 transform -translate-y-1/2 text-base-content/50 hover:text-base-content"
            >
              {showPassword ? (
                <EyeOff className="w-5 h-5" />
              ) : (
                <Eye className="w-5 h-5" />
              )}
            </button>
          </div>

          {/* Password requirement checklist */}
          {password && (
            <div className="mt-3 p-3 bg-base-100 border border-base-300 rounded-lg text-sm">
              <p className="font-medium text-base-content mb-2">
                Password requirements:
              </p>
              <ul className="space-y-1">
                <PasswordRule
                  valid={password.length >= 8}
                  text="At least 8 characters"
                />
                <PasswordRule
                  valid={/[A-Z]/.test(password)}
                  text="At least 1 uppercase letter"
                />
                <PasswordRule
                  valid={/[a-z]/.test(password)}
                  text="At least 1 lowercase letter"
                />
                <PasswordRule
                  valid={/[0-9]/.test(password)}
                  text="At least 1 number"
                />
                <PasswordRule
                  valid={/[^A-Za-z0-9]/.test(password)}
                  text="At least 1 special character"
                />
              </ul>
            </div>
          )}
        </div>

        {/* Confirm Password Input */}
        <div>
          <label
            htmlFor="confirmPassword"
            className="block text-sm font-medium text-base-content mb-2"
          >
            Confirm Password
          </label>
          <div className="relative">
            <Lock className="absolute left-3 top-1/2 transform -translate-y-1/2 text-base-content/50 w-5 h-5" />
            <input
              id="confirmPassword"
              type={showConfirmPassword ? "text" : "password"}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className={`w-full pl-10 pr-12 py-3 bg-base-100 border rounded-lg focus:ring-2 focus:ring-accent focus:border-transparent transition-all ${
                errors.confirmPassword ? "border-error" : "border-base-300"
              }`}
              placeholder="Confirm your password"
              required
            />
            <button
              type="button"
              tabIndex={-1}
              onClick={() => setShowConfirmPassword(!showConfirmPassword)}
              className="absolute right-3 top-1/2 transform -translate-y-1/2 text-base-content/50 hover:text-base-content"
            >
              {showConfirmPassword ? (
                <EyeOff className="w-5 h-5" />
              ) : (
                <Eye className="w-5 h-5" />
              )}
            </button>
          </div>
          {confirmPassword && (
            <div className="mt-3 p-3 bg-gray-50 border border-gray-200 rounded-lg text-sm">
              {/* <p className="font-medium text-gray-700 mb-2">Password requirements:</p> */}
              <ul className="space-y-1">
                <PasswordRule valid={isPasswordMatch} text="Passwords match" />
              </ul>
            </div>
          )}
          {errors.confirmPassword && (
            <p className="mt-1 text-sm text-error">{errors.confirmPassword}</p>
          )}
        </div>

        {/* Submit Button */}
        <button
          type="submit"
          disabled={!isPasswordValid || isLoading || isGoogleLoading || !isPasswordMatch}
          className={`w-full py-3 rounded-lg font-medium focus:outline-none focus:ring-2 focus:ring-offset-2 transition-all
    ${!isPasswordValid || isLoading || isGoogleLoading || !isPasswordMatch
              ? "bg-gray-300 text-gray-500 cursor-not-allowed"
              : "bg-gradient-to-r from-cyan-500 to-blue-600 text-white hover:from-cyan-600 hover:to-blue-700 focus:ring-blue-500"
            }`}
        >
          {isLoading ? "Creating account..." : "Create account"}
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

        {/* Google Sign Up Button */}
        <button
          type="button"
          onClick={handleGoogleSignUp}
          disabled={isLoading || isGoogleLoading}
          className="w-full flex items-center justify-center px-4 py-3 border border-base-300 rounded-lg bg-base-100 text-base-content hover:bg-base-300 focus:outline-none focus:ring-2 focus:ring-accent focus:ring-offset-2 focus:ring-offset-base-200 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200 hover:scale-105"
        >
          {isGoogleLoading ? (
            <div className="w-5 h-5 border-2 border-base-300 border-t-accent rounded-full animate-spin mr-3" />
          ) : (
            <GoogleIcon />
          )}
          <span className="ml-3 font-medium">
            {isGoogleLoading ? "Signing up..." : "Continue with Google"}
          </span>
        </button>
      </form>
    </div>
  );
};
