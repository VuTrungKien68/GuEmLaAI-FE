"use client";

import React from "react";
import { Zap, Image, AlertCircle } from "lucide-react";

interface ApiUsageDisplayProps {
  tryOnCount?: number;
  modelCount?: number;
  tryOnLimit?: number;
  modelLimit?: number;
}

/**
 * ApiUsageDisplay Component
 *
 * Displays real-time API usage limits for:
 * - Try-on image generation (default: 5/day)
 * - Model picture enhancement (default: 1/day)
 *
 * Features:
 * - Progress bars for visual feedback
 * - Color coded status (green/yellow/red)
 * - Percentage display
 * - Reset timer info
 */
const ApiUsageDisplay: React.FC<ApiUsageDisplayProps> = ({
  tryOnCount = 0,
  modelCount = 0,
  tryOnLimit = 5,
  modelLimit = 1,
}) => {
  // Calculate percentages
  const tryOnPercentage = Math.min((tryOnCount / tryOnLimit) * 100, 100);
  const modelPercentage = Math.min((modelCount / modelLimit) * 100, 100);

  // Calculate remaining
  const tryOnRemaining = Math.max(0, tryOnLimit - tryOnCount);
  const modelRemaining = Math.max(0, modelLimit - modelCount);

  // Determine status colors
  const getTryOnStatus = () => {
    if (tryOnCount >= tryOnLimit) return "critical";
    if (tryOnCount >= tryOnLimit * 0.8) return "warning";
    return "normal";
  };

  const getModelStatus = () => {
    if (modelCount >= modelLimit) return "critical";
    if (modelCount >= modelLimit * 0.8) return "warning";
    return "normal";
  };

  const tryOnStatus = getTryOnStatus();
  const modelStatus = getModelStatus();

  // Color mappings
  const statusColors = {
    normal: "bg-gradient-to-r from-accent to-accent/80",
    warning: "bg-gradient-to-r from-warning to-warning/80",
    critical: "bg-gradient-to-r from-error to-error/80",
  };

  const statusBgColors = {
    normal: "bg-base-300",
    warning: "bg-warning/20",
    critical: "bg-error/20",
  };

  const statusTextColors = {
    normal: "text-accent",
    warning: "text-warning",
    critical: "text-error",
  };

  return (
    <div className="w-full space-y-4 p-4 bg-base-200/50 rounded-lg border border-base-300">
      {/* Header */}
      <div className="flex items-center gap-2">
        <Zap className="w-5 h-5 text-accent" />
        <h3 className="text-sm font-semibold text-base-content">
          Daily API Usage
        </h3>
      </div>

      {/* Try-On Section */}
      <div
        className={`space-y-2 p-3 rounded-lg ${statusBgColors[tryOnStatus]}`}
      >
        {/* Title Row */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Image className={`w-4 h-4 ${statusTextColors[tryOnStatus]}`} />
            <span className="text-sm font-medium text-base-content">
              Try-On Generation
            </span>
          </div>
          <span
            className={`text-xs font-bold ${statusTextColors[tryOnStatus]}`}
          >
            {tryOnCount}/{tryOnLimit}
          </span>
        </div>

        {/* Progress Bar */}
        <div className="w-full bg-base-300 rounded-full h-2 overflow-hidden">
          <div
            className={`h-full ${statusColors[tryOnStatus]} transition-all duration-300`}
            style={{ width: `${tryOnPercentage}%` }}
          />
        </div>

        {/* Status Text */}
        <div className="flex items-center justify-between text-xs">
          <span className="text-base-content/70">
            {tryOnRemaining} {tryOnRemaining === 1 ? "attempt" : "attempts"}{" "}
            remaining
          </span>
          <span className="text-base-content/50">
            {Math.round(tryOnPercentage)}%
          </span>
        </div>

        {/* Warning/Critical Message */}
        {tryOnStatus !== "normal" && (
          <div className="flex items-start gap-2 mt-2 pt-2 border-t border-base-300">
            <AlertCircle
              className={`w-4 h-4 flex-shrink-0 mt-0.5 ${statusTextColors[tryOnStatus]}`}
            />
            <p className={`text-xs ${statusTextColors[tryOnStatus]}`}>
              {tryOnStatus === "warning"
                ? "You're running low on try-on attempts. They reset daily at midnight UTC."
                : "Daily try-on limit reached. Try again tomorrow!"}
            </p>
          </div>
        )}
      </div>

      {/* Model Enhancement Section */}
      <div
        className={`space-y-2 p-3 rounded-lg ${statusBgColors[modelStatus]}`}
      >
        {/* Title Row */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Zap className={`w-4 h-4 ${statusTextColors[modelStatus]}`} />
            <span className="text-sm font-medium text-base-content">
              Model Enhancement
            </span>
          </div>
          <span
            className={`text-xs font-bold ${statusTextColors[modelStatus]}`}
          >
            {modelCount}/{modelLimit}
          </span>
        </div>

        {/* Progress Bar */}
        <div className="w-full bg-base-300 rounded-full h-2 overflow-hidden">
          <div
            className={`h-full ${statusColors[modelStatus]} transition-all duration-300`}
            style={{ width: `${modelPercentage}%` }}
          />
        </div>

        {/* Status Text */}
        <div className="flex items-center justify-between text-xs">
          <span className="text-base-content/70">
            {modelRemaining} {modelRemaining === 1 ? "attempt" : "attempts"}{" "}
            remaining
          </span>
          <span className="text-base-content/50">
            {Math.round(modelPercentage)}%
          </span>
        </div>

        {/* Warning/Critical Message */}
        {modelStatus !== "normal" && (
          <div className="flex items-start gap-2 mt-2 pt-2 border-t border-base-300">
            <AlertCircle
              className={`w-4 h-4 flex-shrink-0 mt-0.5 ${statusTextColors[modelStatus]}`}
            />
            <p className={`text-xs ${statusTextColors[modelStatus]}`}>
              {modelStatus === "warning"
                ? "Limited model enhancement attempts available."
                : "Daily model limit reached. Try again tomorrow!"}
            </p>
          </div>
        )}
      </div>

      {/* Footer Info */}
      <div className="text-xs text-base-content/50 px-1 pt-1 border-t border-base-300">
        <p>
          Limits reset daily at{" "}
          <span className="text-base-content/70">00:00 UTC</span>
        </p>
      </div>
    </div>
  );
};

export default ApiUsageDisplay;
