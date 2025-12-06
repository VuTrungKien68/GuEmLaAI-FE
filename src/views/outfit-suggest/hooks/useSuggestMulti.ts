import { useEffect, useRef, useState } from "react";
import { ClientApi } from "@/services/client-api.service";
import { showErrorToast } from "@/services/toast.service";
import { outfitSuggestService } from "@/services/outfit-suggest.service";
import { urlToBase64 } from "../utils/imageHelper";
import { Console } from "console";

const extractFileNameFromUrl = (input?: string | null) => {
  if (!input) return null;
  try {
    const url = new URL(input);
    const nameWithParams = url.pathname.split("/").pop() || "";
    return nameWithParams.split("?")[0] || null;
  } catch {
    // If it's not a valid URL, treat the input as a filename or data URI and return as-is when applicable
    if (input.startsWith("data:")) return null;
    const parts = input.split("/");
    const last = parts.pop();
    return last?.split("?")[0] || input;
  }
};

const GENERATION_MESSAGES = [
  "Rendering your outfits - this can take a minute, please keep this tab open.",
  "Generating try-on images, hang tight for 30-90 seconds.",
  "Putting the looks together... thanks for waiting a bit.",
  "Styling and rendering now. It may take a minute or so.",
];

const pickGenerationMessage = () =>
  GENERATION_MESSAGES[Math.floor(Math.random() * GENERATION_MESSAGES.length)];

interface WardrobeSnapshot {
  wardrobe: any[];
  lastModified?: string;
  version?: string;
  cachedAt?: number;
}

export interface SuggestTask {
  id: string;
  query: string;
  isLoading: boolean;
  hasSent?: boolean;
  historyId?: string | number;
  isSavedToHistory?: boolean;
  statusLabel: string;
  thinkingDots: string;
  generatedImage: string[] | null;
  outfitDetails?: string[][];
  outfitItemIds?: number[][];
  outfitItemNames?: string[][];
  outfitItemCategories?: (string | null)[][];
  error?: string | null;
}

interface SuggestionResponse {
  selected_ids: number[][] | string | any[];
  suggestion?: string;
}

type TryOnImageResult = { url: string; fileName: string | null } | { url: null; fileName: null };

interface ProfileResponse {
  modelPicture?: string | null;
  modelPictureUrl?: string | null;
  modelPictureUrls?: string[] | null;
}

const getBackendUrl = () => {
  const base = process.env.NEXT_PUBLIC_API_URL || "";
  return base.endsWith("/") ? base.slice(0, -1) : base;
};

const getModelBackendUrl = () => {
  const base = process.env.NEXT_PUBLIC_BACKEND_MODEL_URL || "";
  return base.endsWith("/") ? base.slice(0, -1) : base;
};

const fetchWardrobeSnapshot = async (
  userId: number,
  token: string | null | undefined
): Promise<WardrobeSnapshot> => {
  if (typeof window === "undefined") {
    throw new Error("Wardrobe cache is client-only.");
  }

  if (!token) {
    throw new Error("Missing auth token");
  }

  const cachedKey = `wardrobe_${userId}`;
  const cachedRaw = localStorage.getItem(cachedKey);
  const cached: WardrobeSnapshot | null = cachedRaw ? JSON.parse(cachedRaw) : null;

  const headers: Record<string, string> = {
    Authorization: `Bearer ${token}`,
  };
  if (cached?.version) {
    headers["If-None-Match"] = `W/"${cached.version}"`;
  }

  const wardrobeUrl = `${getBackendUrl()}/User/item-descriptions/${userId}/raw`;
  const response = await fetch(wardrobeUrl, { method: "GET", headers });

  if (response.status === 304 && cached) {
    return cached;
  }

  if (!response.ok) {
    throw new Error("Failed to fetch wardrobe");
  }

  const data = await response.json();
  const snapshot: WardrobeSnapshot = {
    wardrobe: data?.wardrobe ?? [],
    lastModified: data?.lastModified,
    version: data?.version,
    cachedAt: Date.now(),
  };

  localStorage.setItem(cachedKey, JSON.stringify(snapshot));
  return snapshot;
};

