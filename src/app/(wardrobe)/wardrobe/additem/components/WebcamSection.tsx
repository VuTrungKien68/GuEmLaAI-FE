"use client";

import React, { useRef, useState } from "react";
import { Menu, X } from "lucide-react";

interface WebcamSectionProps {
  isStreamActive: boolean;
  capturedImage: string | null;
  isMobile: boolean;
  isLoading: boolean;
  showFlash: boolean;
  error: string;
  hasPreloaded: boolean;
  isPreloading: boolean;
  preloadProgress: number;
  preloadMessage: string;
  videoRef: React.RefObject<HTMLVideoElement>;
  canvasRef: React.RefObject<HTMLCanvasElement>;
  onEnableStream: () => void;
  onStopStream: () => void;
  onCapturePhoto: () => void;
  onSwitchCamera: () => void;
  onClearPhoto: () => void;
  onPreloadModel: () => void;
  isMobileSidebarOpen: boolean;
  onToggleSidebar: () => void;
}

export const WebcamSection: React.FC<WebcamSectionProps> = ({
  isStreamActive,
  capturedImage,
  isMobile,
  isLoading,
  showFlash,
  error,
  hasPreloaded,
  isPreloading,
  preloadProgress,
  preloadMessage,
  videoRef,
  canvasRef,
  onEnableStream,
  onStopStream,
  onCapturePhoto,
  onSwitchCamera,
  onClearPhoto,
  onPreloadModel,
  isMobileSidebarOpen,
  onToggleSidebar,
}) => {
  return (
    <>
      {/* Model Preload Section */}
      {!hasPreloaded && !isPreloading && (
        <div className="mb-4 sm:mb-6 bg-gradient-to-r from-purple-50 to-indigo-50 border-2 border-purple-200 rounded-xl p-4 sm:p-5">
          <div className="flex items-start space-x-3 sm:space-x-4">
            <div className="flex-shrink-0">
              <div className="w-10 h-10 sm:w-12 sm:h-12 bg-purple-100 rounded-full flex items-center justify-center">
                <svg
                  className="w-5 h-5 sm:w-6 sm:h-6 text-purple-600"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M13 10V3L4 14h7v7l9-11h-7z"
                  />
                </svg>
              </div>
            </div>
            <div className="flex-1 min-w-0">
              <h3 className="text-sm sm:text-base font-semibold text-purple-900 mb-1">
                First Time Here? Preload AI Model
              </h3>
              <p className="text-xs sm:text-sm text-purple-700 mb-3">
                Download and cache the segmentation model for faster
                performance. This only needs to be done once and will be stored
                in your browser.
              </p>
              <button
                onClick={onPreloadModel}
                className="inline-flex items-center px-4 sm:px-5 py-2 sm:py-2.5 bg-gradient-to-r from-purple-600 to-indigo-600 text-white text-sm font-semibold rounded-lg hover:from-purple-700 hover:to-indigo-700 transition-all shadow-md hover:shadow-lg transform hover:scale-105"
              >
                <svg
                  className="w-4 h-4 mr-2"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"
                  />
                </svg>
                Preload Model (~10-30 MB)
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Preload Progress */}
      {isPreloading && (
        <div className="mb-4 sm:mb-6 bg-blue-50 border-2 border-blue-200 rounded-xl p-4 sm:p-5">
          <div className="flex items-start space-x-3 sm:space-x-4">
            <div className="flex-shrink-0">
              <div className="w-10 h-10 sm:w-12 sm:h-12 bg-blue-100 rounded-full flex items-center justify-center">
                <svg
                  className="w-6 h-6 sm:w-7 sm:h-7 text-blue-600 animate-spin"
                  fill="none"
                  viewBox="0 0 24 24"
                >
                  <circle
                    className="opacity-25"
                    cx="12"
                    cy="12"
                    r="10"
                    stroke="currentColor"
                    strokeWidth="4"
                  />
                  <path
                    className="opacity-75"
                    fill="currentColor"
                    d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                  />
                </svg>
              </div>
            </div>
            <div className="flex-1 min-w-0">
              <h3 className="text-sm sm:text-base font-semibold text-blue-900 mb-2">
                {preloadMessage}
              </h3>
              <div className="w-full bg-blue-200 rounded-full h-3 overflow-hidden shadow-inner">
                <div
                  className="bg-gradient-to-r from-blue-500 to-blue-600 h-3 rounded-full transition-all duration-300 ease-out"
                  style={{ width: `${preloadProgress}%` }}
                />
              </div>
              <p className="text-xs sm:text-sm text-blue-700 mt-2 font-medium">
                {preloadProgress}% complete
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Preload Success */}
      {hasPreloaded && !isPreloading && preloadMessage && (
        <div className="mb-4 sm:mb-6 bg-green-50 border-2 border-green-200 rounded-xl p-4">
          <div className="flex items-center space-x-3">
            <div className="w-8 h-8 sm:w-10 sm:h-10 bg-green-100 rounded-full flex items-center justify-center flex-shrink-0">
              <svg
                className="w-5 h-5 sm:w-6 sm:h-6 text-green-600"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"
                />
              </svg>
            </div>
            <p className="text-sm sm:text-base font-medium text-green-800">
              {preloadMessage}
            </p>
          </div>
        </div>
      )}

      {/* Mobile indicator */}
      {isMobile && (
        <div className="mb-4 bg-gradient-to-r from-purple-50 to-pink-50 border-2 border-purple-200 rounded-xl p-3 sm:p-4">
          <div className="flex items-center justify-center text-purple-700 text-xs sm:text-sm">
            <div className="w-8 h-8 bg-purple-100 rounded-full flex items-center justify-center mr-3 flex-shrink-0">
              <svg
                className="w-4 h-4 sm:w-5 sm:h-5"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M12 18h.01M8 21h8a2 2 0 002-2V5a2 2 0 00-2-2H8a2 2 0 00-2 2v14a2 2 0 002 2z"
                />
              </svg>
            </div>
            <span className="font-semibold">
              Mobile Mode Active - Flip camera available
            </span>
          </div>
        </div>
      )}

      {/* Error message */}
      {error && (
        <div className="mb-4 bg-red-50 border-2 border-red-200 rounded-xl p-4 sm:p-5">
          <div className="flex space-x-3 sm:space-x-4">
            <div className="flex-shrink-0">
              <div className="w-10 h-10 sm:w-12 sm:h-12 bg-red-100 rounded-full flex items-center justify-center">
                <svg
                  className="w-5 h-5 sm:w-6 sm:h-6 text-red-600"
                  viewBox="0 0 20 20"
                  fill="currentColor"
                >
                  <path
                    fillRule="evenodd"
                    d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z"
                    clipRule="evenodd"
                  />
                </svg>
              </div>
            </div>
            <div className="flex-1 min-w-0">
              <h3 className="text-sm sm:text-base font-semibold text-red-900 mb-1">
                Webcam Access Error
              </h3>
              <p className="text-xs sm:text-sm text-red-700">{error}</p>
            </div>
          </div>
        </div>
      )}

      {/* Video display - Visually hidden when photo is captured */}
      <div
        className={`flex justify-center w-full ${
          capturedImage ? "hidden" : ""
        }`}
      >
        <div className="relative bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900 rounded-2xl overflow-hidden w-full max-w-3xl shadow-2xl border border-gray-700">
          {isStreamActive ? (
            <>
              <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                className="w-full h-auto"
                style={{ maxHeight: "600px", minHeight: "400px" }}
              />
              {/* Flash effect */}
              {showFlash && (
                <div className="absolute inset-0 bg-white animate-pulse z-10" />
              )}

              {/* Control buttons overlay - Bottom center */}
              <div className="absolute bottom-4 sm:bottom-6 left-0 right-0 flex justify-center items-center gap-3 sm:gap-4 px-4">
                {/* Flip Camera (Mobile only) */}
                {isMobile && (
                  <button
                    onClick={onSwitchCamera}
                    disabled={isLoading}
                    className="p-3 sm:p-3.5 bg-white/95 hover:bg-white text-gray-800 rounded-full shadow-xl disabled:opacity-50 disabled:cursor-not-allowed transition-all hover:scale-110 hover:shadow-2xl backdrop-blur-sm border border-gray-200"
                    title="Flip Camera"
                  >
                    <svg
                      className="w-5 h-5 sm:w-6 sm:h-6"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
                      />
                    </svg>
                  </button>
                )}

                {/* Capture Photo - Large center button */}
                <button
                  onClick={onCapturePhoto}
                  className="p-4 sm:p-5 bg-gradient-to-br from-green-500 to-emerald-600 hover:from-green-600 hover:to-emerald-700 text-white rounded-full shadow-2xl transition-all hover:scale-110 hover:shadow-green-500/50 border-2 border-white/20"
                  title="Capture Photo"
                >
                  <svg
                    className="w-7 h-7 sm:w-8 sm:h-8"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2.5}
                      d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z"
                    />
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2.5}
                      d="M15 13a3 3 0 11-6 0 3 3 0 016 0z"
                    />
                  </svg>
                </button>

                {/* Stop Camera */}
                <button
                  onClick={onStopStream}
                  className="p-3 sm:p-3.5 bg-gradient-to-br from-red-500 to-rose-600 hover:from-red-600 hover:to-rose-700 text-white rounded-full shadow-xl transition-all hover:scale-110 hover:shadow-2xl border border-white/20"
                  title="Stop Camera"
                >
                  <svg
                    className="w-5 h-5 sm:w-6 sm:h-6"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                    />
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M9 10a1 1 0 011-1h4a1 1 0 011 1v4a1 1 0 01-1 1h-4a1 1 0 01-1-1v-4z"
                    />
                  </svg>
                </button>
              </div>
            </>
          ) : (
            <div className="h-96 sm:h-[500px] flex flex-col items-center justify-center bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900">
              <svg
                className="w-16 h-16 sm:w-20 sm:h-20 text-gray-600 mb-4"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={1.5}
                  d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z"
                />
              </svg>
              <button
                onClick={onEnableStream}
                disabled={isLoading}
                className="px-6 sm:px-8 py-3 sm:py-3.5 bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 text-white font-semibold rounded-lg shadow-lg hover:shadow-xl transition-all disabled:opacity-50 disabled:cursor-not-allowed transform hover:scale-105"
              >
                {isLoading ? "Opening Camera..." : "Start Webcam"}
              </button>
            </div>
          )}
          <canvas ref={canvasRef} className="hidden" />
        </div>
      </div>

      {/* Captured Photo Display */}
      {capturedImage && (
        <div className="flex justify-center w-full">
          <div className="relative bg-gray-900 rounded-2xl overflow-hidden w-full max-w-3xl shadow-2xl border border-gray-700">
            <img
              src={capturedImage}
              alt="Captured Photo"
              className="w-full h-auto"
            />
            {/* Photo action buttons */}
            <div className="absolute bottom-4 sm:bottom-6 left-0 right-0 flex justify-center gap-3 sm:gap-4 px-4">
              <button
                onClick={onClearPhoto}
                className="px-6 sm:px-8 py-2.5 sm:py-3 bg-red-600 hover:bg-red-700 text-white font-semibold rounded-lg shadow-lg hover:shadow-xl transition-all"
              >
                Retake Photo
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
