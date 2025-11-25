"use client";

import React, { useState } from "react";
import { Zap, Image, AlertCircle } from "lucide-react";

interface ApiUsageTooltipProps {
  tryOnCount?: number;
  modelCount?: number;
  tryOnLimit?: number;
  modelLimit?: number;
}

/**
 * ApiUsageTooltip Component
 *
 * Compact info button that displays API usage on hover
 * Shows real-time counts for try-on and model generation
 */
const ApiUsageTooltip: React.FC<ApiUsageTooltipProps> = ({
  tryOnCount = 0,
  modelCount = 0,
  tryOnLimit = 5,
  modelLimit = 1,
}) => {
  const [isHovering, setIsHovering] = useState(false);

  // Calculate percentages
  const tryOnPercentage = Math.min((tryOnCount / tryOnLimit) * 100, 100);
  const modelPercentage = Math.min((modelCount / modelLimit) * 100, 100);

  // Calculate remaining
  const tryOnRemaining = Math.max(0, tryOnLimit - tryOnCount);
  const modelRemaining = Math.max(0, modelLimit - modelCount);

  // Determine status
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

  // Get status colors
  const getTryOnColor = () => {
    switch (tryOnStatus) {
      case "critical":
        return "bg-red-500/20 border-red-500/50";
      case "warning":
        return "bg-yellow-500/20 border-yellow-500/50";
      default:
        return "bg-emerald-500/20 border-emerald-500/50";
    }
  };

  const getModelColor = () => {
    switch (modelStatus) {
      case "critical":
        return "bg-red-500/20 border-red-500/50";
      case "warning":
        return "bg-yellow-500/20 border-yellow-500/50";
      default:
        return "bg-emerald-500/20 border-emerald-500/50";
    }
  };

  const getTryOnProgressColor = () => {
    switch (tryOnStatus) {
      case "critical":
        return "bg-gradient-to-r from-red-500 to-red-400";
      case "warning":
        return "bg-gradient-to-r from-yellow-500 to-yellow-400";
      default:
        return "bg-gradient-to-r from-emerald-500 to-emerald-400";
    }
  };

  const getModelProgressColor = () => {
    switch (modelStatus) {
      case "critical":
        return "bg-gradient-to-r from-red-500 to-red-400";
      case "warning":
        return "bg-gradient-to-r from-yellow-500 to-yellow-400";
      default:
        return "bg-gradient-to-r from-emerald-500 to-emerald-400";
    }
  };

  return (
    <div className="relative inline-block">
      {/* Info Button */}
      <button
        onMouseEnter={() => setIsHovering(true)}
        onMouseLeave={() => setIsHovering(false)}
        className="flex items-center justify-center w-8 h-8 rounded-full bg-base-300 hover:bg-base-300/80 transition-colors"
        aria-label="View API usage info"
      >
        <span className="text-lg font-semibold text-base-content">i</span>
      </button>

      {/* Tooltip - Hidden on Mobile, shown on hover on Desktop */}
      {isHovering && (
        <div className="absolute bottom-full mb-2 right-0 w-72 bg-base-200 border border-base-300 rounded-lg shadow-lg p-4 z-50">
          {/* Try-On Section */}
          <div className={`mb-4 p-3 rounded-lg border ${getTryOnColor()}`}>
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2">
                <Image className="w-4 h-4" />
                <span className="font-semibold text-sm">Try-On Generation</span>
              </div>
              <span className="text-sm font-bold">
                {tryOnCount}/{tryOnLimit}
              </span>
            </div>
            {/* Progress Bar */}
            <div className="w-full bg-base-300 rounded-full h-2 overflow-hidden mb-2">
              <div
                className={`h-full transition-all duration-300 ${getTryOnProgressColor()}`}
                style={{ width: `${tryOnPercentage}%` }}
              />
            </div>
            <div className="flex items-center justify-between text-xs">
              <span className="text-base-content/70">
                {tryOnRemaining} attempts remaining
              </span>
              <span className="text-base-content/70">
                {tryOnPercentage.toFixed(0)}%
              </span>
            </div>
            {tryOnStatus === "critical" && (
              <div className="mt-2 flex items-center gap-2 text-xs text-red-600">
                <AlertCircle className="w-3 h-3" />
                <span>Daily limit reached. Try again tomorrow!</span>
              </div>
            )}
            {tryOnStatus === "warning" && (
              <div className="mt-2 flex items-center gap-2 text-xs text-yellow-600">
                <AlertCircle className="w-3 h-3" />
                <span>Approaching daily limit</span>
              </div>
            )}
          </div>

          {/* Model Enhancement Section */}
          <div className={`p-3 rounded-lg border ${getModelColor()}`}>
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2">
                <Zap className="w-4 h-4" />
                <span className="font-semibold text-sm">Model Enhancement</span>
              </div>
              <span className="text-sm font-bold">
                {modelCount}/{modelLimit}
              </span>
            </div>
            {/* Progress Bar */}
            <div className="w-full bg-base-300 rounded-full h-2 overflow-hidden mb-2">
              <div
                className={`h-full transition-all duration-300 ${getModelProgressColor()}`}
                style={{ width: `${modelPercentage}%` }}
              />
            </div>
            <div className="flex items-center justify-between text-xs">
              <span className="text-base-content/70">
                {modelRemaining} attempt remaining
              </span>
              <span className="text-base-content/70">
                {modelPercentage.toFixed(0)}%
              </span>
            </div>
            {modelStatus === "critical" && (
              <div className="mt-2 flex items-center gap-2 text-xs text-red-600">
                <AlertCircle className="w-3 h-3" />
                <span>Daily limit reached. Try again tomorrow!</span>
              </div>
            )}
            {modelStatus === "warning" && (
              <div className="mt-2 flex items-center gap-2 text-xs text-yellow-600">
                <AlertCircle className="w-3 h-3" />
                <span>Approaching daily limit</span>
              </div>
            )}
          </div>

          {/* Reset Info */}
          <div className="mt-3 text-center text-xs text-base-content/60">
            Limits reset daily at 00:00 UTC
          </div>
        </div>
      )}
    </div>
  );
};

export default ApiUsageTooltip;
