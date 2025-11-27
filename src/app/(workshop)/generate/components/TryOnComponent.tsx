"use client";

import { X } from "lucide-react";
import itemData from "@/../public/item.json";
import { saveTryOnAsOutfit } from "../../../lib/api/workshop";
import React, { useState, useMemo, useCallback, useEffect } from "react";
import { AnimatePresence, motion } from "framer-motion";
import ResponsiveNavigation from "../../../components/ResponsiveNavigation";
import StartScreen from "./StartScreen";
import CanvasDisplay from "./CanvasDisplay";
import WardrobeSidebar from "./WardrobeSidebar";
import HistoryModal from "./HistoryModal";
import EnlargedImageModal from "./EnlargedImageModal";
import LoadingOverlay from "./LoadingOverlay";
import { ChevronDownIcon, ChevronUpIcon } from "./icons";
import { WardrobeItem, OutfitLayer } from "./types";
import { getFriendlyErrorMessage } from "./utils/errors";
import { useAuth } from "../../../contexts/AuthContext";
import { useCountdownToMidnight } from "../../../hooks/useCountdownToMidnight";
import {
  geminiTryOn,
  generateModelEnhancement,
  requestPoseVariation,
} from "../../../lib/api/workshop";
import {
  getHistoryBoardImages,
  getHistoryBoardImageInfo,
} from "../../../lib/api/board";
import API from "../../../lib/api";
import { Item, Outfit } from "../../../types";
import { getModelUser, ModelUserResponse } from "../../../lib/api/user";
import { HistoryBoardImage, ItemTemplate } from "../../../types/board";

const SEASON_DATA = itemData.seasons;
const POSE_INSTRUCTIONS: string[] = [
  "Full frontal view, hands on hips",
  "Slightly turned, 3/4 view",
  "Side profile view",
  "Jumping in the air, mid-action shot",
  "Walking towards camera",
  "Leaning against a wall",
];

const DAILY_LIMITS = {
  TRY_ON_IMAGES: 40,
  MODEL_PICTURES: 40,
};

// Minimum layers needed to save: base model (1) + at least 1 garment = 2 total
const MIN_LAYERS_TO_SAVE = 2;
const MAX_PENDING_GARMENTS = 3;

const useMediaQuery = (query: string): boolean => {
  const getMatches = () => {
    if (typeof window === "undefined") return false;
    return window.matchMedia(query).matches;
  };

  const [matches, setMatches] = useState(getMatches);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const mediaQueryList = window.matchMedia(query);
    const listener = (event: MediaQueryListEvent) => setMatches(event.matches);
    mediaQueryList.addEventListener("change", listener);
    setMatches(mediaQueryList.matches);
    return () => mediaQueryList.removeEventListener("change", listener);
  }, [query]);

  return matches;
};

const fileToDataUrl = (file: File): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = (err) => reject(err);
    reader.readAsDataURL(file);
  });
};

const blobToDataUrl = (blob: Blob): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => resolve(reader.result as string);
    reader.onerror = (error) => reject(error);
    reader.readAsDataURL(blob);
  });
};

const imageUrlToDataUrl = async (url: string): Promise<string> => {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error("Failed to download the generated image.");
  }
  const blob = await response.blob();
  return blobToDataUrl(blob);
};

const toDataUrl = (base64: string | undefined, mimeType?: string): string => {
  if (!base64) {
    throw new Error("No image data returned from the server.");
  }
  if (base64.startsWith("data:")) {
    return base64;
  }
  const type = mimeType || "image/png";
  return `data:${type};base64,${base64}`;
};

const getAccessToken = (): string | null => {
  if (typeof window === "undefined") return null;
  return localStorage.getItem("accessToken");
};

/**
 * Helper function to check if user can generate try-on images
 * Tier 1: Optimistic check (frontend)
 * Returns { canGenerate, remaining, message }
 */
const canGenerateTryOn = (
  modelUserData: ModelUserResponse | null
): { canGenerate: boolean; remaining: number; message: string } => {
  const used = modelUserData?.todayImageGeneratedCount || 0;
  const limit = DAILY_LIMITS.TRY_ON_IMAGES;
  const remaining = Math.max(0, limit - used);

  if (used >= limit) {
    return {
      canGenerate: false,
      remaining: 0,
      message: `Daily try-on limit reached (${limit}/${limit}). Try again tomorrow!`,
    };
  }

  return {
    canGenerate: true,
    remaining,
    message: `${remaining} of ${limit} attempts remaining`,
  };
};

/**
 * Helper function to check if user can generate model pictures
 * Tier 1: Optimistic check (frontend)
 * Returns { canGenerate, remaining, message }
 */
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

  return {
    canGenerate: true,
    remaining,
    message: `${remaining} of ${limit} attempts remaining`,
  };
};

