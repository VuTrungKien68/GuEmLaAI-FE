"use client";

import React, {
  useState,
  useMemo,
  useCallback,
  useEffect,
} from "react";
import { AnimatePresence, motion } from "framer-motion";
import StartScreen from "./StartScreen";
import CanvasDisplay from "./CanvasDisplay";
import WardrobePanel from "./WardrobePanel";
import OutfitStack from "./OutfitStack";
import Footer from "./Footer";
import Spinner from "./Spinner";
import { ChevronDownIcon, ChevronUpIcon } from "./icons";
import { WardrobeItem, OutfitLayer } from "./types";
import { defaultWardrobe } from "./data/wardrobe";
import { getFriendlyErrorMessage } from "./utils/errors";
import { useAuth } from "../../../contexts/AuthContext";
import {
  geminiTryOn,
  generateModelEnhancement,
  requestPoseVariation,
  saveModelPicture,
} from "../../../lib/api/workshop";
import API from "../../../lib/api";

const POSE_INSTRUCTIONS: string[] = [
  "Full frontal view, hands on hips",
  "Slightly turned, 3/4 view",
  "Side profile view",
  "Jumping in the air, mid-action shot",
  "Walking towards camera",
  "Leaning against a wall",
] ;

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
  const [wardrobe, setWardrobe] = useState<WardrobeItem[]>(defaultWardrobe);
  const [allowAutoLoad, setAllowAutoLoad] = useState(true);

  const isMobile = useMediaQuery("(max-width: 767px)");

  const activeOutfitLayers = useMemo(
    () => outfitHistory.slice(0, currentOutfitIndex + 1),
    [outfitHistory, currentOutfitIndex]
  );

  const activeGarmentIds = useMemo(
    () =>
      activeOutfitLayers
        .map((layer) => layer.garment?.id)
        .filter((id): id is string => Boolean(id)),
    [activeOutfitLayers]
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

  useEffect(() => {
    if (allowAutoLoad && !modelImageUrl && user?.modelPictureUrl) {
      void handleModelFinalized(user.modelPictureUrl, false);
    }
  }, [allowAutoLoad, modelImageUrl, user?.modelPictureUrl, handleModelFinalized]);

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
    setWardrobe(defaultWardrobe);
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

  const handleGarmentSelect = useCallback(
    async (garmentFile: File, garmentInfo: WardrobeItem) => {
      if (!displayImageUrl || isLoading) return;

      const nextLayer = outfitHistory[currentOutfitIndex + 1];
      if (nextLayer && nextLayer.garment?.id === garmentInfo.id) {
        setCurrentOutfitIndex((prev) => prev + 1);
        setCurrentPoseIndex(0);
        return;
      }

      setError(null);
      setIsLoading(true);
      setLoadingMessage(`Adding ${garmentInfo.name}...`);

      try {
        const token = ensureToken();
        const garmentDataUrl = await fileToDataUrl(garmentFile);
        const response = await geminiTryOn(
          { Images: [displayImageUrl, garmentDataUrl] },
          token,
          API.ENDPOINTS.WORKSHOP.GEMINI_TRY_ON
        );
        const currentPoseInstruction = POSE_INSTRUCTIONS[currentPoseIndex];
        const renderedImage = response.imageBase64
          ? toDataUrl(response.imageBase64, response.mimeType)
          : await imageUrlToDataUrl(response.imageUrl);
        const newLayer: OutfitLayer = {
          garment: garmentInfo,
          poseImages: {
            [currentPoseInstruction]: renderedImage,
          },
        };

        setOutfitHistory((prev) => {
          const trimmed = prev.slice(0, currentOutfitIndex + 1);
          return [...trimmed, newLayer];
        });
        setCurrentOutfitIndex((prev) => prev + 1);
        setWardrobe((prev) => {
          if (prev.find((item) => item.id === garmentInfo.id)) {
            return prev;
          }
          return [...prev, garmentInfo];
        });
      } catch (err) {
        setError(getFriendlyErrorMessage(err, "Failed to apply garment"));
      } finally {
        setIsLoading(false);
        setLoadingMessage("");
      }
    },
    [
      displayImageUrl,
      isLoading,
      outfitHistory,
      currentOutfitIndex,
      currentPoseIndex,
      ensureToken,
    ]
  );

  const handleRemoveLastGarment = () => {
    if (currentOutfitIndex > 0) {
      setCurrentOutfitIndex((prev) => prev - 1);
      setCurrentPoseIndex(0);
    }
  };

  const handlePoseSelect = useCallback(
    async (newIndex: number) => {
      if (isLoading || outfitHistory.length === 0 || newIndex === currentPoseIndex)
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
          layer.poseImages = { ...layer.poseImages, [poseInstruction]: poseImage };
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
    [currentPoseIndex, outfitHistory, currentOutfitIndex, isLoading, ensureToken]
  );

  const viewVariants = {
    initial: { opacity: 0, y: 15 },
    animate: { opacity: 1, y: 0 },
    exit: { opacity: 0, y: -15 },
  };

  return (
    <div className="flex h-full flex-col overflow-hidden font-sans">
      <AnimatePresence mode="wait">
        {!modelImageUrl ? (
          <motion.div
            key="start-screen"
            className="flex h-full w-full items-center justify-center overflow-hidden bg-gray-50 p-4"
            variants={viewVariants}
            initial="initial"
            animate="animate"
            exit="exit"
            transition={{ duration: 0.5, ease: "easeInOut" }}
          >
            <StartScreen
              onModelFinalized={(modelUrl) => {
                void handleModelFinalized(modelUrl, true);
              }}
              onGenerateModel={handleGenerateModel}
              isAuthenticated={!!isAuthenticated}
            />
          </motion.div>
        ) : (
          <motion.div
            key="main-app"
            className="relative flex h-full flex-col overflow-hidden bg-white"
            variants={viewVariants}
            initial="initial"
            animate="animate"
            exit="exit"
            transition={{ duration: 0.5, ease: "easeInOut" }}
          >
            <main className="relative flex flex-1 flex-col overflow-hidden md:flex-row">
              <div className="relative flex h-full flex-1 items-center justify-center bg-white">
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
              <aside
                className={`md:relative md:flex-shrink-0 md:border-l md:border-gray-200/60 ${
                  isSheetCollapsed
                    ? "translate-y-[calc(100%-4.5rem)] md:translate-y-0"
                    : "translate-y-0"
                } absolute bottom-0 right-0 h-auto w-full overflow-hidden border-t border-gray-200/60 bg-white/80 backdrop-blur-md transition-transform duration-500 ease-in-out md:h-full md:w-1/3 md:max-w-sm md:border-t-0`}
                style={{ transitionProperty: "transform" }}
              >
                <button
                  onClick={() => setIsSheetCollapsed((prev) => !prev)}
                  className="flex h-8 w-full items-center justify-center bg-gray-100/50 md:hidden"
                  aria-label={isSheetCollapsed ? "Expand panel" : "Collapse panel"}
                >
                  {isSheetCollapsed ? (
                    <ChevronUpIcon className="h-6 w-6 text-gray-500" />
                  ) : (
                    <ChevronDownIcon className="h-6 w-6 text-gray-500" />
                  )}
                </button>
                <div className="flex h-full flex-col gap-8 overflow-y-auto p-4 pb-12 md:p-5">
                  {error && (
                    <div
                      className="rounded-md border-l-4 border-red-500 bg-red-100 p-4 text-red-700"
                      role="alert"
                    >
                      <p className="font-bold">Something went wrong</p>
                      <p>{error}</p>
                    </div>
                  )}
                  <OutfitStack
                    outfitHistory={activeOutfitLayers}
                    onRemoveLastGarment={handleRemoveLastGarment}
                  />
                  <WardrobePanel
                    onGarmentSelect={handleGarmentSelect}
                    activeGarmentIds={activeGarmentIds}
                    isLoading={isLoading}
                    wardrobe={wardrobe}
                  />
                </div>
              </aside>
            </main>
            <AnimatePresence>
              {isLoading && isMobile && (
                <motion.div
                  className="fixed inset-0 z-50 flex items-center justify-center bg-white/80 backdrop-blur-md"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                >
                  <div className="flex flex-col items-center">
                    <Spinner />
                    {loadingMessage && (
                      <p className="mt-4 px-4 text-center font-serif text-lg text-gray-700">
                        {loadingMessage}
                      </p>
                    )}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        )}
      </AnimatePresence>
      <Footer isOnDressingScreen={!!modelImageUrl} />
    </div>
  );
};

export default TryOnComponent;
