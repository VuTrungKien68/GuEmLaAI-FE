"use client";

import React, { useState, useMemo, useCallback, useEffect } from "react";
import { AnimatePresence, motion } from "framer-motion";
import ResponsiveNavigation from "../../../components/ResponsiveNavigation";
import StartScreen from "./StartScreen";
import CanvasDisplay from "./CanvasDisplay";
import WardrobeTabsContent from "../../../components/shared/WardrobeTabsContent";
import OutfitStack from "./OutfitStack";
import Footer from "./Footer";
import Spinner from "./Spinner";
import ApiUsageTooltip from "./ApiUsageTooltip";
import { ChevronDownIcon, ChevronUpIcon } from "./icons";
import { WardrobeItem, OutfitLayer } from "./types";
import { getFriendlyErrorMessage } from "./utils/errors";
import { useAuth } from "../../../contexts/AuthContext";
import { useCountdownToMidnight } from "../../../hooks/useCountdownToMidnight";
import {
  geminiTryOn,
  generateModelEnhancement,
  requestPoseVariation,
  saveModelPicture,
} from "../../../lib/api/workshop";
import API from "../../../lib/api";
import { Item, Outfit } from "../../../types";
import { getModelUser, ModelUserResponse } from "../../../lib/api/user";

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
  MODEL_PICTURES: 2,
};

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

  // Fetch model user data from API when component mounts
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

      // ═══════════════════════════════════════════════════════════════════
      // TIER 1: LIMIT CHECK (Frontend optimistic check)
      // ═══════════════════════════════════════════════════════════════════
      const limitCheck = canGenerateModel(modelUserData);
      if (!limitCheck.canGenerate) {
        throw new Error(limitCheck.message);
      }

      // ═══════════════════════════════════════════════════════════════════
      // TIER 1: OPTIMISTIC UPDATE (Update frontend immediately)
      // ═══════════════════════════════════════════════════════════════════
      console.log("📤 OPTIMISTIC UPDATE: Incrementing model count...");
      if (modelUserData) {
        const updatedModelUserData = {
          ...modelUserData,
          todayModelPictureCreatedCount:
            (modelUserData.todayModelPictureCreatedCount || 0) + 1,
        };
        setModelUserData(updatedModelUserData);
        console.log(
          `✓ Optimistic model count updated to ${
            (modelUserData?.todayModelPictureCreatedCount || 0) + 1
          }/1`
        );
      }

      // ═══════════════════════════════════════════════════════════════════
      // PHASE 2: API REQUEST
      // ═══════════════════════════════════════════════════════════════════
      setOriginalModelFile(file);
      const imageDataUrl = await fileToDataUrl(file);

      try {
        const response = await generateModelEnhancement(
          { Images: [imageDataUrl] },
          token
        );
        const displayUrl = toDataUrl(response.imageBase64, response.mimeType);
        console.log("✅ API_CALL: GEMINI_MODEL_ENHANCE succeeded");

        // ═══════════════════════════════════════════════════════════════════
        // TIER 2: SERVER CONFIRMATION (Backend confirms via SignalR)
        // SignalR event "ApiCountsUpdated" will arrive and reconcile counts
        // ═══════════════════════════════════════════════════════════════════

        return {
          displayUrl,
          presignedUrl: response.imageUrl,
          fileName: response.fileName,
        };
      } catch (err) {
        // ═══════════════════════════════════════════════════════════════════
        // TIER 1: ERROR REVERT (Revert optimistic update on failure)
        // ═══════════════════════════════════════════════════════════════════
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

  // Handle item selection from wardrobe - toggle selection instead of immediate generation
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
        : `Generating outfit with ${pendingGarments.length} item${
            pendingGarments.length > 1 ? "s" : ""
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

      // ═══════════════════════════════════════════════════════════════════
      // TIER 1: OPTIMISTIC UPDATE (Update frontend immediately)
      // ═══════════════════════════════════════════════════════════════════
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

      // ═══════════════════════════════════════════════════════════════════
      // PHASE 2: API REQUEST (Continues in background)
      // ═══════════════════════════════════════════════════════════════════
      // Send all filenames in a single API call
      const response = await geminiTryOn(
        {
          Images: allFileNames,
        },
        token,
        API.ENDPOINTS.WORKSHOP.GEMINI_TRY_ON
      );

      console.log("✅ API_CALL: GEMINI_TRY_ON succeeded");
      // ═══════════════════════════════════════════════════════════════════
      // TIER 2: SERVER CONFIRMATION (Backend confirms via SignalR)
      // SignalR event "ApiCountsUpdated" will arrive and reconcile counts
      // ═══════════════════════════════════════════════════════════════════

      const renderedImage = response.imageBase64
        ? toDataUrl(response.imageBase64, response.mimeType)
        : await imageUrlToDataUrl(response.imageUrl);

      // Create layers - either for outfit or individual items
      const newLayers: OutfitLayer[] = selectedOutfit
        ? [
            {
              garment: {
                id: `outfit-${selectedOutfit.id}`,
                name: selectedOutfit.name || "Outfit",
                url: selectedOutfit.imageUrl!,
              },
              poseImages: { [currentPoseInstruction]: renderedImage },
            },
          ]
        : pendingGarments.map((item, index) => {
            const garmentInfo: WardrobeItem = {
              id: `item-${item.id}`,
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

      // ═══════════════════════════════════════════════════════════════════
      // TIER 1: ERROR REVERT (Revert optimistic update on failure)
      // ═══════════════════════════════════════════════════════════════════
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

      const errorMessage =
        err instanceof Error ? err.message : "Failed to apply garments";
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

        // Debug: Log request structure and data
        console.log("🔍 POSE_VARIATION API Request Debug:");
        console.log("📍 Endpoint:", API.ENDPOINTS.WORKSHOP.POSE_VARIATION);
        console.log("📦 Request Payload:", {
          Images: [baseImage.substring(0, 100) + "..."],
          PoseInstruction: poseInstruction,
        });
        console.log("📋 Request Details:");
        console.log("   - Pose Instruction:", poseInstruction);
        console.log("   - Base Image Type:", typeof baseImage);

        const response = await requestPoseVariation(
          {
            Images: [baseImage],
            PoseInstruction: poseInstruction,
          },
          token
        );

        console.log("✅ API_CALL: POSE_VARIATION succeeded");

        const poseImage = toDataUrl(response.imageBase64, response.mimeType);
        setOutfitHistory((prev) => {
          const updated = [...prev];
          const layer = { ...updated[currentOutfitIndex] };
          layer.poseImages = {
            ...layer.poseImages,
            [poseInstruction]: poseImage,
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
    ]
  );

  return (
    <main className="bg-base-100 text-base-content h-full">
      {/* Responsive Navigation */}
      <ResponsiveNavigation />

      {!modelImageUrl ? (
        <div className="flex h-full items-center justify-center bg-base-100 p-4">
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
                showPoseMenu={outfitHistory.length > 1}
                modelLimitPerDay={DAILY_LIMITS.MODEL_PICTURES}
              />
            </div>
            <aside
              className={`md:relative md:flex-shrink-0 md:border-l md:border-base-300 ${
                isSheetCollapsed
                  ? "translate-y-[calc(100%-2rem)] md:translate-y-0"
                  : "translate-y-0"
              } absolute bottom-0 right-0 h-auto w-full overflow-hidden border-t border-base-300 bg-base-200/90 backdrop-blur-md transition-transform duration-500 ease-in-out md:h-full md:w-2/5 md:max-w-2xl md:border-t-0`}
              style={{ transitionProperty: "transform" }}
            >
              <button
                onClick={() => setIsSheetCollapsed((prev) => !prev)}
                className="flex h-8 w-full items-center justify-center bg-base-300/50 md:hidden hover:bg-base-300 transition-colors relative z-10"
                aria-label={
                  isSheetCollapsed ? "Expand panel" : "Collapse panel"
                }
              >
                {isSheetCollapsed ? (
                  <ChevronUpIcon className="h-6 w-6 text-base-content/60" />
                ) : (
                  <ChevronDownIcon className="h-6 w-6 text-base-content/60" />
                )}
              </button>
              <div className="flex h-full flex-col p-4 pb-12 md:p-5">
                {error && (
                  <div className="alert alert-error mb-4" role="alert">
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
                    <div>
                      <div className="font-bold">Something went wrong</div>
                      <div className="text-sm">{error}</div>
                    </div>
                  </div>
                )}

                {/* Generate Button */}
                <div className="mb-4 flex-shrink-0">
                  <button
                    onClick={handleGenerate}
                    disabled={
                      isLoading ||
                      (pendingGarments.length === 0 && !selectedOutfit)
                    }
                    className={`w-full py-3 px-4 rounded-lg font-semibold text-white transition-all ${
                      pendingGarments.length === 0 && !selectedOutfit
                        ? "bg-base-300 cursor-not-allowed opacity-50"
                        : "bg-gradient-to-r from-accent to-error hover:from-accent/80 hover:to-error/80 shadow-md hover:shadow-lg transform hover:scale-105"
                    }`}
                  >
                    {isLoading ? (
                      <span className="flex items-center justify-center gap-2">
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
                        Generating...
                      </span>
                    ) : selectedOutfit ? (
                      `Generate Outfit`
                    ) : (
                      `Generate${
                        pendingGarments.length > 0
                          ? ` (${pendingGarments.length} item${
                              pendingGarments.length > 1 ? "s" : ""
                            })`
                          : ""
                      }`
                    )}
                  </button>
                </div>

                {/* API Usage Stats - Card Style */}
                <div className="mb-4 flex-shrink-0 grid grid-cols-2 gap-3">
                  {/* Try-On Usage */}
                  <div
                    className={`rounded-lg p-3 border transition-all ${
                      (user?.todayImageGeneratedCount || 0) >=
                      DAILY_LIMITS.TRY_ON_IMAGES
                        ? "bg-red-500/20 border-red-500/50"
                        : "bg-base-300/50 border-base-300"
                    }`}
                  >
                    <div className="flex items-start justify-between mb-2">
                      <div>
                        <span className="text-xs font-semibold text-base-content/70">
                          Try-On
                        </span>
                        <div className="text-xs text-base-content/60 mt-1">
                          Reset: {countdown.formattedString}
                        </div>
                      </div>
                      <span
                        className={`text-sm font-bold ${
                          (modelUserData?.todayImageGeneratedCount || 0) >=
                          DAILY_LIMITS.TRY_ON_IMAGES
                            ? "text-red-500"
                            : "text-accent"
                        }`}
                      >
                        {modelUserData?.todayImageGeneratedCount || 0}/
                        {DAILY_LIMITS.TRY_ON_IMAGES}
                      </span>
                    </div>
                    <div className="w-full bg-base-200 rounded-full h-1.5 overflow-hidden">
                      <div
                        className={`h-full transition-all duration-300 ${
                          (modelUserData?.todayImageGeneratedCount || 0) >= 5
                            ? "bg-gradient-to-r from-red-500 to-red-400"
                            : "bg-gradient-to-r from-accent to-accent/70"
                        }`}
                        style={{
                          width: `${Math.min(
                            ((modelUserData?.todayImageGeneratedCount || 0) /
                              DAILY_LIMITS.TRY_ON_IMAGES) *
                              100,
                            100
                          )}%`,
                        }}
                      />
                    </div>
                  </div>

                  {/* Model Usage */}
                  <div
                    className={`rounded-lg p-3 border transition-all ${
                      (modelUserData?.todayModelPictureCreatedCount || 0) >=
                      DAILY_LIMITS.MODEL_PICTURES
                        ? "bg-red-500/20 border-red-500/50"
                        : "bg-base-300/50 border-base-300"
                    }`}
                  >
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs font-semibold text-base-content/70">
                        Model
                      </span>
                      <span
                        className={`text-sm font-bold ${
                          (modelUserData?.todayModelPictureCreatedCount || 0) >=
                          DAILY_LIMITS.MODEL_PICTURES
                            ? "text-red-500"
                            : "text-accent"
                        }`}
                      >
                        {modelUserData?.todayModelPictureCreatedCount || 0}/
                        {DAILY_LIMITS.MODEL_PICTURES}
                      </span>
                    </div>
                    <div className="w-full bg-base-200 rounded-full h-1.5 overflow-hidden">
                      <div
                        className={`h-full transition-all duration-300 ${
                          (modelUserData?.todayModelPictureCreatedCount || 0) >=
                          DAILY_LIMITS.MODEL_PICTURES
                            ? "bg-gradient-to-r from-red-500 to-red-400"
                            : "bg-gradient-to-r from-accent to-accent/70"
                        }`}
                        style={{
                          width: `${Math.min(
                            ((modelUserData?.todayModelPictureCreatedCount ||
                              0) /
                              DAILY_LIMITS.MODEL_PICTURES) *
                              100,
                            100
                          )}%`,
                        }}
                      />
                    </div>
                  </div>
                </div>

                {/* Mobile: Outfit Stack and Wardrobe Side-by-Side */}
                <div className="md:hidden flex-1 overflow-hidden flex flex-col">
                  <div className="grid grid-cols-2 gap-2 flex-1 overflow-hidden">
                    {" "}
                    {/* Outfit Stack and Wardrobe Grid */}
                    <div className="grid grid-cols-2 gap-2 flex-1 overflow-hidden">
                      {/* Outfit Stack - Left Column */}
                      <div className="flex flex-col overflow-hidden border-r border-base-300 pr-2">
                        <h3 className="text-xs font-semibold text-base-content mb-2 flex items-center justify-between">
                          <span>Outfit Stack</span>
                          {(outfitHistory.length > 1 ||
                            pendingGarments.length > 0 ||
                            selectedOutfit) && (
                            <span className="inline-flex items-center justify-center w-5 h-5 text-xs font-bold text-white bg-accent rounded-full">
                              {outfitHistory.length -
                                1 +
                                pendingGarments.length +
                                (selectedOutfit ? 1 : 0)}
                            </span>
                          )}
                        </h3>
                        <div className="overflow-y-auto flex-1 pr-1">
                          <OutfitStack
                            outfitHistory={activeOutfitLayers}
                            onRemoveGarment={handleRemoveGarment}
                            onResetOutfit={handleResetOutfit}
                            pendingGarments={pendingGarments}
                            selectedOutfit={selectedOutfit}
                            onRemovePendingGarment={handleRemovePendingGarment}
                            onRemoveOutfit={() => setSelectedOutfit(null)}
                          />
                        </div>
                      </div>
                      {/* Wardrobe - Right Column */}
                      <div className="flex flex-col overflow-hidden">
                        <h3 className="text-xs font-semibold text-base-content mb-2">
                          Wardrobe
                        </h3>
                        <div className="overflow-y-auto flex-1">
                          <WardrobeTabsContent
                            userId={user?.id}
                            onItemSelect={handleItemSelect}
                            onOutfitSelect={handleOutfitSelect}
                            showUploadButton={false}
                            compactMode={true}
                            selectedItems={pendingGarments}
                            selectedOutfit={selectedOutfit}
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Desktop: Split View (both visible) */}
                <div className="hidden md:flex flex-1 overflow-hidden gap-4">
                  {/* Outfit Stack Section */}
                  <div className="flex-1 flex flex-col overflow-hidden border-r border-base-300 pr-4">
                    <h3 className="text-lg font-semibold text-base-content mb-3 flex items-center justify-between">
                      <span>Outfit Stack</span>
                      {(outfitHistory.length > 1 ||
                        pendingGarments.length > 0 ||
                        selectedOutfit) && (
                        <span className="inline-flex items-center justify-center w-6 h-6 text-xs font-bold text-white bg-accent rounded-full">
                          {outfitHistory.length -
                            1 +
                            pendingGarments.length +
                            (selectedOutfit ? 1 : 0)}
                        </span>
                      )}
                    </h3>
                    <div className="overflow-y-auto flex-1">
                      <OutfitStack
                        outfitHistory={activeOutfitLayers}
                        onRemoveGarment={handleRemoveGarment}
                        onResetOutfit={handleResetOutfit}
                        pendingGarments={pendingGarments}
                        selectedOutfit={selectedOutfit}
                        onRemovePendingGarment={handleRemovePendingGarment}
                        onRemoveOutfit={() => setSelectedOutfit(null)}
                      />
                    </div>
                  </div>

                  {/* Wardrobe Section */}
                  <div className="flex-1 flex flex-col overflow-hidden">
                    <h3 className="text-lg font-semibold text-base-content mb-3">
                      Wardrobe
                    </h3>
                    <div className="flex-1 overflow-hidden flex flex-col">
                      <WardrobeTabsContent
                        userId={user?.id}
                        onItemSelect={handleItemSelect}
                        onOutfitSelect={handleOutfitSelect}
                        showUploadButton={true}
                        compactMode={true}
                        selectedItems={pendingGarments}
                        selectedOutfit={selectedOutfit}
                      />
                    </div>
                  </div>
                </div>
              </div>
            </aside>
          </main>
          <AnimatePresence>
            {isLoading && isMobile && (
              <motion.div
                className="fixed inset-0 z-50 flex items-center justify-center bg-base-100/80 backdrop-blur-md"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
              >
                <div className="flex flex-col items-center">
                  <Spinner />
                  {loadingMessage && (
                    <p className="mt-4 px-4 text-center text-lg text-base-content font-medium">
                      {loadingMessage}
                    </p>
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      )}

      <Footer isOnDressingScreen={!!modelImageUrl} />
    </main>
  );
};

export default TryOnComponent;
