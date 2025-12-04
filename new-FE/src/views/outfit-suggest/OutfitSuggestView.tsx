"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useAuth } from "@/@core/contexts/AuthContext";
import { SuggestionInputMulti } from "./components/SuggestionInputMulti";
import StartScreen from "@/views/try-on/components/StartScreen";
import { workshopService } from "@/services/workshop.service";
import { userService } from "@/services/user.service";
import type { ModelUserResponse } from "@/services/user.types";
import { fileToDataUrl, toDataUrl } from "@/views/try-on/utils/imageUtils";
import { useSuggestMulti } from "./hooks/useSuggestMulti";
import { SuggestionHistorySidebar } from "./components/SuggestionHistorySidebar";
import { outfitSuggestService, type OutfitSuggestionHistory } from "@/services/outfit-suggest.service";
import { showErrorToast } from "@/services/toast.service";

const DAILY_LIMITS = {
  MODEL_PICTURES: 40,
};

const getAccessToken = (): string | null => {
  if (typeof window === "undefined") return null;
  return localStorage.getItem("accessToken");
};

const canGenerateModel = (
  modelUserData: ModelUserResponse | null
): { canGenerate: boolean; remaining: number; message: string } => {
  const used = modelUserData?.todayModelPictureCreatedCount || 0;
  const limit = DAILY_LIMITS.MODEL_PICTURES;
  const remaining = Math.max(0, limit - used);

  if (used >= limit) {
    return {
      canGenerate: false,
      remaining: 0,
      message: `Daily model limit reached (${limit}/${limit}). Try again tomorrow!`,
    };
  }

  return { canGenerate: true, remaining, message: `${remaining} of ${limit} attempts remaining` };
};

