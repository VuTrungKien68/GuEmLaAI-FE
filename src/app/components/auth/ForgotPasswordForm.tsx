"use client";

import { useState, useEffect } from "react";
import { API } from "../../lib/api";

export const ForgotPasswordForm = () => {
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<"idle" | "loading" | "success">("idle");
  const [showMessage, setShowMessage] = useState(false);

  useEffect(() => {
    if (status === "success") {
      setShowMessage(true); // start showing the message
      const timer = setTimeout(() => {
        setShowMessage(false); // trigger fade out
        setTimeout(() => setStatus("idle"), 500); // remove message after fade
      }, 5000); // show message for 5 seconds
      return () => clearTimeout(timer);
    }
  }, [status]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatus("success"); // show message immediately

    // Fire the API request in the background
    try {
      const response = await fetch(API.ENDPOINTS.AUTH.FORGOT_PASSWORD, {
        method: "POST",
        headers: {
          ...API.CONFIG.DEFAULT_HEADERS,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ email }),
      });

      if (!response.ok) {
        const errorText = await response.text();
        // console.error("Forgot Password API Error:", errorText); // <-- debug error
      }
    } catch (err) {
      // console.error("Network error during forgot password:", err); // <-- debug error
    }
  };

  return (
    <div className="bg-base-200 p-8 rounded-3xl shadow-lg border border-base-300 max-w-md mx-auto space-y-4">
      {/* Success message with fade transition */}
      {status === "success" && (
        <p
          className={`text-success font-medium text-center transition-opacity duration-500 ${
            showMessage ? "opacity-100" : "opacity-0"
          }`}
        >
          If your email exists, the reset email has been sent!
        </p>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <input
            type="email"
            placeholder="Your email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full bg-base-100 border border-base-300 p-3 rounded-lg text-base-content placeholder-base-content/50 focus:ring-2 focus:ring-accent focus:border-transparent transition-all"
            required
          />
        </div>

        <button
          type="submit"
          className="w-full bg-gradient-to-r from-accent to-error text-accent-content py-3 rounded-lg font-medium hover:shadow-lg focus:outline-none focus:ring-2 focus:ring-accent focus:ring-offset-2 focus:ring-offset-base-200 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200 hover:scale-105"
          disabled={status === "loading"}
        >
          {status === "loading" ? "Sending..." : "Send Reset Link"}
        </button>
        <a
          href="/login"
          className="block text-center text-accent hover:text-accent/80 font-medium transition-colors"
        >
          {" "}
          Back to Login
        </a>
      </form>
    </div>
  );
};
