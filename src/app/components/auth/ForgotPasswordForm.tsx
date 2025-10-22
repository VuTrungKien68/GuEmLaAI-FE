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
    <div className="bg-white p-8 rounded-lg shadow-lg max-w-md mx-auto space-y-4">
      {/* <h2 className="text-xl font-semibold text-center">Forgot Password</h2> */}

      {/* Success message with fade transition */}
      {status === "success" && (
        <p
          className={`text-green-600 font-medium text-center transition-opacity duration-500 ${showMessage ? "opacity-100" : "opacity-0"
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
            className="w-full border p-2 rounded-lg"
            required
          />
        </div>

        <button
          type="submit"
          className="w-full bg-blue-600 text-white py-2 rounded-lg hover:bg-blue-700"
          disabled={status === "loading"}
        >
          {status === "loading" ? "Sending..." : "Send Reset Link"}
        </button>
        <a
          href="/login"
          className="text-blue-600 hover:text-blue-500 font-medium"
        > Back to Login
        </a>
      </form>
    </div>
  );
};
