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
import type { SuggestTask } from "./hooks/useSuggestMulti";
import { SuggestionHistorySidebar } from "./components/SuggestionHistorySidebar";
import type { HistoryEntry } from "./components/SuggestionHistorySidebar";
import { outfitSuggestService, type OutfitSuggestionHistory } from "@/services/outfit-suggest.service";
import { showErrorToast } from "@/services/toast.service";
import { ClientApi } from "@/services/client-api.service";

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
  const [selectedHistoryTask, setSelectedHistoryTask] = useState<SuggestTask | null>(null);
  const [userModels, setUserModels] = useState<{ defaultModelName?: string | null; modelUrls?: string[] | null } | null>(null);
  const [isLoadingUserModels, setIsLoadingUserModels] = useState(true);

  const resolveImageUrl = useCallback(async (imageName?: string | null) => {
    if (!imageName) return null;
    if (imageName.startsWith("http") || imageName.startsWith("data:")) return imageName;

    try {
      const url = await outfitSuggestService.getPresignedUrl(imageName);
      return url || null;
    } catch (err) {
      console.error("Failed to resolve presigned URL for history image:", err);
      return null;
    }
  }, []);

  const loadHistory = useCallback(async () => {
    console.log('📜 [DEBUG] Loading outfit suggestion history...');
    setIsLoadingHistory(true);
    try {
      console.log('📤 [DEBUG] Calling outfitSuggestService.getHistory(100)...');
      const history = await outfitSuggestService.getHistory(100);
      console.log('✅ [DEBUG] getHistory response:', history?.length, 'entries');
      
      const hydratedHistory = await Promise.all(
        (history ?? []).map(async (entry) => {
          const generatedImages = await Promise.all(
            (entry.generatedImages ?? []).map(async (img) => (await resolveImageUrl(img)) || null)
          );
          const previewSource = entry.previewImageUrl ?? entry.generatedImages?.[0] ?? null;
          const previewImageUrl = previewSource ? await resolveImageUrl(previewSource) : null;

          return {
            ...entry,
            generatedImages: generatedImages.filter(Boolean) as string[],
            previewImageUrl,
          };
        })
      );

      console.log('✅ [DEBUG] History hydrated with', hydratedHistory.length, 'entries');
      setHistoryEntries(hydratedHistory);
    } catch (err: any) {
      console.error('❌ [DEBUG] Failed to load suggest history:', err);
      showErrorToast(err?.message || "Failed to load history");
    } finally {
      setIsLoadingHistory(false);
    }
  }, [resolveImageUrl]);

  const suggest = useSuggestMulti({ onHistorySaved: loadHistory });
  const { tasks, handleSend, handleRegenerate, clearTasks } = suggest;
  const displayedTasks = selectedHistoryTask ? [selectedHistoryTask] : tasks;

  const handleDeleteHistoryEntry = useCallback(
    async (entry: HistoryEntry) => {
      const targetId = entry.historyId ?? entry.id;
      const isPersisted = Boolean(entry.createdAt || entry.historyId);

      if (!isPersisted || targetId === undefined || targetId === null) {
        return;
      }

      try {
        await outfitSuggestService.deleteHistory(targetId);
        setHistoryEntries((prev) => prev.filter((h) => h.id !== Number(targetId)));

        if (selectedHistoryTask?.id === targetId.toString()) {
          setSelectedHistoryTask(null);
          clearTasks();
        }
      } catch (err: any) {
        console.error("Failed to delete history entry:", err);
        showErrorToast(err?.message || "Failed to delete history");
      }
    },
    [selectedHistoryTask, clearTasks]
  );

  const handleClearHistory = useCallback(async () => {
    try {
      await outfitSuggestService.clearHistory();
      setHistoryEntries([]);
      setSelectedHistoryTask(null);
      clearTasks();
    } catch (err: any) {
      console.error("Failed to clear history:", err);
      showErrorToast(err?.message || "Failed to clear history");
    }
  }, [clearTasks]);

  const ensureToken = useCallback(() => {
    const token = getAccessToken();
    if (!token) {
      throw new Error("Please log in to continue.");
    }
    return token;
  }, []);

  const persistModelPicture = useCallback(
    async (imageDataUrl: string) => {
      console.log('🔍 [DEBUG] persistModelPicture called with imageDataUrl length:', imageDataUrl.length);
      
      // Save to backend and refresh profile
      console.log('📤 [DEBUG] Calling workshopService.saveModelPicture...');
      const response = await workshopService.saveModelPicture({ ImageBase64: imageDataUrl });
      console.log('✅ [DEBUG] saveModelPicture response:', response);
      
      console.log('📤 [DEBUG] Calling userService.getUserProfileFromBackend...');
      const profile = await userService.getUserProfileFromBackend();
      console.log('✅ [DEBUG] getUserProfileFromBackend response:', profile);

      const storedUserRaw = typeof window !== "undefined" ? localStorage.getItem("user") : null;
      const storedUser = storedUserRaw ? JSON.parse(storedUserRaw) : null;
      console.log('💾 [DEBUG] Stored user from localStorage:', storedUser);

      const updatedUser = {
        ...storedUser,
        modelPicture: profile?.modelPicture || response.fileName,
        modelPictureUrl: profile?.modelPictureUrl ?? storedUser?.modelPictureUrl,
      };
      console.log('🔄 [DEBUG] Updated user object:', updatedUser);

      if (typeof window !== "undefined") {
        localStorage.setItem("user", JSON.stringify(updatedUser));
      }
      console.log('📞 [DEBUG] Calling setUser with updated user');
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

  const handleStartNewChat = useCallback(() => {
    setSelectedHistoryTask(null);
    clearTasks();
  }, [clearTasks]);

  const fetchOutfitItemData = useCallback(async (outfitItemIds?: number[][]) => {
    if (!outfitItemIds || !outfitItemIds.length) {
      return { images: [], names: [], categories: [] };
    }

    const allIds = Array.from(
      new Set(
        outfitItemIds
          .flat()
          .map((id) => Number(id))
          .filter((id) => Number.isFinite(id))
      )
    );

    const cache = new Map<number, { imageUrl: string; name?: string; category?: string | null }>();

    await Promise.all(
      allIds.map(async (id) => {
        try {
          const itemRes = await ClientApi.get<{ 
            imageUrl?: string; 
            name?: string; 
            itemName?: string; 
            title?: string;
            categoryName?: string;
            CategoryName?: string;
            category_code?: string;
            categoryCode?: string;
          }>(
            `/Item/${id}`
          );
          const raw = itemRes.getRaw()?.data ?? {};
          const imageUrl =
            raw.imageUrl ?? "";
          const rawName = raw.name || undefined;
          const name = typeof rawName === "string" ? rawName.trim() : rawName;
          const category =
            raw.categoryName ||
            raw.CategoryName ||
            raw.category_code ||
            raw.categoryCode ||
            null;
          const normalizedCategory = typeof category === "string" && category.trim() ? category.trim() : null;
          cache.set(id, { imageUrl: imageUrl || "", name, category: normalizedCategory });
        } catch (err) {
          console.error("Failed to fetch item image for id", id, err);
          cache.set(id, { imageUrl: "", name: undefined, category: null });
        }
      })
    );

    const images = outfitItemIds.map((set) => set.map((id) => cache.get(Number(id))?.imageUrl || ""));
    const names = outfitItemIds.map((set) =>
      set.map((id, idx) => cache.get(Number(id))?.name || `Item ${idx + 1}`)
    );
    const categories = outfitItemIds.map((set) =>
      set.map((id) => cache.get(Number(id))?.category ?? null)
    );

    return { images, names, categories };
  }, []);

  const handleSelectHistoryEntry = useCallback(
    async (entry: HistoryEntry) => {
      const filteredImages = (entry.generatedImages ?? []).filter(Boolean) as string[];
      const hydratedImages = filteredImages.length
        ? filteredImages
        : entry.preview
          ? [entry.preview]
          : [];

      setSelectedHistoryTask({
        id: entry.id.toString(),
        query: entry.queryText || entry.title || "Untitled",
        isLoading: false,
        hasSent: true,
        statusLabel: entry.status || "Done",
        thinkingDots: "",
        generatedImage: hydratedImages.length ? hydratedImages : null,
        outfitDetails: entry.outfitDetails,
        outfitItemIds: entry.outfitItemIds,
        outfitItemNames: entry.outfitItemNames,
        outfitItemCategories: entry.outfitItemCategories,
        error: null,
      });
      clearTasks();

      const hasIds = entry.outfitItemIds && entry.outfitItemIds.length > 0;
      const hasNames = entry.outfitItemNames && entry.outfitItemNames.flat().some(Boolean);
      const hasCategories = entry.outfitItemCategories && entry.outfitItemCategories.flat().some(Boolean);
      const needsHydration = hasIds && (!entry.outfitDetails || !hasNames || !hasCategories);

      if (needsHydration) {
        const resolved = await fetchOutfitItemData(entry.outfitItemIds);
        setSelectedHistoryTask((prev) =>
          prev && prev.id === entry.id.toString()
            ? {
              ...prev,
              outfitDetails: prev.outfitDetails?.length ? prev.outfitDetails : resolved.images,
              outfitItemNames:
                prev.outfitItemNames && prev.outfitItemNames.flat().some(Boolean)
                  ? prev.outfitItemNames
                  : resolved.names,
              outfitItemCategories:
                prev.outfitItemCategories && prev.outfitItemCategories.flat().some(Boolean)
                  ? prev.outfitItemCategories
                  : resolved.categories,
            }
            : prev
        );
      }
    },
    [clearTasks, fetchOutfitItemData]
  );

  const handleGenerateModel = useCallback(
    async (file: File) => {
      console.log('🔍 [DEBUG] handleGenerateModel called with file:', file.name, file.type, file.size);
      
      ensureToken();

      const limitCheck = canGenerateModel(modelUserData);
      console.log('📊 [DEBUG] Model generation limit check:', limitCheck);
      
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

      console.log('🖼️ [DEBUG] Converting file to data URL...');
      const imageDataUrl = await fileToDataUrl(file);
      console.log('✅ [DEBUG] File converted, data URL length:', imageDataUrl.length);

      try {
        console.log('📤 [DEBUG] Calling workshopService.generateModelEnhancement...');
        const response = await workshopService.generateModelEnhancement({
          Images: [imageDataUrl],
        });
        console.log('✅ [DEBUG] generateModelEnhancement response:', response);

        return {
          displayUrl: response.imageUrl ?? toDataUrl(response.ImageBase64, response.mimeType),
          base64Data: response.ImageBase64,
          fileName: response.fileName,
        };
      } catch (err) {
        console.error('❌ [DEBUG] generateModelEnhancement error:', err);
        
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

  const fetchUserModels = useCallback(async () => {
    try {
      console.log('🔍 [DEBUG] Fetching user models...');
      const data = await outfitSuggestService.getModelUser();
      console.log('✅ [DEBUG] User models fetched:', data);
      console.log('📊 [DEBUG] Model URLs:', data?.modelUrls);
      setUserModels(data);
    } catch (err) {
      console.error("❌ [DEBUG] Failed to fetch user models:", err);
      showErrorToast("Failed to load model gallery");
    } finally {
      setIsLoadingUserModels(false);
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
      void fetchUserModels();
    }
  }, [isAuthenticated, loadHistory, fetchUserModels]);

  useEffect(() => {
    if (!modelImageUrl && modelUserData?.modelPictureUrls?.[0] && isAuthenticated) {
      void handleModelFinalized(modelUserData.modelPictureUrls[0], {
        persist: false,
        fileName: undefined,
      });
    }
  }, [modelImageUrl, modelUserData?.modelPictureUrls, isAuthenticated, handleModelFinalized]);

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
        tasks={displayedTasks}
        handleSend={handleSend}
        handleRegenerate={handleRegenerate}
        clearTasks={handleStartNewChat}
        onToggleHistory={() => setIsHistoryOpen((prev) => !prev)}
        isHistoryOpen={isHistoryOpen}
        modelUrls={userModels?.modelUrls ?? []}
        isLoadingModels={isLoadingUserModels}
        defaultModelName={userModels?.defaultModelName ?? null}
        onModelSelect={async (url) => {
          console.log('🖼️ [DEBUG] Model selected:', url);
          console.log('🖼️ [DEBUG] Current userModels:', userModels);
          console.log('🖼️ [DEBUG] All modelUrls:', userModels?.modelUrls);
          // Extract filename from URL
          const match = url.match(/\/([^/\?]+\.(jpg|jpeg|png|gif|webp|bmp))(?:\?|$)/i);
          const fileName = match ? match[1] : null;
          
          if (!fileName) {
            console.error("Failed to extract filename from URL:", url);
            showErrorToast("Invalid model URL");
            return;
          }

          try {
            await outfitSuggestService.setDefaultModel(fileName);
            // Refresh models list
            await fetchUserModels();
            console.log("✅ Default model set successfully");
          } catch (err: any) {
            console.error("❌ Failed to set default model:", err);
            showErrorToast(err?.message || "Failed to set default model");
          }
        }}
      />
    );
  }, [
    modelImageUrl,
    handleGenerateModel,
    handleModelFinalized,
    isAuthenticated,
    modelUserData,
    isRestarting,
    displayedTasks,
    handleSend,
    handleRegenerate,
    handleStartNewChat,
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
            queryText: h.queryText,
            status: "Done",
            preview: h.previewImageUrl ?? h.generatedImages?.[0] ?? null,
            generatedImages: h.generatedImages,
            outfitItemIds: h.outfitItemSets,
            outfitItemNames: h.outfitItemNames,
            outfitItemCategories: h.outfitItemCategories,
            createdAt: h.createdAt,
          }))}
          onClear={handleClearHistory}
          onDelete={handleDeleteHistoryEntry}
          onSelect={handleSelectHistoryEntry}
          isOpen={isHistoryOpen}
          onToggle={() => setIsHistoryOpen((prev) => !prev)}
        />
        
      </div>
    </div>
  );
};

export default OutfitSuggestView;