const fetchModelImageUrl = async (token: string): Promise<{ url: string; fileName?: string }> => {
  // First try the default model picture endpoint (includes the canonical file and presigned URL)
  const defaultRes = await ClientApi.get<ProfileResponse>("/UserProfile/defaultModelPicture", undefined, false);
  const defaultRaw = defaultRes.getRaw();
  const defaultProfile = defaultRaw?.data || {};

  console.log("fetchModelImageUrl default profile response:", defaultProfile);

  if (defaultProfile?.modelPictureUrl) {
    const url = defaultProfile.modelPictureUrl as string;
    const fileName =
      defaultProfile.modelPicture ||
      extractFileNameFromUrl(url) ||
      undefined;
    return { url, fileName };
  }

  // Fallback: use the list endpoint
  const profileRes = await ClientApi.get<ProfileResponse>("/UserProfile/defaultModelPicture", undefined, false);
  const profileRaw = profileRes.getRaw();
  const profile = profileRaw?.data || {};

  console.log("fetchModelImageUrl profile response (fallback list):", profile);

  // If backend returns a list of model pictures (latest API)
  const urls = Array.isArray(profile?.modelPictureUrls) ? profile.modelPictureUrls.filter(Boolean) : [];
  if (urls.length > 0) {
    const firstUrl = urls[0] as string;
    return { url: firstUrl, fileName: extractFileNameFromUrl(firstUrl) || undefined };
  }

  // Prefer existing presigned URL
  if (profile?.modelPictureUrl) {
    return { url: profile.modelPictureUrl, fileName: profile.modelPicture || undefined };
  }

  const modelPictureName = profile?.modelPicture;
  if (!modelPictureName) {
    throw new Error("No model picture found. Please upload one before using try-on.");
  }

  // Get presigned URL for the stored model picture name
  const presignRes = await ClientApi.get<{ url: string }>(
    `/Wasabi/presigned-url/${modelPictureName}?folder=items`,
    undefined,
    false
  );
  const presignRaw = presignRes.getRaw();
  const presignedUrl = presignRaw?.data?.url;

  if (!presignRaw?.success || !presignedUrl) {
    throw new Error("Failed to load model picture. Please re-upload it and try again.");
  }

  return { url: presignedUrl, fileName: modelPictureName };
};

