"use client";

import React, { useState, useMemo, useCallback, useEffect } from "react";
import ResponsiveNavigation from "../../../components/ResponsiveNavigation";
import StartScreen from "./StartScreen";
import CanvasDisplay from "./CanvasDisplay";
import WardrobeSidebar from "./WardrobeSidebar";
import HistoryModal from "./HistoryModal";
import EnlargedImageModal from "./EnlargedImageModal";
import LoadingOverlay from "./LoadingOverlay";
import { WardrobeItem, OutfitLayer } from "./types";
import { getFriendlyErrorMessage } from "./utils/errors";
import { useAuth } from "../../../contexts/AuthContext";
import {
  geminiTryOn,
  generateModelEnhancement,
  requestPoseVariation,
  saveModelPicture,
} from "../../../lib/api/workshop";
import { getHistoryBoardImages } from "../../../lib/api/board";
import API from "../../../lib/api";
import { Item, Outfit } from "../../../types";
import { HistoryBoardImage } from "../../../types/board";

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
  const [showHistoryModal, setShowHistoryModal] = useState(false);
  const [historyImages, setHistoryImages] = useState<HistoryBoardImage[]>([]);
  const [isLoadingHistory, setIsLoadingHistory] = useState(false);
  const [enlargedImage, setEnlargedImage] = useState<string | null>(null);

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
    async (imageDataUrl: string) => {
      try {
        const token = ensureToken();
        const response = await saveModelPicture(
          { ImageBase64: imageDataUrl },
          token
        );

        if (user) {
          const updatedUser = {
            ...user,
            modelPicture: response.fileName,
            modelPictureUrl: response.imageUrl,
          };
          setUser(updatedUser);
          if (typeof window !== "undefined") {
            localStorage.setItem("user", JSON.stringify(updatedUser));
          }
        }
      } catch (err) {
        console.error("Failed to save model picture:", err);
      }
    },
    [ensureToken, user, setUser]
  );

  const handleModelFinalized = useCallback(
    async (modelUrl: string, persist = false) => {
      setModelImageUrl(modelUrl);
      setOutfitHistory([
        { garment: null, poseImages: { [POSE_INSTRUCTIONS[0]]: modelUrl } },
      ]);
      setCurrentOutfitIndex(0);
      setCurrentPoseIndex(0);
      setError(null);
      setIsSheetCollapsed(false);
      setAllowAutoLoad(true);

      if (persist && modelUrl.startsWith("data:")) {
        await persistModelPicture(modelUrl);
      }
    },
    [persistModelPicture]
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

  // Auto-load history on mount when user is available
  useEffect(() => {
    if (user?.id && historyImages.length === 0 && !isLoadingHistory) {
      fetchHistory();
    }
  }, [user?.id]); // Only depend on user?.id to avoid unnecessary re-fetches

  useEffect(() => {
    if (allowAutoLoad && !modelImageUrl && user?.modelPictureUrl) {
      void handleModelFinalized(user.modelPictureUrl, false);
    }
  }, [
    allowAutoLoad,
    modelImageUrl,
    user?.modelPictureUrl,
    handleModelFinalized,
  ]);

  const handleStartOver = () => {
    setAllowAutoLoad(false);
    setModelImageUrl(null);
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

      // Prepare all images: [model, garment1, garment2, garment3, ...] OR [model, outfit]
      const allImages = selectedOutfit
        ? [displayImageUrl, selectedOutfit.imageUrl!]
        : [displayImageUrl, ...pendingGarments.map((item) => item.imageUrl!)];

      // Send all garments/outfit in a single API call
      const response = await geminiTryOn(
        { Images: allImages },
        token,
        API.ENDPOINTS.WORKSHOP.GEMINI_TRY_ON
      );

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
    <main className="flex flex-col h-full overflow-hidden bg-base-100 text-base-content">
      {/* Responsive Navigation */}
      <div className="flex-shrink-0">
        <ResponsiveNavigation />
      </div>

      {!modelImageUrl ? (
        <div className="flex-1 flex items-center justify-center bg-base-100 p-4 overflow-auto min-h-0">
          <StartScreen
            onModelFinalized={(modelUrl) => {
              void handleModelFinalized(modelUrl, true);
            }}
            onGenerateModel={handleGenerateModel}
            isAuthenticated={!!isAuthenticated}
          />
        </div>
      ) : (
        <div className="flex-1 flex flex-col overflow-hidden bg-base-100 min-h-0">
          <main className="flex-1 flex flex-col md:flex-row overflow-hidden min-h-0">
            <div className="flex-1 flex items-center justify-center bg-base-100 overflow-hidden min-h-0">
              <CanvasDisplay
                displayImageUrl={displayImageUrl}
                onStartOver={handleStartOver}
                isLoading={isLoading}
                loadingMessage={loadingMessage}
                onSelectPose={handlePoseSelect}
                poseInstructions={POSE_INSTRUCTIONS}
                currentPoseIndex={currentPoseIndex}
                availablePoseKeys={availablePoseKeys}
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
              sidebarTab={sidebarTab}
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
            onImageClick={(imageUrl) => setEnlargedImage(imageUrl)}
          />

          <EnlargedImageModal
            imageUrl={enlargedImage}
            onClose={() => setEnlargedImage(null)}
          />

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