const TryOnComponent: React.FC = () => {
  const { user, setUser, isAuthenticated } = useAuth();
  const countdown = useCountdownToMidnight();

  const [modelImageUrl, setModelImageUrl] = useState<string | null>(null);
  const [modelFileName, setModelFileName] = useState<string | null>(null);
  const [originalModelFile, setOriginalModelFile] = useState<File | null>(null);
  const [outfitHistory, setOutfitHistory] = useState<OutfitLayer[]>([]);
  const [currentOutfitIndex, setCurrentOutfitIndex] = useState(0);
  const [isLoading, setIsLoading] = useState(false);
  const [loadingMessage, setLoadingMessage] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [currentPoseIndex, setCurrentPoseIndex] = useState(0);
  const [isSheetCollapsed, setIsSheetCollapsed] = useState(false);
  const [allowAutoLoad, setAllowAutoLoad] = useState(true);
  const [pendingGarments, setPendingGarments] = useState<Item[]>([]);
  const [selectedOutfit, setSelectedOutfit] = useState<Outfit | null>(null);
  const [modelUserData, setModelUserData] = useState<ModelUserResponse | null>(
    null
  );
  const [isLoadingModelUser, setIsLoadingModelUser] = useState(true);
  const [isRestarting, setIsRestarting] = useState(false);
  const [sidebarTab, setSidebarTab] = useState<"stack" | "wardrobe">(
    "wardrobe"
  );
  const [showHistoryModal, setShowHistoryModal] = useState(false);
  const [historyImages, setHistoryImages] = useState<HistoryBoardImage[]>([]);
  const [isLoadingHistory, setIsLoadingHistory] = useState(false);
  const [enlargedImage, setEnlargedImage] = useState<string | null>(null);
  const [selectedHistoryImage, setSelectedHistoryImage] =
    useState<HistoryBoardImage | null>(null);
  const [associatedItems, setAssociatedItems] = useState<ItemTemplate[]>([]);
  const [isLoadingItems, setIsLoadingItems] = useState(false);
  const [currentHistoryBoardId, setCurrentHistoryBoardId] = useState<number | null>(null);
  const [showSaveModal, setShowSaveModal] = useState(false);
  const [outfitName, setOutfitName] = useState("");
  const [outfitComment, setOutfitComment] = useState("");
  const [outfitIsFavorite, setOutfitIsFavorite] = useState(false);
  const [selectedSeasons, setSelectedSeasons] = useState<string[]>([]);
  const [seasonDropdownOpen, setSeasonDropdownOpen] = useState(false);
  const [isSavingOutfit, setIsSavingOutfit] = useState(false);
  const [lastSavedOutfitIndex, setLastSavedOutfitIndex] = useState<number>(-1);
  const isMobile = useMediaQuery("(max-width: 767px)");

  const activeOutfitLayers = useMemo(
    () => outfitHistory.slice(0, currentOutfitIndex + 1),
    [outfitHistory, currentOutfitIndex]
  );

  const displayImageUrl = useMemo(() => {
    if (outfitHistory.length === 0) return modelImageUrl;
    const currentLayer = outfitHistory[currentOutfitIndex];
    if (!currentLayer) return modelImageUrl;
    const poseInstruction = POSE_INSTRUCTIONS[currentPoseIndex];
    return (
      currentLayer.poseImages[poseInstruction] ||
      Object.values(currentLayer.poseImages)[0] ||
      modelImageUrl
    );
  }, [outfitHistory, currentOutfitIndex, currentPoseIndex, modelImageUrl]);

  const availablePoseKeys = useMemo(() => {
    if (outfitHistory.length === 0) return [];
    const currentLayer = outfitHistory[currentOutfitIndex];
    return currentLayer ? Object.keys(currentLayer.poseImages) : [];
  }, [outfitHistory, currentOutfitIndex]);

  // Check if outfit has unsaved changes (new items added after last save)
  const hasUnsavedChanges = useMemo(() => {
    // If no saved state yet, check if we have a generated outfit
    if (lastSavedOutfitIndex === -1) {
      return activeOutfitLayers.length < MIN_LAYERS_TO_SAVE; // Need at least base model + 1 garment
    }
    // If there are pending garments selected but not yet generated, that's unsaved
    if (pendingGarments.length > 0 || selectedOutfit) {
      return true;
    }
    // If current index is greater than last saved, we have new unsaved items
    return currentOutfitIndex > lastSavedOutfitIndex;
  }, [currentOutfitIndex, lastSavedOutfitIndex, activeOutfitLayers.length, pendingGarments, selectedOutfit]);

  const canSaveOutfit = useMemo(() => {
     // TEMPORARILY DISABLED: Removed hasUnsavedChanges check to allow saving after multiple attempts
    // Can save if we have a generated outfit with minimum layers
    return activeOutfitLayers.length >= MIN_LAYERS_TO_SAVE;
    // Original logic (commented out):
    // return activeOutfitLayers.length >= MIN_LAYERS_TO_SAVE && !hasUnsavedChanges;
  }, [activeOutfitLayers.length]);

  const ensureToken = useCallback(() => {
    const token = getAccessToken();
    if (!token) {
      throw new Error("Please log in to continue.");
    }
    return token;
  }, []);

  const handleModelFinalized = useCallback(
    async (
      modelUrl: string,
      options?: {
        originalFile?: File;
        persist?: boolean;
        presignedUrl?: string;
        fileName?: string;
      }
    ) => {
      const {
        originalFile,
        persist = false,
        presignedUrl,
        fileName,
      } = options || {};

      console.log(
        "🎯 MODEL FINALIZATION: Starting model finalization process...",
        {
          modelUrl: modelUrl.substring(0, 100) + "...",
          hasPresignedUrl: !!presignedUrl,
          hasFileName: !!fileName,
          hasOriginalFile: !!originalFile,
          shouldPersist: persist,
        }
      );

      setIsLoading(true);
      setLoadingMessage("Saving your model...");
      setError(null);

      try {
        // Determine the URL to display based on what we have
        let displayUrl: string = modelUrl; // Default to modelUrl
        let finalFileName = fileName;

        // Priority 1: Use presigned URL from GEMINI_MODEL_ENHANCE if available
        if (presignedUrl) {
          console.log(
            "✅ MODEL FINALIZATION: Using presigned URL from GEMINI_MODEL_ENHANCE API response"
          );
          displayUrl = presignedUrl;
        }
        // Priority 2: Use presigned URL from previous session (user context)
        else if (
          !modelUrl.startsWith("data:") &&
          modelUrl.includes("presign")
        ) {
          console.log(
            "⏭️ MODEL FINALIZATION: Using presigned URL from previous session"
          );
          displayUrl = modelUrl;
        }
        // Set the display URL
        setModelImageUrl(displayUrl);
        console.log("📸 MODEL FINALIZATION: Image URL set for display");

        // Store filename for subsequent API calls
        if (finalFileName) {
          setModelFileName(finalFileName);
          console.log("📝 MODEL FINALIZATION: Filename stored:", finalFileName);
        }

        // Initialize outfit history with the display URL
        setOutfitHistory([
          {
            garment: null,
            poseImages: {
              [POSE_INSTRUCTIONS[0]]: displayUrl,
            },
          },
        ]);
        console.log(
          "📋 MODEL FINALIZATION: Outfit history initialized with image"
        );
        setCurrentOutfitIndex(0);
        setCurrentPoseIndex(0);
        setIsSheetCollapsed(false);
        setAllowAutoLoad(true);

        console.log("✅ MODEL FINALIZATION: Page ready!");
      } catch (err) {
        const errorMessage =
          err instanceof Error ? err.message : "Failed to finalize model";
        console.error("❌ MODEL FINALIZATION: Error -", errorMessage);
        setError(`Failed to load model: ${errorMessage}. Please try again.`);
      } finally {
        setIsLoading(false);
        setLoadingMessage("");
      }
    },
    [ensureToken]
  );

  const fetchHistory = useCallback(async () => {
    if (!user?.id) return;

    setIsLoadingHistory(true);
    try {
      const token = ensureToken();
      const images = await getHistoryBoardImages(user.id, token, 60);
      setHistoryImages(images);
    } catch (err) {
      console.error("Failed to fetch history:", err);
    } finally {
      setIsLoadingHistory(false);
    }
  }, [user?.id, ensureToken]);

  const fetchAssociatedItems = useCallback(
    async (boardId: number, historyImageUrl: string) => {
      try {
        setIsLoadingItems(true);
        const token = ensureToken();
        const response = await getHistoryBoardImageInfo(boardId, token);

        // Set associated items from the response
        setAssociatedItems(response.itemsTemplate);
        console.log("✅ Associated items loaded:", response.itemsTemplate);

        // Extract the generated image filename from the presigned URL
        // The presigned URL contains query parameters, so we extract just the filename
        const generatedImageFileName = response.url
          .split("/")
          .pop()
          ?.split("?")[0];

        if (generatedImageFileName) {
          setModelFileName(generatedImageFileName);
          console.log(
            "📝 Model filename updated from history image:",
            generatedImageFileName
          );
        }

        // Update the outfit history to display the selected history image
        setOutfitHistory([
          {
            garment: null,
            poseImages: {
              [POSE_INSTRUCTIONS[0]]: historyImageUrl,
            },
          },
        ]);
        setCurrentOutfitIndex(0);
        setCurrentPoseIndex(0);
        console.log("📋 Outfit history updated with selected history image");
      } catch (err) {
        console.error("Failed to fetch associated items:", err);
        setAssociatedItems([]);
      } finally {
        setIsLoadingItems(false);
      }
    },
    [ensureToken]
  );

  // Auto-load history on mount when user is available
  useEffect(() => {
    if (user?.id && historyImages.length === 0 && !isLoadingHistory) {
      fetchHistory();
    }
  }, [user?.id]); // Only depend on user?.id to avoid unnecessary re-fetches

  useEffect(() => {
    const fetchModelUserData = async () => {
      try {
        const token = getAccessToken();
        if (!token) {
          console.warn("⚠️ GET_MODEL_USER: No access token found");
          setIsLoadingModelUser(false);
          return;
        }

        console.log(
          "📋 GET_MODEL_USER: Fetching model user data from backend..."
        );
        const response = await getModelUser(token);
        console.log("✅ GET_MODEL_USER: Successfully fetched model user data", {
          hasModelPicture: !!response.modelPicture,
          hasModelPictureUrl: !!response.modelPictureUrl,
          todayImageGeneratedCount: response.todayImageGeneratedCount,
          todayModelPictureCreatedCount: response.todayModelPictureCreatedCount,
        });

        setModelUserData(response);
      } catch (err) {
        console.error(
          "❌ GET_MODEL_USER: Error fetching model user data:",
          err
        );
      } finally {
        setIsLoadingModelUser(false);
      }
    };

    if (isLoadingModelUser) {
      fetchModelUserData();
    }
  }, [isLoadingModelUser]);

  // Auto-load saved model picture when modelUserData is available
  useEffect(() => {
    if (allowAutoLoad && !modelImageUrl && modelUserData?.modelPictureUrl) {
      console.log(
        "🔄 MODEL AUTO-LOAD: Detected saved model in model user data, loading..."
      );
      console.log("📊 MODEL AUTO-LOAD DATA TYPES:", {
        modelPicture: {
          type: typeof modelUserData.modelPicture,
          value: modelUserData.modelPicture,
          description: "Filename for API requests",
        },
        modelPictureUrl: {
          type: typeof modelUserData.modelPictureUrl,
          isPresignedUrl:
            modelUserData.modelPictureUrl?.includes("presign") ||
              modelUserData.modelPictureUrl?.includes("X-Amz")
              ? "Yes - Presigned URL"
              : "No",
          preview: modelUserData.modelPictureUrl?.substring(0, 80) + "...",
          description: "Presigned URL for image display",
        },
      });
      console.log("🎯 MODEL AUTO-LOAD: Calling handleModelFinalized with:", {
        modelUrl: "Presigned URL (to display image)",
        originalFile: undefined,
        persist: false,
      });
      void handleModelFinalized(modelUserData.modelPictureUrl, {
        originalFile: undefined,
        persist: false,
      });
      // Set the filename for subsequent API calls
      if (modelUserData.modelPicture) {
        setModelFileName(modelUserData.modelPicture);
      }
    }
  }, [
    allowAutoLoad,
    modelImageUrl,
    modelUserData?.modelPictureUrl,
    modelUserData?.modelPicture,
    handleModelFinalized,
  ]);

  const handleStartOver = () => {
    setAllowAutoLoad(false);
    setModelImageUrl(null);
    setModelFileName(null);
    setOriginalModelFile(null);
    setOutfitHistory([]);
    setCurrentOutfitIndex(0);
    setIsLoading(false);
    setLoadingMessage("");
    setError(null);
    setCurrentPoseIndex(0);
    setIsSheetCollapsed(false);
    setPendingGarments([]);
    setSelectedOutfit(null);
    setIsRestarting(true); // Signal to StartScreen that user wants to upload new model
  };

  const handleGenerateModel = useCallback(
    async (file: File) => {
      const token = ensureToken();

      const limitCheck = canGenerateModel(modelUserData);
      if (!limitCheck.canGenerate) {
        throw new Error(limitCheck.message);
      }

      console.log("📤 OPTIMISTIC UPDATE: Incrementing model count...");
      if (modelUserData) {
        const updatedModelUserData = {
          ...modelUserData,
          todayModelPictureCreatedCount:
            (modelUserData.todayModelPictureCreatedCount || 0) + 1,
        };
        setModelUserData(updatedModelUserData);
        console.log(
          `✓ Optimistic model count updated to ${(modelUserData?.todayModelPictureCreatedCount || 0) + 1
          }/1`
        );
      }
      setOriginalModelFile(file);
      const imageDataUrl = await fileToDataUrl(file);

      try {
        const response = await generateModelEnhancement(
          { Images: [imageDataUrl] },
          token
        );
        console.log("✅ API_CALL: GEMINI_MODEL_ENHANCE succeeded", {
          fileName: response.fileName,
          imageUrl: response.imageUrl?.substring(0, 80) + "...",
        });

        return {
          displayUrl: response.imageUrl,
          presignedUrl: response.imageUrl,
          fileName: response.fileName,
        };
      } catch (err) {

        console.log(
          "⚠️ API FAILED: Reverting optimistic model count update..."
        );
        if (modelUserData) {
          const revertedModelUserData = {
            ...modelUserData,
            todayModelPictureCreatedCount: Math.max(
              0,
              (modelUserData.todayModelPictureCreatedCount || 1) - 1
            ),
          };
          setModelUserData(revertedModelUserData);
        }
        throw err;
      }
    },
    [ensureToken, modelUserData]
  );

  const handleItemSelect = useCallback((item: Item) => {
    if (!item.imageUrl) {
      setError(
        "This item doesn't have an image. Please select a different item."
      );
      return;
    }

    // Clear selected outfit when selecting individual items
    setSelectedOutfit(null);

    setPendingGarments((prev) => {
      const existingIndex = prev.findIndex((g) => g.id === item.id);
      if (existingIndex !== -1) {
        // Remove from selection
        return prev.filter((g) => g.id !== item.id);
      } else {
        // Add to selection
        return [...prev, item];
      }
    });
  }, []);

  // Remove a specific pending garment by ID
  const handleRemovePendingGarment = useCallback((itemId: number) => {
    setPendingGarments((prev) => prev.filter((g) => g.id !== itemId));
  }, []);

  // Handle outfit selection - replaces individual item selection
  const handleOutfitSelect = useCallback((outfit: Outfit) => {
    // When an outfit is selected, clear pending garments and set the outfit
    setPendingGarments([]);
    setSelectedOutfit(outfit);
  }, []);

  // Generate outfit with all pending garments - send all in one API call
  const handleGenerate = useCallback(async () => {
    if (
      !displayImageUrl ||
      isLoading ||
      (pendingGarments.length === 0 && !selectedOutfit)
    )
      return;

    // ═══════════════════════════════════════════════════════════════════
    // TIER 1: LIMIT CHECK (Frontend optimistic check)
    // ═══════════════════════════════════════════════════════════════════
    const limitCheck = canGenerateTryOn(modelUserData);
    if (!limitCheck.canGenerate) {
      setError(limitCheck.message);
      return;
    }

    setError(null);
    setIsLoading(true);

    const itemCount = selectedOutfit ? 1 : pendingGarments.length;
    setLoadingMessage(
      selectedOutfit
        ? `Generating outfit: ${selectedOutfit.name || "Outfit"}...`
        : `Generating outfit with ${pendingGarments.length} item${pendingGarments.length > 1 ? "s" : ""
        }...`
    );

    try {
      const token = ensureToken();
      const currentPoseInstruction = POSE_INSTRUCTIONS[currentPoseIndex];

      // Validate model filename exists
      if (!modelFileName) {
        throw new Error(
          "Model picture not loaded. Please create a model first."
        );
      }

      console.log("📤 OPTIMISTIC UPDATE: Incrementing try-on count...");
      if (modelUserData) {
        const updatedModelUserData = {
          ...modelUserData,
          todayImageGeneratedCount:
            (modelUserData.todayImageGeneratedCount || 0) + 1,
        };
        setModelUserData(updatedModelUserData);
        const optimisticCount =
          (modelUserData?.todayImageGeneratedCount || 0) + 1;
        console.log(`✓ Optimistic count updated to ${optimisticCount}/40`);
      }

      // Prepare all filenames: [modelFileName, garment1_filename, garment2_filename, ...] OR [modelFileName, outfit_filename]
      // Extract garment filenames from imageUrl (last part after /) and remove query parameters
      const garmentFileNames = selectedOutfit
        ? [selectedOutfit.imageUrl?.split("/").pop()?.split("?")[0] || ""]
        : pendingGarments.map(
          (item) => item.imageUrl?.split("/").pop()?.split("?")[0] || ""
        );

      // Validate that filenames were extracted
      if (garmentFileNames.some((name) => !name)) {
        throw new Error("Failed to extract garment filenames from image URLs.");
      }

      // Combine model filename with garment filenames: [model, garment1, garment2, ...]
      const allFileNames = [modelFileName, ...garmentFileNames];

      // Debug: Log request structure and data
      console.log("🔍 GEMINI_TRY_ON API Request Debug:");
      console.log("📍 Endpoint:", API.ENDPOINTS.WORKSHOP.GEMINI_TRY_ON);
      console.log("📦 Request Payload:", {
        Images: allFileNames,
      });
      console.log("📋 Request Details:");
      console.log("   - Model Filename:", modelFileName);
      console.log("   - Garment Filenames:", garmentFileNames);
      console.log("   - Total Images:", allFileNames.length);
      console.log("   - All Filenames:", allFileNames);

      const clothingItemIdsPayload =
        !selectedOutfit && pendingGarments.length > 0
          ? pendingGarments.map((item) => item.id)
          : undefined;

      // Send all filenames in a single API call
      const response = await geminiTryOn(
        {
          Images: allFileNames,
          ...(clothingItemIdsPayload && clothingItemIdsPayload.length
            ? { clothingItemIds: clothingItemIdsPayload }
            : {}),
        },
        token,
        API.ENDPOINTS.WORKSHOP.GEMINI_TRY_ON
      );

      console.log("✅ API_CALL: GEMINI_TRY_ON succeeded", {
        fileName: response.fileName,
        imageUrl: response.imageUrl?.substring(0, 80) + "...",
        historyBoardId: response.historyBoardId,
      });

      if (response.historyBoardId) {
        setCurrentHistoryBoardId(response.historyBoardId);
        console.log("📝 HistoryBoardId captured:", response.historyBoardId);
      }
      // Update modelFileName with the generated image filename for subsequent pose variation calls
      if (response.fileName) {
        setModelFileName(response.fileName);
        console.log(
          "📝 Model filename updated for pose variations:",
          response.fileName
        );
      }

      // Use the presigned URL directly from the response
      const renderedImage = response.imageUrl;

      // Create layers - either for outfit or individual items
      const newLayers: OutfitLayer[] = selectedOutfit
        ? [
          {
            garment: {
              id: selectedOutfit.id.toString(),
              name: selectedOutfit.name || "Outfit",
              url: selectedOutfit.imageUrl!,
            },
            poseImages: { [currentPoseInstruction]: renderedImage },
          },
        ]
        : pendingGarments.map((item, index) => {
          const garmentInfo: WardrobeItem = {
            id: item.id.toString(),
            name: item.categoryName || `Item #${item.id}`,
            url: item.imageUrl!,
          };

          // Only the last layer has the final rendered image
          // Intermediate layers will have empty poseImages as they're not individually rendered
          return {
            garment: garmentInfo,
            poseImages:
              index === pendingGarments.length - 1
                ? { [currentPoseInstruction]: renderedImage }
                : {},
          };
        });

      setOutfitHistory((prev) => {
        const trimmed = prev.slice(0, currentOutfitIndex + 1);
        return [...trimmed, ...newLayers];
      });

      // Update the outfit index to the end
      setCurrentOutfitIndex((prev) => prev + pendingGarments.length);

      // Clear pending garments after successful generation
      setPendingGarments([]);
    } catch (err) {
      console.error("❌ Error applying garment:", err);

      console.log("⚠️ API FAILED: Reverting optimistic count update...");
      if (modelUserData) {
        const revertedModelUserData = {
          ...modelUserData,
          todayImageGeneratedCount: Math.max(
            0,
            (modelUserData.todayImageGeneratedCount || 1) - 1
          ),
        };
        setModelUserData(revertedModelUserData);
      }

      let errorMessage = "Failed to apply garments";
      if (err instanceof Error) {
        const msg = err.message;
        // Handle specific error types
        if (msg.includes("AbortError") || msg.includes("timeout")) {
          errorMessage = `Request timeout. This can happen when generating with many items (4+). Please try with fewer items or check server status.`;
        } else if (msg.includes("CORS") || msg.includes("Failed to fetch")) {
          errorMessage = `Server connection error (CORS). Please contact support if this persists.`;
        } else {
          errorMessage = msg;
        }
      }
      setError(getFriendlyErrorMessage(err, errorMessage));
    } finally {
      setIsLoading(false);
      setLoadingMessage("");
    }
  }, [
    displayImageUrl,
    isLoading,
    pendingGarments,
    currentOutfitIndex,
    currentPoseIndex,
    ensureToken,
    modelUserData,
    selectedOutfit,
    modelFileName,
  ]);

  const handleRemoveGarment = (index: number) => {
    // Remove the garment from history without changing the displayed image
    setOutfitHistory((prev) => prev.filter((_, i) => i !== index));
    // Adjust current index if needed
    if (currentOutfitIndex >= index && currentOutfitIndex > 0) {
      setCurrentOutfitIndex((prev) => prev - 1);
    }
  };

  const handleResetOutfit = () => {
    // Reset to just the base model and clear all selections
    setOutfitHistory((prev) => [prev[0]]);
    setCurrentOutfitIndex(0);
    setPendingGarments([]);
    setSelectedOutfit(null);
    setError(null);
  };

  const handlePoseSelect = useCallback(
    async (newIndex: number) => {
      if (
        isLoading ||
        outfitHistory.length === 0 ||
        newIndex === currentPoseIndex
      )
        return;

      const poseInstruction = POSE_INSTRUCTIONS[newIndex];
      const currentLayer = outfitHistory[currentOutfitIndex];
      if (!currentLayer) return;

      if (currentLayer.poseImages[poseInstruction]) {
        setCurrentPoseIndex(newIndex);
        return;
      }

      const baseImage = Object.values(currentLayer.poseImages)[0];
      if (!baseImage) return;

      setError(null);
      setIsLoading(true);
      setLoadingMessage("Changing pose...");
      const previousPoseIndex = currentPoseIndex;
      setCurrentPoseIndex(newIndex);

      try {
        const token = ensureToken();
        // Extract filename from the base image if it's a presigned URL, otherwise use modelFileName
        const imageFileName =
          baseImage.includes("/") || baseImage.includes("?")
            ? baseImage.split("/").pop()?.split("?")[0] ||
            modelFileName ||
            baseImage
            : baseImage;

        // Debug: Log request structure and data
        console.log("🔍 POSE_VARIATION API Request Debug:");
        console.log("📍 Endpoint:", API.ENDPOINTS.WORKSHOP.POSE_VARIATION);
        console.log("📦 Request Payload:", {
          Images: [imageFileName],
          PoseInstruction: poseInstruction,
        });
        console.log("📋 Request Details:");
        console.log("   - Pose Instruction:", poseInstruction);
        console.log("   - Image Filename:", imageFileName);
        console.log("   - Model Filename:", modelFileName);

        const response = await requestPoseVariation(
          {
            Images: [imageFileName],
            PoseInstruction: poseInstruction,
          },
          token
        );

        console.log("✅ API_CALL: POSE_VARIATION succeeded", {
          fileName: response.fileName,
          imageUrl: response.imageUrl?.substring(0, 80) + "...",
        });

        setOutfitHistory((prev) => {
          const updated = [...prev];
          const layer = { ...updated[currentOutfitIndex] };
          layer.poseImages = {
            ...layer.poseImages,
            [poseInstruction]: response.imageUrl,
          };
          updated[currentOutfitIndex] = layer;
          return updated;
        });
      } catch (err) {
        setError(getFriendlyErrorMessage(err, "Failed to change pose"));
        setCurrentPoseIndex(previousPoseIndex);
      } finally {
        setIsLoading(false);
        setLoadingMessage("");
      }
    },
    [
      currentPoseIndex,
      outfitHistory,
      currentOutfitIndex,
      isLoading,
      ensureToken,
      modelFileName,
    ]
  );

  const handleOpenSaveModal = useCallback(() => {
    setShowSaveModal(true);
  }, []);

  const handleCloseSaveModal = useCallback(() => {
    setShowSaveModal(false);
    setOutfitName("");
    setOutfitComment("");
    setOutfitIsFavorite(false);
    setSelectedSeasons([]);
    // Mark the current outfit state as saved
    setLastSavedOutfitIndex(currentOutfitIndex);
  }, [currentOutfitIndex]);

  const toggleSeason = useCallback((season: string) => {
    setSelectedSeasons((prev) =>
      prev.includes(season)
        ? prev.filter((s) => s !== season)
        : [...prev, season]
    );
  }, []);

  const handleSaveOutfit = useCallback(async () => {
    // Check if we have an outfit to save (at least 2 layers: base model + 1 garment)
    if (activeOutfitLayers.length < 2) {
      setError("No try-on result to save. Please generate an outfit first.");
      return;
    }

    setIsSavingOutfit(true);
    setError(null);

    try {
      const token = ensureToken();
      
       // Log all layers for debugging
      console.log("📋 ALL ACTIVE OUTFIT LAYERS:", {
        totalLayers: activeOutfitLayers.length,
        layers: activeOutfitLayers.map((layer, idx) => ({
          index: idx,
          garment: layer.garment ? {
            id: layer.garment.id,
            name: layer.garment.name,
            url: layer.garment.url,
          } : "BASE_MODEL",
          hasPoseImages: Object.keys(layer.poseImages).length > 0,
        })),
      });

      // Collect all clothing item IDs from the active outfit layers (excluding base model at index 0)
      const clothingItemIds = activeOutfitLayers
        .slice(1) // Skip the base model (first layer)
        .map((layer) => {
          if (!layer.garment) return null;
          
          // Parse the numeric ID from the garment id string
          const numericId = parseInt(layer.garment.id, 10);
          return isNaN(numericId) ? null : numericId;
        })
        .filter((id): id is number => id !== null);

      // Use currentHistoryBoardId if available, otherwise generate a temporary one
      // The backend should return this, but we create a fallback if it doesn't
     const historyBoardId = currentHistoryBoardId || Math.floor(Date.now() / 1000);

      console.log("📤 SAVE OUTFIT: Preparing to save outfit with:", {
        HistoryBoardId: historyBoardId,
        Name: outfitName || "Unnamed Outfit",
        ClothingItemIds: clothingItemIds,
        TotalClothingItems: clothingItemIds.length,
        Seasons: selectedSeasons,
        IsFavorite: outfitIsFavorite,
        ActiveOutfitLayers: activeOutfitLayers.length,
      });

      const requestPayload = {
        HistoryBoardId: historyBoardId,
        Name: outfitName || undefined,
        Comment: outfitComment || undefined,
        Seasons: selectedSeasons.length > 0 ? selectedSeasons : undefined,
        IsFavorite: outfitIsFavorite,
        ClothingItemIds: clothingItemIds.length > 0 ? clothingItemIds : undefined,
      };

      const response = await saveTryOnAsOutfit(
        requestPayload,
        token
      );

      console.log("✅ Outfit saved successfully:", response);
      handleCloseSaveModal();

      // Show success message (you can add a toast notification here)
      alert(`Outfit saved successfully! (ID: ${response.outfitId})`);
    } catch (err) {
      console.error("❌ Error saving outfit:", err);
      const errorMessage = err instanceof Error ? err.message : "Failed to save outfit";
      setError(errorMessage);
    } finally {
      setIsSavingOutfit(false);
    }
  }, [
    currentHistoryBoardId,
    outfitName,
    outfitComment,
    selectedSeasons,
    outfitIsFavorite,
    associatedItems,
    activeOutfitLayers,
    ensureToken,
    handleCloseSaveModal,
  ]);

  return (
    <main className="flex flex-col h-full overflow-hidden bg-base-100 text-base-content">
      {/* Responsive Navigation */}
      <div className="flex-shrink-0">
        <ResponsiveNavigation />
      </div>

      {!modelImageUrl ? (
        <div className="flex-1 flex items-center justify-center bg-base-100 p-4 overflow-auto min-h-0">
          <StartScreen
            onModelFinalized={(modelUrl, options) => {
              setIsRestarting(false); // Reset the restarting flag once model is finalized
              void handleModelFinalized(modelUrl, options);
            }}
            onGenerateModel={handleGenerateModel}
            isAuthenticated={!!isAuthenticated}
            modelUserData={modelUserData}
            isRestarting={isRestarting}
          />
        </div>
      ) : (
        <div className="relative flex h-full flex-col bg-base-100">
          <main className="relative flex flex-1 flex-col overflow-hidden md:flex-row">
            <div className="relative flex h-full flex-1 items-center justify-center bg-base-100">
              <CanvasDisplay
                displayImageUrl={displayImageUrl}
                onStartOver={handleStartOver}
                isLoading={isLoading}
                loadingMessage={loadingMessage}
                onSelectPose={handlePoseSelect}
                poseInstructions={POSE_INSTRUCTIONS}
                currentPoseIndex={currentPoseIndex}
                availablePoseKeys={availablePoseKeys}
                associatedItems={associatedItems}
                isLoadingItems={isLoadingItems}
                onOpenHistory={() => setShowHistoryModal(true)}
                outfitHistory={activeOutfitLayers}
                onRemoveGarment={handleRemoveGarment}
                onResetOutfit={handleResetOutfit}
                pendingGarments={pendingGarments}
                selectedOutfit={selectedOutfit}
                onRemovePendingGarment={handleRemovePendingGarment}
                onRemoveOutfit={() => setSelectedOutfit(null)}
              />
            </div>

            <WardrobeSidebar
              isCollapsed={isSheetCollapsed}
              onToggleCollapse={() => setIsSheetCollapsed((prev) => !prev)}
              error={error}
              isLoading={isLoading}
              pendingGarments={pendingGarments}
              selectedOutfit={selectedOutfit}
              onGenerate={handleGenerate}
              onSaveOutfit={handleOpenSaveModal}
              canSaveOutfit={canSaveOutfit}
              sidebarTab='wardrobe'
              onTabChange={setSidebarTab}
              outfitHistory={activeOutfitLayers}
              onRemoveGarment={handleRemoveGarment}
              onResetOutfit={handleResetOutfit}
              onRemovePendingGarment={handleRemovePendingGarment}
              onRemoveOutfit={() => setSelectedOutfit(null)}
              userId={user?.id}
              onItemSelect={handleItemSelect}
              onOutfitSelect={handleOutfitSelect}
              onOpenHistory={() => setShowHistoryModal(true)}
            />
          </main>

          <HistoryModal
            isOpen={showHistoryModal}
            onClose={() => setShowHistoryModal(false)}
            historyImages={historyImages}
            isLoading={isLoadingHistory}
            onRefresh={fetchHistory}
            onImageClick={(image) => {
              setSelectedHistoryImage(image);
              setShowHistoryModal(false);
              fetchAssociatedItems(image.id, image.url);
            }}
          />

          <EnlargedImageModal
            imageUrl={enlargedImage}
            onClose={() => setEnlargedImage(null)}
          />
          {/* Save Outfit Modal */}
          {showSaveModal && (
            <div className="modal modal-open">
              <div className="modal-box max-w-2xl">
                <h3 className="font-bold text-lg mb-4">Save Outfit</h3>

                {/* Outfit Name */}
                <div className="form-control mb-4">
                  <label className="label">
                    <span className="label-text">Outfit Name (Optional)</span>
                  </label>
                  <input
                    type="text"
                    placeholder="Enter outfit name..."
                    className="input input-bordered w-full"
                    value={outfitName}
                    onChange={(e) => setOutfitName(e.target.value)}
                  />
                </div>

                {/* Comment */}
                <div className="form-control mb-4">
                  <label className="label">
                    <span className="label-text">Comment (Optional)</span>
                  </label>
                  <textarea
                    placeholder="Add a comment about this outfit..."
                    className="textarea textarea-bordered w-full h-24"
                    value={outfitComment}
                    onChange={(e) => setOutfitComment(e.target.value)}
                  />
                </div>

                {/* Seasons Multi-Select Dropdown */}
<div className="form-control mb-4">
  <label className="label">
    <span className="label-text font-semibold">Seasons (Optional)</span>
  </label>

  {/* Selected Seasons Tags */}
  {selectedSeasons.length > 0 && (
    <div className="flex flex-wrap gap-2 mb-3">
      {selectedSeasons.map((season) => (
        <span
          key={season}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-gradient-to-r from-green-100 to-emerald-100 text-green-800 text-sm font-semibold rounded-full border-2 border-green-200"
        >
          {season}
          <button
            type="button"
            onClick={() => toggleSeason(season)}
            className="hover:bg-green-200 rounded-full p-0.5 transition-colors"
          >
            <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </span>
      ))}
    </div>
  )}

  <div className="relative">
    <button
      type="button"
      onClick={() => setSeasonDropdownOpen(!seasonDropdownOpen)}
      className="w-full px-4 py-3 text-left border-2 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500 flex justify-between items-center transition-all bg-base-100 border-base-300 hover:border-base-content/30"
    >
      <span className="font-medium">
        {selectedSeasons.length > 0
          ? `${selectedSeasons.length} season(s) selected`
          : "Select seasons"}
      </span>
      <svg
        className={`w-5 h-5 transition-transform ${
          seasonDropdownOpen ? "rotate-180" : ""
        } text-base-content/60`}
        fill="none"
        viewBox="0 0 24 24"
        stroke="currentColor"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={2}
          d="M19 9l-7 7-7-7"
        />
      </svg>
    </button>

    {seasonDropdownOpen && (
      <div className="absolute z-50 w-full mt-2 bg-base-100 border-2 border-base-300 rounded-xl shadow-2xl overflow-hidden">
        <div className="max-h-64 overflow-y-auto">
          {SEASON_DATA.map((season) => (
            <button
              key={season}
              type="button"
              onClick={() => toggleSeason(season)}
              className={`w-full px-4 py-3 text-left transition-all flex items-center justify-between border-b border-base-300 last:border-b-0 ${
                selectedSeasons.includes(season)
                  ? "bg-gradient-to-r from-green-100 to-emerald-100 text-green-700 font-semibold"
                  : "hover:bg-base-200"
              }`}
            >
              <span>{season}</span>
              {selectedSeasons.includes(season) && (
                <svg
                  className="w-5 h-5 text-green-600"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M5 13l4 4L19 7"
                  />
                </svg>
              )}
            </button>
          ))}
        </div>
      </div>
    )}
  </div>
</div>

                {/* Favorite Checkbox */}
                <div className="form-control mb-6">
                  <label className="label cursor-pointer justify-start">
                    <input
                      type="checkbox"
                      className="checkbox checkbox-accent mr-3"
                      checked={outfitIsFavorite}
                      onChange={(e) => setOutfitIsFavorite(e.target.checked)}
                    />
                    <span className="label-text">Add to Favorites</span>
                  </label>
                </div>

                {/* Error Display */}
                {error && (
                  <div className="alert alert-error mb-4">
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      className="stroke-current shrink-0 h-6 w-6"
                      fill="none"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth="2"
                        d="M10 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2m7-2a9 9 0 11-18 0 9 9 0 0118 0z"
                      />
                    </svg>
                    <span>{error}</span>
                  </div>
                )}

                {/* Modal Actions */}
                <div className="modal-action">
                  <button
                    className="btn"
                    onClick={handleCloseSaveModal}
                    disabled={isSavingOutfit}
                  >
                    Cancel
                  </button>
                  <button
                    className="btn btn-accent"
                    onClick={handleSaveOutfit}
                    disabled={isSavingOutfit}
                  >
                    {isSavingOutfit ? (
                      <span className="flex items-center gap-2">
                        <svg
                          className="animate-spin h-5 w-5"
                          xmlns="http://www.w3.org/2000/svg"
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
                          ></circle>
                          <path
                            className="opacity-75"
                            fill="currentColor"
                            d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                          ></path>
                        </svg>
                        Saving...
                      </span>
                    ) : (
                      "Save Outfit"
                    )}
                  </button>
                </div>
              </div>
            </div>
          )}
          <LoadingOverlay
            isVisible={isLoading && isMobile}
            message={loadingMessage}
          />
        </div>
      )}
    </main>
  );
};

export default TryOnComponent;