export function useSuggestMulti(options?: { onHistorySaved?: () => void }) {
  const [tasks, setTasks] = useState<SuggestTask[]>([]);
  const savedTaskIdsRef = useRef<Set<string>>(new Set());
  const onHistorySaved = options?.onHistorySaved;

  const clearTasks = () => setTasks([]);

  // Animate "Thinking..." dots
  useEffect(() => {
    const intervals: Record<string, NodeJS.Timeout> = {};

    tasks.forEach((task) => {
      if (task.isLoading && !intervals[task.id]) {
        let count = 0;
        intervals[task.id] = setInterval(() => {
          count = (count + 1) % 4;
          setTasks((prev) =>
            prev.map((t) =>
              t.id === task.id ? { ...t, thinkingDots: ".".repeat(count) } : t
            )
          );
        }, 500);
      }
    });

    return () => {
      Object.values(intervals).forEach(clearInterval);
    };
  }, [tasks]);

  const handleSend = async (query: string) => {
    if (!query.trim()) return;

    const id = crypto.randomUUID();
    const token = typeof window !== "undefined" ? localStorage.getItem("accessToken") : null;
    const userRaw = typeof window !== "undefined" ? localStorage.getItem("user") : null;
    const user = userRaw ? JSON.parse(userRaw) : null;
    const userId = user?.id ?? user?.userId;

    setTasks((prev) => [
      ...prev,
      {
        id,
        query,
        isLoading: true,
        hasSent: true,
        statusLabel: "Thinking",
        thinkingDots: "",
        generatedImage: null,
        outfitDetails: [],
        outfitItemIds: [],
        outfitItemNames: [],
        outfitItemCategories: [],
        error: null,
      },
    ]);

    try {
      if (!userId) {
        throw new Error("Please login again to use wardrobe suggestions.");
      }

      if (!token) {
        throw new Error("Missing auth token. Please login again.");
      }

      const wardrobeSnapshot = await fetchWardrobeSnapshot(userId, token);
      const wardrobeItemIds = Array.isArray(wardrobeSnapshot?.wardrobe)
        ? Array.from(
          new Set(
            wardrobeSnapshot.wardrobe
              .map((item: any) => {
                const rawId = item?.id ?? item?.itemId ?? item?.Id;
                const parsed = typeof rawId === "string" ? Number(rawId) : rawId;
                return Number.isFinite(parsed) ? Number(parsed) : null;
              })
              .filter((id: number | null): id is number => id !== null)
          )
        )
        : [];

      const suggestionRes = await ClientApi.post<SuggestionResponse>(
        `${getModelBackendUrl()}/suggest-outfit`,
        {
          query,
          wardrobe: wardrobeSnapshot?.wardrobe,
          wardrobe_version: wardrobeSnapshot?.version,
        },
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const suggestionRaw = suggestionRes.getRaw();
      if (!suggestionRaw?.success || !suggestionRaw.data) {
        throw new Error(suggestionRaw?.message || "Failed to get suggestions");
      }

      console.log("Suggestion Raw Data:", suggestionRaw);

      const data = suggestionRaw.data;
      let outfitSets: number[][] = [];

      if (Array.isArray(data.selected_ids)) {
        outfitSets = data.selected_ids.map((set: any) => {
          if (typeof set === "string") {
            try {
              const parsed = JSON.parse(set);
              return Array.isArray(parsed) ? parsed.map(Number) : [];
            } catch {
              return [];
            }
          } else if (Array.isArray(set)) {
            return set.map(Number);
          }
          return [];
        });
      } else if (typeof data.selected_ids === "string") {
        try {
          const parsed = JSON.parse(data.selected_ids);
          outfitSets = Array.isArray(parsed)
            ? parsed.map((set: any) => (Array.isArray(set) ? set.map(Number) : []))
            : [];
        } catch {
          console.warn("Could not parse selected_ids string");
        }
      }

      if ((!outfitSets.length || !outfitSets[0]?.length) && data.suggestion) {
        setTasks((prev) =>
          prev.map((t) =>
            t.id === id
              ? {
                ...t,
                isLoading: false,
                statusLabel: data.suggestion || "No suggestion provided",
                generatedImage: null,
              }
              : t
          )
        );
        return;
      }

      if (!outfitSets.length || !outfitSets[0]?.length) {
        throw new Error("No matching outfits found.");
      }

      const modelImage = await fetchModelImageUrl(token);
      const originalModelBase64 = await urlToBase64(modelImage.url);
      const enhancedModelBase64 = originalModelBase64;

      const allItemIds = [...new Set(outfitSets.flat())];
      const itemDataMap = new Map<
        number,
        { imageUrl: string | null; name?: string | null; category?: string | null }
      >();

      const imagePromises = [
        Promise.resolve(modelImage.url),
        ...allItemIds.map(async (itemId: number) => {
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
            `/Item/${itemId}`
          );
          const raw = itemRes.getRaw()?.data ?? {};
          const imageUrl =
            raw.imageUrl ?? null;
          const name =
            raw.name ||
            null;
          const category =
            raw.categoryName ||
            raw.CategoryName ||
            raw.category_code ||
            raw.categoryCode ||
            null;
          const normalizedName = typeof name === "string" ? name.trim() : name;
          const normalizedCategory =
            typeof category === "string" && category.trim() ? category.trim() : null;
          itemDataMap.set(itemId, { imageUrl, name: normalizedName, category: normalizedCategory });
          return imageUrl;
        }),
      ];

      const urls = await Promise.all(imagePromises);
      const itemUrls = urls.slice(1);

      const outfitImageSets = outfitSets.map((set) =>
        set.map((itemId) => {
          const mapped = itemDataMap.get(itemId)?.imageUrl;
          const fallback = itemUrls[allItemIds.indexOf(itemId)];
          return mapped || fallback || "";
        })
      );
      const outfitNameSets = outfitSets.map((set) =>
        set.map((itemId, idx) => {
          const mappedName = itemDataMap.get(itemId)?.name;
          if (mappedName) return mappedName;
          return Number.isFinite(itemId) ? `Item ${idx + 1}` : "Item";
        })
      );
      const outfitCategorySets = outfitSets.map((set) =>
        set.map((itemId) => itemDataMap.get(itemId)?.category ?? null)
      );

      const totalStart = performance.now();

      setTasks((prev) =>
        prev.map((t) =>
          t.id === id ? { ...t, statusLabel: pickGenerationMessage() } : t
        )
      );

      const tryOnPromises = outfitImageSets.map(async (set, index) => {
        const start = performance.now();
        try {
          const garmentBase64s = await Promise.all(
            set.map(async (url) => (url ? urlToBase64(url) : ""))
          );
          const base64Images = [enhancedModelBase64, ...garmentBase64s.filter(Boolean)];

          const tryOnRes = await ClientApi.post<{ imageUrl: string; fileName?: string }>(
            "/Workshop/multiTryOn",
            {
              Images: base64Images,
              clothingItemIds: outfitSets[index],
              Output: {
                PreferredFormat: "image/png",
                TransparentBackground: false,
                BackgroundColor: "white",
              },
            }
          );

          const tryOnRaw = tryOnRes.getRaw();
          const tryOnData = tryOnRaw?.data;

          if (!tryOnRaw?.success || !tryOnData?.imageUrl) {
            throw new Error(tryOnRaw?.message || `Try-on ${index + 1} failed`);
          }

          const resolvedFileName = tryOnData.fileName || extractFileNameFromUrl(tryOnData.imageUrl);

          const end = performance.now();
          console.log(
            `Try-on ${index + 1} success after ${((end - start) / 1000).toFixed(2)}s:`,
            tryOnData.imageUrl
          );

          return { url: tryOnData.imageUrl, fileName: resolvedFileName };
        } catch (error) {
          const end = performance.now();
          console.error(
            `Try-on ${index + 1} error after ${((end - start) / 1000).toFixed(2)}s:`,
            error
          );
          return { url: null, fileName: null };
        }
      });

      const tryOnResults = await Promise.all(tryOnPromises);
      const totalEnd = performance.now();
      const totalDuration = ((totalEnd - totalStart) / 1000).toFixed(2);
      const successfulImages = tryOnResults.filter(
        (result): result is Extract<TryOnImageResult, { url: string }> => Boolean(result.url)
      );
      const generatedImageNames = successfulImages
        .map((img) => img.fileName || extractFileNameFromUrl(img.url) || img.url)
        .filter((name): name is string => Boolean(name));

      setTasks((prev) =>
        prev.map((t) =>
          t.id === id
            ? {
              ...t,
              isLoading: false,
              generatedImage: successfulImages.map((img) => img.url),
              outfitDetails: outfitImageSets,
              outfitItemIds: outfitSets,
              outfitItemNames: outfitNameSets,
              outfitItemCategories: outfitCategorySets,
              statusLabel: `Done in ${totalDuration}s`,
              thinkingDots: "",
            }
            : t
        )
      );

      // Persist suggestion history to backend (best-effort)
      try {
        if (!savedTaskIdsRef.current.has(id)) {
          const saveResult = await outfitSuggestService.saveHistory({
            queryText: query,
            wardrobeVersion: wardrobeSnapshot?.version ?? null,
            wardrobeItemIds,
            outfitItemSets: outfitSets,
            generatedImages: generatedImageNames,
            previewImageUrl: generatedImageNames[0] ?? null,
            modelImageUrl: modelImage.fileName ?? extractFileNameFromUrl(modelImage.url) ?? null,
            outfitItemNames: outfitNameSets,
            outfitItemCategories: outfitCategorySets,
          });
          savedTaskIdsRef.current.add(id);
          console.log("Saved outfit suggestion history with id:", saveResult?.id);
          setTasks((prev) =>
            prev.map((t) =>
              t.id === id
                ? {
                  ...t,
                  historyId: saveResult?.id ?? t.historyId,
                  isSavedToHistory: true,
                }
                : t
            )
          );
          onHistorySaved?.();
        } else {
          console.debug("Suggestion history already saved for task:", id);
        }
      } catch (persistError) {
        console.error("Failed to save outfit suggestion history:", persistError);
        showErrorToast("Could not save suggestion history. Please try again later.");
      }
    } catch (err: any) {
      setTasks((prev) =>
        prev.map((t) =>
          t.id === id
            ? {
              ...t,
              isLoading: false,
              error: err?.message || "Error occurred",
              statusLabel: err?.message || "Error occurred",
              thinkingDots: "",
            }
            : t
        )
      );
      console.error("Error:", err);
      showErrorToast(err?.message || "An error occurred");
    }
  };

  const handleRegenerate = (id: string) => {
    setTasks((prev) => prev.filter((t) => t.id !== id));
  };

  return {
    tasks,
    handleSend,
    handleRegenerate,
    clearTasks,
  };
}
