"use client";

import React, { useState, useRef, useEffect } from "react";
import Image from "next/image";
import { API_ENDPOINTS } from "@/app/lib/api/config";

interface RemovalResponse {
  success: boolean;
  data?: {
    imageBase64: string;
    format: string;
    message: string;
  };
  error?: string;
}

export default function DemoAiCropPage() {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [resultImageBase64, setResultImageBase64] = useState<string | null>(
    null
  );
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [userId, setUserId] = useState<number | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Load userId from localStorage on mount
  useEffect(() => {
    try {
      const userDataStr = localStorage.getItem("user");
      if (userDataStr) {
        const userData = JSON.parse(userDataStr);
        setUserId(userData.id || userData.userId || null);
        console.log(
          "📋 Loaded userId from localStorage:",
          userData.id || userData.userId
        );
      }
    } catch (e) {
      console.warn("⚠️ Could not parse user data from localStorage:", e);
    }
  }, []);

  // Handle file selection
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Validate file type
    if (!file.type.startsWith("image/")) {
      setError("Please select a valid image file");
      return;
    }

    // Validate file size (max 10MB)
    if (file.size > 10 * 1024 * 1024) {
      setError("Image size must be less than 10MB");
      return;
    }

    setSelectedFile(file);
    setError(null);
    setSuccess(false);
    setResultImageBase64(null);

    // Create preview
    const reader = new FileReader();
    reader.onload = (e) => {
      setPreviewUrl(e.target?.result as string);
    };
    reader.readAsDataURL(file);
  };

  // Handle background removal
  const handleRemoveBackground = async () => {
    if (!selectedFile) {
      setError("Please select an image first");
      return;
    }

    setIsLoading(true);
    setError(null);
    setSuccess(false);

    try {
      // Get access token from localStorage
      const token =
        localStorage.getItem("accessToken") ||
        localStorage.getItem("authToken");
      if (!token) {
        setError("You must be logged in to use this feature");
        setIsLoading(false);
        return;
      }

      if (!userId) {
        setError("User ID not found. Please log in again");
        setIsLoading(false);
        return;
      }

      const formData = new FormData();
      formData.append("userId", userId.toString());
      formData.append("imageFile", selectedFile);

      const endpointUrl = API_ENDPOINTS.ITEM.REMOVE_BACKGROUND;
      console.log("🔄 Calling API endpoint:", endpointUrl);
      console.log("🔐 Using token:", token.substring(0, 20) + "...");

      const response = await fetch(endpointUrl, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
        },
        body: formData,
      });

      console.log("📡 Response status:", response.status);
      console.log("📡 Response headers:", {
        contentType: response.headers.get("content-type"),
        status: response.statusText,
      });

      if (!response.ok) {
        const contentType = response.headers.get("content-type");
        let errorMessage = `API error: ${response.status}`;

        try {
          if (contentType?.includes("application/json")) {
            const errorData = await response.json();
            errorMessage = errorData.error || errorData.message || errorMessage;
          } else {
            const text = await response.text();
            errorMessage = text || errorMessage;
          }
        } catch (e) {
          // If response body can't be parsed, use status message
          errorMessage = `API error: ${response.status} ${response.statusText}`;
        }

        throw new Error(errorMessage);
      }

      const contentType = response.headers.get("content-type");
      if (!contentType?.includes("application/json")) {
        const text = await response.text();
        throw new Error(
          `Invalid response format. Expected JSON but got: ${text.substring(
            0,
            100
          )}`
        );
      }

      const data: RemovalResponse = await response.json();

      if (data.success && data.data) {
        setResultImageBase64(data.data.imageBase64);
        setSuccess(true);
        setError(null);
      } else {
        throw new Error(data.error || "Unknown error occurred");
      }
    } catch (err) {
      const errorMessage =
        err instanceof Error ? err.message : "Failed to remove background";
      setError(errorMessage);
      setSuccess(false);
      setResultImageBase64(null);
    } finally {
      setIsLoading(false);
    }
  };

  // Handle clear/reset
  const handleClear = () => {
    setSelectedFile(null);
    setPreviewUrl(null);
    setResultImageBase64(null);
    setError(null);
    setSuccess(false);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  // Download result image
  const handleDownload = () => {
    if (!resultImageBase64) return;

    const link = document.createElement("a");
    link.href = `data:image/png;base64,${resultImageBase64}`;
    link.download = `background-removed-${Date.now()}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 p-8">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="mb-12 text-center">
          <h1 className="text-5xl font-bold text-white mb-2">
            Background Removal Demo
          </h1>
          <p className="text-slate-300 text-lg">
            Remove backgrounds from images using AI
          </p>
        </div>

        {/* Main Container */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Left Side - Upload Section */}
          <div className="space-y-6">
            <div className="bg-slate-800 rounded-lg p-8 border border-slate-700 shadow-xl">
              <h2 className="text-2xl font-bold text-white mb-6">
                Upload Image
              </h2>

              {/* User ID Input */}
              <div className="mb-6">
                <label className="block text-sm font-medium text-slate-300 mb-2">
                  User ID
                  {userId && (
                    <span className="text-slate-400 text-xs ml-2">
                      (Auto-loaded: {userId})
                    </span>
                  )}
                </label>
                <input
                  type="number"
                  value={userId || ""}
                  onChange={(e) => setUserId(parseInt(e.target.value) || null)}
                  className="w-full px-4 py-2 bg-slate-700 text-white rounded border border-slate-600 focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/50"
                  placeholder="User ID (loaded from your profile)"
                  disabled={!userId}
                />
              </div>

              {/* File Input */}
              <div className="mb-6">
                <label className="block text-sm font-medium text-slate-300 mb-4">
                  Select Image File
                </label>
                <div
                  onClick={() => fileInputRef.current?.click()}
                  className="border-2 border-dashed border-slate-600 rounded-lg p-8 text-center cursor-pointer hover:border-blue-500 hover:bg-slate-700/50 transition-all"
                >
                  <svg
                    className="mx-auto h-12 w-12 text-slate-400 mb-3"
                    stroke="currentColor"
                    fill="none"
                    viewBox="0 0 48 48"
                  >
                    <path
                      d="M28 8H12a4 4 0 00-4 4v20a4 4 0 004 4h24a4 4 0 004-4V20m-10-8v12m0 0l-4-4m4 4l4-4"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                  <p className="text-slate-300 mb-1">
                    {selectedFile
                      ? selectedFile.name
                      : "Click to select image or drag and drop"}
                  </p>
                  <p className="text-xs text-slate-400">
                    PNG, JPG, WebP up to 10MB
                  </p>
                </div>

                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleFileChange}
                  className="hidden"
                />
              </div>

              {/* Preview */}
              {previewUrl && (
                <div className="mb-6">
                  <p className="text-sm font-medium text-slate-300 mb-3">
                    Preview
                  </p>
                  <div className="relative w-full h-64 bg-slate-700 rounded-lg overflow-hidden border border-slate-600">
                    <img
                      src={previewUrl}
                      alt="Preview"
                      className="w-full h-full object-contain"
                    />
                  </div>
                </div>
              )}

              {/* Error Message */}
              {error && (
                <div className="mb-6 p-4 bg-red-900/50 border border-red-700 rounded-lg">
                  <p className="text-red-200 text-sm font-medium">❌ Error</p>
                  <p className="text-red-100 text-sm mt-1">{error}</p>
                </div>
              )}

              {/* Buttons */}
              <div className="flex gap-3">
                <button
                  onClick={handleRemoveBackground}
                  disabled={!selectedFile || isLoading}
                  className="flex-1 bg-blue-600 hover:bg-blue-700 disabled:bg-slate-600 disabled:cursor-not-allowed text-white font-semibold py-3 px-6 rounded-lg transition-colors flex items-center justify-center gap-2"
                >
                  {isLoading ? (
                    <>
                      <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24">
                        <circle
                          className="opacity-25"
                          cx="12"
                          cy="12"
                          r="10"
                          stroke="currentColor"
                          strokeWidth="4"
                          fill="none"
                        />
                        <path
                          className="opacity-75"
                          fill="currentColor"
                          d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                        />
                      </svg>
                      Processing...
                    </>
                  ) : (
                    <>
                      <svg
                        className="h-5 w-5"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M14 10l-2 1m0 0l-2-1m2 1v2.5M20 7l-2 1m0 0l-2-1m2 1v2.5M14 4l-2 1m0 0l-2-1m2 1v2.5"
                        />
                      </svg>
                      Remove Background
                    </>
                  )}
                </button>

                {selectedFile && (
                  <button
                    onClick={handleClear}
                    disabled={isLoading}
                    className="flex-1 bg-slate-600 hover:bg-slate-700 disabled:cursor-not-allowed text-white font-semibold py-3 px-6 rounded-lg transition-colors"
                  >
                    Clear
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Right Side - Result Section */}
          <div className="space-y-6">
            <div className="bg-slate-800 rounded-lg p-8 border border-slate-700 shadow-xl">
              <h2 className="text-2xl font-bold text-white mb-6">Result</h2>

              {success && (
                <div className="mb-6 p-4 bg-green-900/50 border border-green-700 rounded-lg">
                  <p className="text-green-200 text-sm font-medium">
                    ✅ Success!
                  </p>
                  <p className="text-green-100 text-sm mt-1">
                    Background removed successfully
                  </p>
                </div>
              )}

              {/* Result Image */}
              {resultImageBase64 ? (
                <div className="space-y-4">
                  <div className="relative w-full h-96 bg-slate-700 rounded-lg overflow-hidden border border-slate-600">
                    <img
                      src={`data:image/png;base64,${resultImageBase64}`}
                      alt="Result"
                      className="w-full h-full object-contain"
                    />
                  </div>

                  {/* Result Info */}
                  <div className="bg-slate-700 rounded-lg p-4 space-y-2">
                    <div className="flex justify-between text-sm">
                      <span className="text-slate-400">Format:</span>
                      <span className="text-white font-medium">
                        PNG (Transparent Background)
                      </span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-slate-400">Status:</span>
                      <span className="text-green-400 font-medium">
                        ✓ Background Removed
                      </span>
                    </div>
                  </div>

                  {/* Download Button */}
                  <button
                    onClick={handleDownload}
                    className="w-full bg-green-600 hover:bg-green-700 text-white font-semibold py-3 px-6 rounded-lg transition-colors flex items-center justify-center gap-2"
                  >
                    <svg
                      className="h-5 w-5"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"
                      />
                    </svg>
                    Download PNG Image
                  </button>

                  {/* Copy Base64 Button */}
                  <button
                    onClick={() => {
                      navigator.clipboard.writeText(resultImageBase64);
                      alert("Base64 copied to clipboard!");
                    }}
                    className="w-full bg-slate-600 hover:bg-slate-700 text-white font-semibold py-2 px-6 rounded-lg transition-colors flex items-center justify-center gap-2 text-sm"
                  >
                    <svg
                      className="h-4 w-4"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z"
                      />
                    </svg>
                    Copy Base64
                  </button>
                </div>
              ) : (
                <div className="flex items-center justify-center h-96 bg-slate-700 rounded-lg border-2 border-dashed border-slate-600">
                  <div className="text-center">
                    <svg
                      className="mx-auto h-12 w-12 text-slate-500 mb-3"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
                      />
                    </svg>
                    <p className="text-slate-400 text-sm">
                      Upload and process an image to see the result here
                    </p>
                  </div>
                </div>
              )}
            </div>

            {/* API Info */}
            <div className="bg-slate-800 rounded-lg p-6 border border-slate-700">
              <h3 className="text-sm font-bold text-slate-300 mb-3 uppercase">
                API Information
              </h3>
              <dl className="space-y-2 text-xs">
                <div className="flex justify-between">
                  <dt className="text-slate-400">Endpoint:</dt>
                  <dd className="text-slate-200 font-mono">
                    /api/Item/remove-background
                  </dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-slate-400">Method:</dt>
                  <dd className="text-slate-200 font-mono">POST (FormData)</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-slate-400">Output Format:</dt>
                  <dd className="text-slate-200 font-mono">PNG + Base64</dd>
                </div>
              </dl>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
