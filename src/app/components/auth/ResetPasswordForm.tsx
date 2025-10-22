"use client";

import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { API } from "../../lib/api";

interface ResetPasswordFormProps {
  redirectDelay?: number;
}

export const ResetPasswordForm = ({ redirectDelay = 3 }: ResetPasswordFormProps) => {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [status, setStatus] = useState<"idle" | "loading" | "success" | "error">("idle");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [countdown, setCountdown] = useState(redirectDelay);

  const id = searchParams.get("id");
  const validator = searchParams.get("validator");

  useEffect(() => {
    if (!id || !validator) {
      setStatus("error");
      setErrorMessage("Invalid or missing reset link.");
    }
  }, [id, validator]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (newPassword !== confirmPassword) {
      setErrorMessage("Passwords do not match.");
      return;
    }

    if (!id || !validator) {
      setErrorMessage("Reset token not found.");
      return;
    }

    setStatus("loading");
    setErrorMessage(null);

    try {
      const response = await fetch(API.ENDPOINTS.AUTH.RESET_PASSWORD, {
        method: "POST",
        headers: {
          ...API.CONFIG.DEFAULT_HEADERS,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          id,                // Guid Id from URL
          validator,         // plain validator from URL
          newPassword,
          confirmPassword,
        }),
      });

      if (response.ok) {
        setStatus("success");
        let seconds = redirectDelay;
        setCountdown(seconds);

        const interval = setInterval(() => {
          seconds -= 1;
          setCountdown(seconds);
          if (seconds <= 0) {
            clearInterval(interval);
            router.push("/login");
          }
        }, 1000);
      } else {
        const errorText = await response.text();
        try {
          const errorData = JSON.parse(errorText);
          setErrorMessage(errorData.message || errorData.title || "Password reset failed");
        } catch {
          setErrorMessage(errorText || "Password reset failed");
        }
        setStatus("error");
      }
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "Network error occurred"
      );
      setStatus("error");
    }
  };

  return (
    <div className="bg-white p-8 rounded-lg shadow-lg max-w-md mx-auto">
      {status !== "success" && (
        <form onSubmit={handleSubmit} className="space-y-4">
          {/* <h2 className="text-xl font-semibold text-center">Reset Your Password</h2> */}

          <div>
            <input
              type="password"
              placeholder="New password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="w-full border p-2 rounded-lg"
              required
              minLength={6}
            />
          </div>

          <div>
            <input
              type="password"
              placeholder="Confirm new password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="w-full border p-2 rounded-lg"
              required
            />
          </div>

          {errorMessage && (
            <p className="text-red-600 text-sm">{errorMessage}</p>
          )}

          <button
            type="submit"
            disabled={status === "loading"}
            className="w-full bg-blue-600 text-white py-2 rounded-lg hover:bg-blue-700 disabled:opacity-50"
          >
            {status === "loading" ? "Resetting..." : "Reset Password"}
          </button>
        </form>
      )}

      {status === "success" && (
        <p className="text-green-600 font-medium text-center">
          Password reset successfully! Redirecting to login in {countdown}s...
        </p>
      )}
    </div>
  );
};
