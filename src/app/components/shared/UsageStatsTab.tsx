"use client";

import React, { useState, useEffect } from "react";
import { Zap, User, Clock } from "lucide-react";
import { useCountdownToMidnight } from "../../hooks/useCountdownToMidnight";
import { useAuth } from "../../contexts/AuthContext";

interface UsageStats {
  tryOnUsed: number;
  tryOnLimit: number;
  modelGenUsed: number;
  modelGenLimit: number;
}

const DAILY_LIMITS = {
  TRY_ON_IMAGES: 40,
  MODEL_PICTURES: 40,
};

const UsageStatsTab: React.FC = () => {
  const { user } = useAuth();
  const [usageStats, setUsageStats] = useState<UsageStats>({
    tryOnUsed: 0,
    tryOnLimit: DAILY_LIMITS.TRY_ON_IMAGES,
    modelGenUsed: 0,
    modelGenLimit: DAILY_LIMITS.MODEL_PICTURES,
  });
  const countdown = useCountdownToMidnight();

  // Initialize counts from user profile on mount or when user changes
  useEffect(() => {
    if (user) {
      const tryOnCount = user.todayImageGeneratedCount || 0;
      const modelCount = user.todayModelPictureCreatedCount || 0;

      setUsageStats({
        tryOnUsed: tryOnCount,
        tryOnLimit: DAILY_LIMITS.TRY_ON_IMAGES,
        modelGenUsed: modelCount,
        modelGenLimit: DAILY_LIMITS.MODEL_PICTURES,
      });

      console.log("📊 UsageStatsTab initialized from user profile:", {
        tryOnCount,
        modelCount,
      });
    }
  }, [user]);

  // Listen for SignalR updates
  useEffect(() => {
    const handleTryOnUpdate = (event: Event) => {
      const customEvent = event as CustomEvent;
      const data = customEvent.detail;
      setUsageStats((prev) => ({
        ...prev,
        tryOnUsed: data.count,
      }));
      console.log("📊 Try-on count updated:", data.count);
    };

    const handleModelUpdate = (event: Event) => {
      const customEvent = event as CustomEvent;
      const data = customEvent.detail;
      setUsageStats((prev) => ({
        ...prev,
        modelGenUsed: data.count,
      }));
      console.log("📊 Model generation count updated:", data.count);
    };

    window.addEventListener(
      "imageGenerationCountUpdated",
      handleTryOnUpdate as EventListener
    );
    window.addEventListener(
      "modelPictureCountUpdated",
      handleModelUpdate as EventListener
    );

    return () => {
      window.removeEventListener(
        "imageGenerationCountUpdated",
        handleTryOnUpdate as EventListener
      );
      window.removeEventListener(
        "modelPictureCountUpdated",
        handleModelUpdate as EventListener
      );
    };
  }, []);

  const tryOnPercentage = (usageStats.tryOnUsed / usageStats.tryOnLimit) * 100;
  const modelPercentage =
    (usageStats.modelGenUsed / usageStats.modelGenLimit) * 100;

  const tryOnMaxed = usageStats.tryOnUsed >= usageStats.tryOnLimit;
  const modelMaxed = usageStats.modelGenUsed >= usageStats.modelGenLimit;

  return (
    <div className="flex items-center gap-3 px-3 py-2">
      {/* Try-on Card */}
      <div className="flex items-center gap-2 px-3 py-2 bg-base-300/50 rounded-lg border border-base-300 hover:border-accent/50 transition-colors">
        <Zap
          size={16}
          className={tryOnMaxed ? "text-error" : "text-accent"}
        />
        <div className="flex flex-col gap-1">
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold text-base-content">
              Try-on
            </span>
            {tryOnMaxed && (
              <span className="text-xs bg-error text-error-content px-2 py-0.5 rounded font-bold">
                Maxed
              </span>
            )}
          </div>
          <div className="w-32 h-1.5 bg-base-200 rounded-full overflow-hidden">
            <div
              className={`h-full transition-all ${
                tryOnMaxed ? "bg-error" : "bg-accent"
              }`}
              style={{ width: `${Math.min(tryOnPercentage, 100)}%` }}
            />
          </div>
          <span className={`text-xs ${tryOnMaxed ? "text-error" : "text-accent"}`}>
            {usageStats.tryOnUsed}/{usageStats.tryOnLimit}
          </span>
        </div>
      </div>

      {/* Model Generation Card */}
      <div className="flex items-center gap-2 px-3 py-2 bg-base-300/50 rounded-lg border border-base-300 hover:border-accent/50 transition-colors">
        <User
          size={16}
          className={modelMaxed ? "text-error" : "text-accent"}
        />
        <div className="flex flex-col gap-1">
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold text-base-content">
              Model
            </span>
            {modelMaxed && (
              <span className="text-xs bg-error text-error-content px-2 py-0.5 rounded font-bold">
                Maxed
              </span>
            )}
          </div>
          <div className="w-32 h-1.5 bg-base-200 rounded-full overflow-hidden">
            <div
              className={`h-full transition-all ${
                modelMaxed ? "bg-error" : "bg-accent"
              }`}
              style={{ width: `${Math.min(modelPercentage, 100)}%` }}
            />
          </div>
          <span className={`text-xs ${modelMaxed ? "text-error" : "text-accent"}`}>
            {usageStats.modelGenUsed}/{usageStats.modelGenLimit}
          </span>
        </div>
      </div>

      {/* Countdown Timer */}
      <div className="flex items-center gap-2 px-3 py-2 bg-base-300/50 rounded-lg border border-base-300">
        <Clock size={16} className="text-info" />
        <div className="flex flex-col gap-1">
          <span className="text-xs font-semibold text-base-content">
            Reset
          </span>
          <span className="text-xs text-info font-mono">
            {countdown.formattedString}
          </span>
        </div>
      </div>
    </div>
  );
};

export default UsageStatsTab;
