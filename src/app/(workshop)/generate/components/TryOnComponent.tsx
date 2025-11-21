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
import { ChevronDownIcon, ChevronUpIcon } from "./icons";
import { WardrobeItem, OutfitLayer } from "./types";
import { getFriendlyErrorMessage } from "./utils/errors";
import { useAuth } from "../../../contexts/AuthContext";
import {
  geminiTryOn,
  generateModelEnhancement,
  requestPoseVariation,
  saveModelPicture,
} from "../../../lib/api/workshop";
import API from "../../../lib/api";
import { Item, Outfit } from "../../../types";
import { getUserProfile } from "../../../lib/api/user";

const POSE_INSTRUCTIONS: string[] = [
  "Full frontal view, hands on hips",
  "Slightly turned, 3/4 view",
  "Side profile view",
  "Jumping in the air, mid-action shot",
  "Walking towards camera",
  "Leaning against a wall",
];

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

const TryOnComponent: React.FC = () => {
  const { user, setUser, isAuthenticated } = useAuth();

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
  const [sidebarTab, setSidebarTab] = useState<"stack" | "wardrobe">(
    "wardrobe"
  );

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

  const persistModelPicture = useCallback(
    async (imageFile: File) => {
      try {
        console.log(
          "💾 MODEL_PICTURE API: Starting model picture persistence..."
        );
        console.log("📊 INPUT DATA TYPE:", {
          dataType: typeof imageFile,
          isFile: imageFile instanceof File,
          fileName: imageFile.name,
          fileSize: imageFile.size,
          fileMimeType: imageFile.type,
        });
        const token = ensureToken();

        console.log("📍 MODEL_PICTURE API: Sending request to backend...");
        setError("Saving your model picture...");

        // Send file directly to backend (will be uploaded to Wasabi storage)
        const response = await saveModelPicture(
          { ImageBase64: imageFile },
          token
        );

        console.log("✅ MODEL_PICTURE API: Success! Response Data Types:", {
          fileName: {
            type: typeof response.fileName,
            value: response.fileName,
          },
          imageBase64: {
            type: typeof response.imageBase64,
            isBase64:
              response.imageBase64?.startsWith("data:") ||
              response.imageBase64?.startsWith("/9j")
                ? "Yes"
                : "No",
            length: response.imageBase64?.length,
          },
          imageUrl: {
            type: typeof response.imageUrl,
            isPresignedUrl:
              response.imageUrl?.includes("presign") ||
              response.imageUrl?.includes("X-Amz")
                ? "Yes"
                : "No",
            preview: response.imageUrl?.substring(0, 80) + "...",
          },
        });
        console.log(
          "📍 USER PROFILE FETCH: Fetching fresh presigned URL from backend..."
        );

        // Fetch fresh user profile with presigned URL
        const fullProfile = await getUserProfile(token);

        console.log("✅ USER PROFILE FETCH: Success! Profile data retrieved", {
          modelPicture: {
            type: typeof fullProfile.modelPicture,
            value: fullProfile.modelPicture,
          },
          modelPictureUrl: {
            type: typeof fullProfile.modelPictureUrl,
            isPresignedUrl:
              fullProfile.modelPictureUrl?.includes("presign") ||
              fullProfile.modelPictureUrl?.includes("X-Amz")
                ? "Yes"
                : "No",
            preview: fullProfile.modelPictureUrl?.substring(0, 80) + "...",
          },
        });

        if (user) {
          const updatedUser = {
            ...user,
            modelPicture: fullProfile.modelPicture || response.fileName,
            modelPictureUrl: fullProfile.modelPictureUrl,
          };
          setUser(updatedUser);
          if (typeof window !== "undefined") {
            localStorage.setItem("user", JSON.stringify(updatedUser));
          }
          console.log(
            "💾 MODEL_PICTURE: User profile updated and saved to localStorage with data types:",
            {
              modelPicture: {
                type: typeof updatedUser.modelPicture,
                value: updatedUser.modelPicture,
              },
              modelPictureUrl: {
                type: typeof updatedUser.modelPictureUrl,
                isPresignedUrl:
                  updatedUser.modelPictureUrl?.includes("presign") ||
                  updatedUser.modelPictureUrl?.includes("X-Amz")
                    ? "Yes"
                    : "No",
                preview: updatedUser.modelPictureUrl?.substring(0, 80) + "...",
              },
            }
          );
        }

        // Store filename in state for API requests
        setModelFileName(response.fileName);
        setError(null);
        console.log(
          "✅ MODEL PICTURE + PROFILE FETCH: Model picture saved successfully with filename:",
          response.fileName
        );
      } catch (err) {
        const errorMessage =
          err instanceof Error ? err.message : "Failed to save model picture";
        console.error("❌ MODEL_PICTURE API: Error -", errorMessage);
        console.error("Full error:", err);
        setError(
          `Failed to save model: ${errorMessage}. Try-on may not work correctly.`
        );
      }
    },
    [ensureToken, user, setUser]
  );

  const handleModelFinalized = useCallback(
    async (modelUrl: string, originalFile?: File, persist = false) => {
      console.log(
        "🎯 MODEL FINALIZATION: Starting model finalization process...",
        {
          modelUrlType: typeof modelUrl,
          modelUrlDataType: modelUrl.startsWith("data:")
            ? "Base64 Data URL"
            : modelUrl.includes("presign") || modelUrl.includes("X-Amz")
            ? "Presigned URL"
            : "Unknown",
          modelUrlPreview: modelUrl.substring(0, 100) + "...",
          hasOriginalFile: !!originalFile,
          originalFileName: originalFile?.name,
          shouldPersist: persist,
        }
      );

      setModelImageUrl(modelUrl);
      if (originalFile) {
        setOriginalModelFile(originalFile);
      }
      setOutfitHistory([
        { garment: null, poseImages: { [POSE_INSTRUCTIONS[0]]: modelUrl } },
      ]);
      setCurrentOutfitIndex(0);
      setCurrentPoseIndex(0);
      setError(null);
      setIsSheetCollapsed(false);
      setAllowAutoLoad(true);

      console.log(
        "🖼️ MODEL FINALIZATION: UI state updated with image type:",
        modelUrl.startsWith("data:") ? "Base64" : "Presigned URL"
      );

      if (persist && originalFile) {
        console.log(
          "🚀 MODEL FINALIZATION: Original file detected, triggering background API call to save model picture..."
        );
        void persistModelPicture(originalFile);
      } else if (persist && modelUrl.startsWith("data:")) {
        console.log(
          "⚠️ MODEL FINALIZATION: Base64 detected but no original file. Skipping persist to avoid large payload."
        );
      } else if (persist) {
        console.log(
          "⏭️ MODEL FINALIZATION: Presigned URL detected, skipping persist (model already saved from previous session or API call)"
        );
      }

      console.log("✅ MODEL FINALIZATION: Page transition complete!");
    },
    [persistModelPicture]
  );

  useEffect(() => {
    if (allowAutoLoad && !modelImageUrl && user?.modelPictureUrl) {
      console.log(
        "🔄 MODEL AUTO-LOAD: Detected saved model in user profile, loading..."
      );
      console.log("📊 MODEL AUTO-LOAD DATA TYPES:", {
        modelPicture: {
          type: typeof user.modelPicture,
          value: user.modelPicture,
          description: "Filename for API requests",
        },
        modelPictureUrl: {
          type: typeof user.modelPictureUrl,
          isPresignedUrl:
            user.modelPictureUrl?.includes("presign") ||
            user.modelPictureUrl?.includes("X-Amz")
              ? "Yes - Presigned URL"
              : "No",
          preview: user.modelPictureUrl?.substring(0, 80) + "...",
          description: "Presigned URL for image display",
        },
      });
      console.log("🎯 MODEL AUTO-LOAD: Calling handleModelFinalized with:", {
        modelUrl: "Presigned URL (to display image)",
        originalFile: undefined,
        persist: false,
      });
      void handleModelFinalized(user.modelPictureUrl, undefined, false);
      // Set the filename for subsequent API calls
      if (user.modelPicture) {
        setModelFileName(user.modelPicture);
      }
    }
  }, [
    allowAutoLoad,
    modelImageUrl,
    user?.modelPictureUrl,
    user?.modelPicture,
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
  };

  const handleGenerateModel = useCallback(
    async (file: File) => {
      const token = ensureToken();
      const imageDataUrl = await fileToDataUrl(file);
      const response = await generateModelEnhancement(
        { Images: [imageDataUrl] },
        token
      );
      return toDataUrl(response.imageBase64, response.mimeType);
    },
    [ensureToken]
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

      // Debug: Log response
      console.log("✅ GEMINI_TRY_ON API Response:", response);
      console.log("📊 GEMINI_TRY_ON Response Data Types:", {
        fileName: {
          type: typeof response.fileName,
          value: response.fileName,
          description:
            "New generated image filename - will be used for next generation",
        },
        imageBase64: {
          type: typeof response.imageBase64,
          isBase64:
            response.imageBase64?.startsWith("data:") ||
            response.imageBase64?.startsWith("/9j")
              ? "Yes"
              : "No",
          length: response.imageBase64?.length,
        },
        imageUrl: {
          type: typeof response.imageUrl,
          isPresignedUrl:
            response.imageUrl?.includes("presign") ||
            response.imageUrl?.includes("X-Amz")
              ? "Yes"
              : "No",
        },
      });

      // Update modelFileName with the newly generated image filename
      // This allows the next generation to use this newly generated image as the base model
      if (response.fileName) {
        console.log(
          "🔄 GEMINI_TRY_ON: Updating modelFileName from:",
          modelFileName,
          "to:",
          response.fileName
        );
        setModelFileName(response.fileName);
      }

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
      console.error("Error applying garment:", err);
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
        const response = await requestPoseVariation(
          {
            Images: [baseImage],
            PoseInstruction: poseInstruction,
          },
          token
        );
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
            onModelFinalized={(modelUrl) => {
              void handleModelFinalized(modelUrl, undefined, true);
            }}
            onGenerateModel={handleGenerateModel}
            isAuthenticated={!!isAuthenticated}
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

                {/* Generate Button - Always Visible */}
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

                {/* Mobile: Tabs */}
                <div className="md:hidden flex gap-2 mb-4 border-b border-base-300 flex-shrink-0 relative z-20">
                  <button
                    onClick={() => setSidebarTab("stack")}
                    className={`px-4 py-2 font-medium transition-colors relative z-20 ${
                      sidebarTab === "stack"
                        ? "text-accent border-b-2 border-accent"
                        : "text-base-content/60 hover:text-base-content"
                    }`}
                  >
                    Outfit Stack
                    {(outfitHistory.length > 1 ||
                      pendingGarments.length > 0 ||
                      selectedOutfit) && (
                      <span className="ml-2 inline-flex items-center justify-center w-5 h-5 text-xs font-bold text-white bg-accent rounded-full">
                        {outfitHistory.length -
                          1 +
                          pendingGarments.length +
                          (selectedOutfit ? 1 : 0)}
                      </span>
                    )}
                  </button>
                  <button
                    onClick={() => setSidebarTab("wardrobe")}
                    className={`px-4 py-2 font-medium transition-colors relative z-20 ${
                      sidebarTab === "wardrobe"
                        ? "text-accent border-b-2 border-accent"
                        : "text-base-content/60 hover:text-base-content"
                    }`}
                  >
                    Wardrobe
                  </button>
                </div>

                {/* Mobile: Tab Content (one at a time) */}
                <div className="md:hidden flex-1 overflow-hidden flex flex-col">
                  {sidebarTab === "stack" ? (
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
                  ) : (
                    <WardrobeTabsContent
                      userId={user?.id}
                      onItemSelect={handleItemSelect}
                      onOutfitSelect={handleOutfitSelect}
                      showUploadButton={true}
                      compactMode={true}
                      selectedItems={pendingGarments}
                      selectedOutfit={selectedOutfit}
                    />
                  )}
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
