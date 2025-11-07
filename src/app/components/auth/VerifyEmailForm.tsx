"use client";

import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { API } from "../../lib/api";

interface VerifyEmailFormProps {
  redirectDelay?: number;
}

export const VerifyEmailForm = ({
  redirectDelay = 3,
}: VerifyEmailFormProps) => {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [status, setStatus] = useState<"loading" | "success" | "error">(
    "loading"
  );
  const [countdown, setCountdown] = useState(redirectDelay);

  useEffect(() => {
    const token = searchParams.get("token");
    if (!token) {
      setStatus("error");
      return;
    }

    const verifyEmail = async () => {
      try {
        const response = await fetch(
          `${API.ENDPOINTS.AUTH.VERIFY}?token=${token}`,
          {
            method: "GET",
            mode: "cors",
            headers: API.CONFIG.DEFAULT_HEADERS,
          }
        );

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
          let errorMessage;

          try {
            const errorData = JSON.parse(errorText);
            errorMessage =
              errorData.message || errorData.title || "Verification failed";
          } catch {
            errorMessage = errorText || "Verification failed";
          }
          console.error("Verification failed:", errorMessage);
          setStatus("error");
        }
      } catch (error) {
        // ❌ Network or unexpected error
        const errorMessage =
          error instanceof Error ? error.message : "Network error occurred";
        console.error("Verification error:", errorMessage);
        setStatus("error");
      }
    };

    verifyEmail();
  }, [searchParams, redirectDelay, router]);

  return (
    <div className="bg-base-200 p-8 rounded-3xl shadow-lg border border-base-300 text-center space-y-4 max-w-md mx-auto">
      {status === "loading" && (
        <>
          <p className="text-base-content/60">
            Verifying your email, please wait...
          </p>
          <div className="flex justify-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-accent"></div>
          </div>
        </>
      )}
      {status === "success" && (
        <p className="text-success font-medium text-lg">
          Email verified successfully! Redirecting to login in {countdown}s...
        </p>
      )}
      {status === "error" && (
        <p className="text-error font-medium">
          Verification failed. Please try again or request a new link.
        </p>
      )}
    </div>
  );
};