const OutfitSuggestView = () => {
  const { setUser, isAuthenticated } = useAuth();
  const [modelImageUrl, setModelImageUrl] = useState<string | null>(null);
  const [modelUserData, setModelUserData] = useState<ModelUserResponse | null>(null);
  const [isLoadingModelUser, setIsLoadingModelUser] = useState(true);
  const [isRestarting, setIsRestarting] = useState(false);
  const [isHistoryOpen, setIsHistoryOpen] = useState(true);
  const [historyEntries, setHistoryEntries] = useState<OutfitSuggestionHistory[]>([]);
  const [isLoadingHistory, setIsLoadingHistory] = useState(false);

  const loadHistory = useCallback(async () => {
    setIsLoadingHistory(true);
    try {
      const history = await outfitSuggestService.getHistory(100);
      setHistoryEntries(history ?? []);
    } catch (err: any) {
      console.error("Failed to load suggest history:", err);
      showErrorToast(err?.message || "Failed to load history");
    } finally {
      setIsLoadingHistory(false);
    }
  }, []);

  const suggest = useSuggestMulti({ onHistorySaved: loadHistory });
  const { tasks, handleSend, handleRegenerate, clearTasks } = suggest;

  const ensureToken = useCallback(() => {
    const token = getAccessToken();
    if (!token) {
      throw new Error("Please log in to continue.");
    }
    return token;
  }, []);

  const persistModelPicture = useCallback(
    async (imageDataUrl: string) => {
      // Save to backend and refresh profile
      const response = await workshopService.saveModelPicture({ ImageBase64: imageDataUrl });
      const profile = await userService.getUserProfile();

      const storedUserRaw = typeof window !== "undefined" ? localStorage.getItem("user") : null;
      const storedUser = storedUserRaw ? JSON.parse(storedUserRaw) : null;

      const updatedUser = {
        ...storedUser,
        modelPicture: profile?.modelPicture || response.fileName,
        modelPictureUrl: profile?.modelPictureUrl ?? storedUser?.modelPictureUrl,
      };

      if (typeof window !== "undefined") {
        localStorage.setItem("user", JSON.stringify(updatedUser));
      }
      setUser?.(updatedUser);
    },
    [setUser]
  );

  const handleModelFinalized = useCallback(
    async (
      modelUrl: string,
      options?: { base64Data?: string; persist?: boolean; fileName?: string; originalFile?: File }
    ) => {
      const { base64Data, persist = false } = options || {};
      setModelImageUrl(modelUrl);
      setIsRestarting(false);

      if (persist) {
        const dataToSave = base64Data ?? modelUrl;
        await persistModelPicture(dataToSave);
      }
    },
    [persistModelPicture]
  );

  const handleGenerateModel = useCallback(
    async (file: File) => {
      ensureToken();

      const limitCheck = canGenerateModel(modelUserData);
      if (!limitCheck.canGenerate) {
        throw new Error(limitCheck.message);
      }

      if (modelUserData) {
        setModelUserData({
          ...modelUserData,
          todayModelPictureCreatedCount:
            (modelUserData.todayModelPictureCreatedCount || 0) + 1,
        });
      }

      const imageDataUrl = await fileToDataUrl(file);

      try {
        const response = await workshopService.generateModelEnhancement({
          Images: [imageDataUrl],
        });

        return {
          displayUrl: response.imageUrl ?? toDataUrl(response.imageBase64, response.mimeType),
          base64Data: response.imageBase64,
          fileName: response.fileName,
        };
      } catch (err) {
        if (modelUserData) {
          setModelUserData({
            ...modelUserData,
            todayModelPictureCreatedCount: Math.max(
              0,
              (modelUserData.todayModelPictureCreatedCount || 1) - 1
            ),
          });
        }
        throw err;
      }
    },
    [ensureToken, modelUserData]
  );

  const fetchModelUserData = useCallback(async () => {
    try {
      const data = await userService.getModelUser();
      setModelUserData(data);
    } catch (err) {
      console.error("Failed to fetch model user data:", err);
    } finally {
      setIsLoadingModelUser(false);
    }
  }, []);

  useEffect(() => {
    if (isAuthenticated && isLoadingModelUser) {
      void fetchModelUserData();
    }
  }, [isAuthenticated, isLoadingModelUser, fetchModelUserData]);

  useEffect(() => {
    if (isAuthenticated) {
      void loadHistory();
    }
  }, [isAuthenticated, loadHistory]);

  useEffect(() => {
    if (!modelImageUrl && modelUserData?.modelPictureUrl && isAuthenticated) {
      void handleModelFinalized(modelUserData.modelPictureUrl, {
        persist: false,
        fileName: modelUserData.modelPicture || undefined,
      });
    }
  }, [modelImageUrl, modelUserData?.modelPictureUrl, modelUserData?.modelPicture, isAuthenticated, handleModelFinalized]);

  const content = useMemo(() => {
    if (!modelImageUrl) {
      return (
        <StartScreen
          onModelFinalized={handleModelFinalized}
          onGenerateModel={handleGenerateModel}
          isAuthenticated={isAuthenticated}
          modelUserData={modelUserData}
          isRestarting={isRestarting}
        />
      );
    }

    return (
      <SuggestionInputMulti
        tasks={tasks}
        handleSend={handleSend}
        handleRegenerate={handleRegenerate}
        clearTasks={clearTasks}
      />
    );
  }, [
    modelImageUrl,
    handleGenerateModel,
    handleModelFinalized,
    isAuthenticated,
    modelUserData,
    isRestarting,
    tasks,
    handleSend,
    handleRegenerate,
    clearTasks,
  ]);

  return (
    <div className="relative flex h-full">
      <div className="flex flex-col flex-1">
        <div className="flex flex-1">{content}</div>
      </div>

      <div className="relative">
        <SuggestionHistorySidebar
          tasks={tasks}
          historyEntries={historyEntries.map((h) => ({
            id: h.id,
            title: h.queryText,
            status: "Done",
            preview: h.previewImageUrl ?? h.generatedImages?.[0] ?? null,
            createdAt: h.createdAt,
          }))}
          onClear={clearTasks}
          isOpen={isHistoryOpen}
        />
        <button
          type="button"
          onClick={() => setIsHistoryOpen((prev) => !prev)}
          className="hidden lg:flex items-center gap-2 absolute top-3 -right-3 translate-x-full z-30 rounded-full border border-gray-200 bg-white/90 px-3 py-2 text-sm font-medium text-gray-700 shadow-sm transition hover:-translate-y-0.5 hover:border-primary hover:text-primary dark:border-gray-700 dark:bg-gray-800 dark:text-gray-100"
          aria-expanded={isHistoryOpen}
          aria-label="Toggle suggestion history"
        >
          <i className="tabler-layout-sidebar-right text-base" />
          {isHistoryOpen ? "Hide" : "Show"}
        </button>
      </div>
    </div>
  );
};

export default OutfitSuggestView;
