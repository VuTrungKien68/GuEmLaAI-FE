"use client";

import React from "react";

interface ImageUploadSectionProps {
  onImageUpload: (event: React.ChangeEvent<HTMLInputElement>) => void;
  onTriggerUpload: () => void;
  onAISegmentation: () => void;
  isAIProcessing: boolean;
  aiError: string | null;
  capturedImage: string | null;
  fileInputRef: React.RefObject<HTMLInputElement>;
}

export const ImageUploadSection: React.FC<ImageUploadSectionProps> = ({
  onImageUpload,
  onTriggerUpload,
  onAISegmentation,
  isAIProcessing,
  aiError,
  capturedImage,
  fileInputRef,
}) => {
  if (!capturedImage) return null;

  return (
    <div className="mt-6 space-y-4 sm:space-y-6">
      {/* Upload Image Section */}
      <div className="bg-gradient-to-r from-blue-50 to-cyan-50 border-2 border-blue-200 rounded-xl p-4 sm:p-6">
        <h3 className="text-base sm:text-lg font-semibold text-gray-900 mb-3">
          Upload Different Image
        </h3>
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          onChange={onImageUpload}
          className="hidden"
        />
        <button
          onClick={onTriggerUpload}
          className="w-full px-6 py-3 sm:py-3.5 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-lg shadow-md hover:shadow-lg transition-all"
        >
          Upload New Image
        </button>
      </div>

      {/* AI Segmentation Section */}
      <div className="bg-gradient-to-r from-purple-50 to-pink-50 border-2 border-purple-200 rounded-xl p-4 sm:p-6">
        <h3 className="text-base sm:text-lg font-semibold text-gray-900 mb-2">
          Clean Garment with AI
        </h3>
        <p className="text-sm text-gray-700 mb-4">
          Use AI to automatically remove the background and smooth garment edges
          for a professional look
        </p>
        <button
          onClick={onAISegmentation}
          disabled={isAIProcessing}
          className="w-full px-6 py-3 sm:py-3.5 bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white font-semibold rounded-lg shadow-md hover:shadow-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
        >
          {isAIProcessing ? (
            <>
              <svg
                className="w-5 h-5 animate-spin"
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
              Processing with AI...
            </>
          ) : (
            <>
              <svg
                className="w-5 h-5"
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
              Clean with AI
            </>
          )}
        </button>
        {aiError && (
          <div className="mt-3 p-3 bg-red-50 border border-red-200 rounded-lg">
            <p className="text-sm text-red-700">{aiError}</p>
          </div>
        )}
      </div>
    </div>
  );
};
