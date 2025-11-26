"use client";

import React, { useState } from "react";
import ShareModalLocal from "./ShareModalLocal";
import { AnimatePresence, motion } from "framer-motion";
import { RotateCcwIcon, ChevronLeftIcon, ChevronRightIcon } from "./icons";
import Spinner from "./Spinner";
import OutfitStack from "./OutfitStack";
import { useAuth } from "../../../contexts/AuthContext";
import { HistoryBoardImage, ItemTemplate } from "../../../types/board";
import { Item, Outfit } from "../../../types";
import { OutfitLayer } from "./types";

interface CanvasDisplayProps {
  displayImageUrl: string | null;
  onStartOver: () => void;
  isLoading: boolean;
  loadingMessage: string;
  onSelectPose: (index: number) => void;
  poseInstructions: string[];
  currentPoseIndex: number;
  availablePoseKeys: string[];
  showPoseMenu?: boolean; // Show pose menu only when generated images exist
  modelLimitPerDay?: number; // Daily model generation limit
  associatedItems?: ItemTemplate[]; // Associated items for the selected history image
  isLoadingItems?: boolean; // Loading state for associated items
  onOpenHistory: () => void; // Open generation history
  // OutfitStack props
  outfitHistory: OutfitLayer[];
  onRemoveGarment: (index: number) => void;
  onResetOutfit: () => void;
  pendingGarments?: Item[];
  selectedOutfit?: Outfit | null;
  onRemovePendingGarment?: (itemId: number) => void;
  onRemoveOutfit?: () => void;
}

const CanvasDisplay: React.FC<CanvasDisplayProps> = ({
  displayImageUrl,
  onStartOver,
  isLoading,
  loadingMessage,
  onSelectPose,
  poseInstructions,
  currentPoseIndex,
  availablePoseKeys,
  modelLimitPerDay = 2,
  associatedItems = [],
  isLoadingItems = false,
  onOpenHistory,
  outfitHistory,
  onRemoveGarment,
  onResetOutfit,
  pendingGarments = [],
  selectedOutfit = null,
  onRemovePendingGarment,
  onRemoveOutfit,
}) => {
  const { user } = useAuth();
  const [isPoseMenuOpen, setIsPoseMenuOpen] = useState(false);
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [isShareOpen, setIsShareOpen] = useState(false);

  const modelCountMaxed =
    (user?.todayModelPictureCreatedCount || 0) >= modelLimitPerDay;

  // Use selected history image if available, otherwise use display image URL
  const imageToDisplay = displayImageUrl;
  // The share modal will derive a stable identifier (filename) from the displayed image URL when possible.
  const imageIdForShare = imageToDisplay;

  const handleStartOverClick = () => {
    if (modelCountMaxed) {
      // Show confirmation modal if limit is reached
      setShowConfirmModal(true);
    } else {
      // Proceed directly if limit not reached
      onStartOver();
    }
  };

  const handleConfirmStartOver = () => {
    setShowConfirmModal(false);
    onStartOver();
  };

  const handlePreviousPose = () => {
    if (isLoading || availablePoseKeys.length <= 1) return;
    const currentPoseInstruction = poseInstructions[currentPoseIndex];
    const currentIndex =
      availablePoseKeys.indexOf(currentPoseInstruction) ?? -1;

    if (currentIndex === -1) {
      onSelectPose(
        (currentPoseIndex - 1 + poseInstructions.length) %
          poseInstructions.length
      );
      return;
    }

    const prevIndex =
      (currentIndex - 1 + availablePoseKeys.length) % availablePoseKeys.length;
    const prevPoseInstruction = availablePoseKeys[prevIndex];
    const newGlobalIndex = poseInstructions.indexOf(prevPoseInstruction);
    if (newGlobalIndex !== -1) {
      onSelectPose(newGlobalIndex);
    }
  };

  const handleNextPose = () => {
    if (isLoading) return;

    const currentPoseInstruction = poseInstructions[currentPoseIndex];
    const currentIndex = availablePoseKeys.indexOf(currentPoseInstruction);

    if (currentIndex === -1 || availablePoseKeys.length === 0) {
      onSelectPose((currentPoseIndex + 1) % poseInstructions.length);
      return;
    }

    const nextIndex = currentIndex + 1;
    if (nextIndex < availablePoseKeys.length) {
      const nextPoseInstruction = availablePoseKeys[nextIndex];
      const newGlobalIndex = poseInstructions.indexOf(nextPoseInstruction);
      if (newGlobalIndex !== -1) {
        onSelectPose(newGlobalIndex);
      }
    } else {
      const newGlobalIndex = (currentPoseIndex + 1) % poseInstructions.length;
      onSelectPose(newGlobalIndex);
    }
  };

  return (
    <div className="group relative flex h-full w-full max-w-full flex-col items-center justify-center overflow-hidden">
      {/* Outfit Stack Section */}
      <div className="w-full flex-shrink-0 border-b border-base-300 bg-base-100 p-4">
        <OutfitStack
          outfitHistory={outfitHistory}
          onRemoveGarment={onRemoveGarment}
          onResetOutfit={onResetOutfit}
          pendingGarments={pendingGarments}
          selectedOutfit={selectedOutfit}
          onRemovePendingGarment={onRemovePendingGarment}
          onRemoveOutfit={onRemoveOutfit}
        />
      </div>

      <div className="group relative flex h-full w-full max-w-full items-center justify-center overflow-hidden">
      <div className="absolute left-4 top-4 z-30 flex items-center gap-2">
        <button
          onClick={handleStartOverClick}
          className="flex items-center rounded-lg border border-gray-300/80 bg-white/60 px-4 py-2 text-sm font-semibold text-gray-700 transition-all duration-200 hover:bg-white hover:border-gray-400"
        >
          <RotateCcwIcon className="mr-2 h-4 w-4" />
          Start Over
        </button>
        <button
          onClick={onOpenHistory}
          className="btn btn-circle btn-accent shadow-lg"
          title="View Generation History"
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            className="h-6 w-6"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"
            />
          </svg>
        </button>
        <button
          onClick={() => setIsShareOpen(true)}
          className="flex items-center rounded-lg border border-gray-300/80 bg-white/60 px-4 py-2 text-sm font-semibold text-gray-700 transition-all duration-200 hover:bg-white hover:border-gray-400"
          title="Share"
        >
          Share
        </button>
      </div>

      <ShareModalLocal isOpen={isShareOpen} onClose={() => setIsShareOpen(false)} imageId={imageIdForShare ?? null} />

      {/* Associated Items Thumbnail Gallery */}
      {associatedItems && associatedItems.length > 0 && (
        <div className="absolute right-4 top-4 z-30 max-h-[calc(100vh-10rem)] overflow-y-auto rounded-lg border border-gray-200/60 bg-white/80 p-3 backdrop-blur-sm">
          <div className="flex flex-col gap-2">
            {isLoadingItems && (
              <div className="text-xs text-gray-500 text-center py-2">
                Loading items...
              </div>
            )}
            {!isLoadingItems && (
              <>
                <p className="text-xs font-semibold text-gray-700 mb-1">
                  Items Used
                </p>
                <div className="grid grid-cols-2 gap-2 max-w-[200px]">
                  {associatedItems.map((item) => (
                    <div
                      key={item.id}
                      className="flex flex-col items-center group cursor-pointer"
                      title={item.name}
                    >
                      <div className="relative w-14 h-14 rounded border border-gray-200 overflow-hidden bg-gray-100 hover:border-gray-400 transition-colors">
                        <img
                          src={item.imageUrl}
                          alt={item.name}
                          className="w-full h-full object-cover"
                          onError={(e) => {
                            (e.target as HTMLImageElement).src =
                              item.imagePreview;
                          }}
                        />
                      </div>
                      <p className="text-xs text-gray-600 mt-1 text-center truncate max-w-[60px] group-hover:text-gray-900">
                        {item.name}
                      </p>
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* Confirmation Modal */}
      <AnimatePresence>
        {showConfirmModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm"
            onClick={() => setShowConfirmModal(false)}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="rounded-lg bg-white p-6 shadow-xl max-w-md mx-4"
            >
              <div className="flex items-start gap-3 mb-4">
                <div className="flex-shrink-0">
                  <svg
                    className="h-6 w-6 text-red-600"
                    xmlns="http://www.w3.org/2000/svg"
                    viewBox="0 0 24 24"
                    fill="currentColor"
                  >
                    <path
                      fillRule="evenodd"
                      d="M8.485 2.495c.674-1.254 2.35-1.254 3.025 0l7.894 14.748c.674 1.254-.206 2.757-1.513 2.757H1.604c-1.307 0-2.187-1.503-1.513-2.757L8.485 2.495zM10 5a.75.75 0 01.75.75v3.5a.75.75 0 01-1.5 0V5.75A.75.75 0 0110 5zm0 9a1 1 0 100-2 1 1 0 000 2z"
                      clipRule="evenodd"
                    />
                  </svg>
                </div>
                <div>
                  <h3 className="text-lg font-semibold text-gray-900">
                    Daily Limit Reached
                  </h3>
                  <p className="mt-2 text-sm text-gray-600">
                    You have used all your daily model generation attempts (
                    {user?.todayModelPictureCreatedCount || 0}/
                    {modelLimitPerDay}). Starting over will not generate a new
                    model. You can create a new model after midnight (UTC+7).
                  </p>
                </div>
              </div>

              <div className="flex gap-3 justify-end">
                <button
                  onClick={() => setShowConfirmModal(false)}
                  className="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={handleConfirmStartOver}
                  className="px-4 py-2 text-sm font-medium text-white bg-red-600 rounded-lg hover:bg-red-700 transition-colors"
                >
                  Continue Anyway
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="relative flex h-full w-full items-center justify-center">
        {imageToDisplay ? (
          <img
            key={imageToDisplay}
            src={imageToDisplay}
            alt="Virtual try-on result"
            className="max-h-[calc(100vh-8rem)] max-w-[95vw] rounded-lg object-contain transition-opacity duration-500"
          />
        ) : (
          <div className="flex h-[300px] w-[220px] flex-col items-center justify-center rounded-lg border border-gray-200 bg-gray-100 sm:h-[340px] sm:w-[260px] lg:h-[380px] lg:w-[300px]">
            <Spinner />
            <p className="mt-4 font-serif text-md text-gray-600">
              Loading Model...
            </p>
          </div>
        )}
        <AnimatePresence>
          {isLoading && (
            <motion.div
              className="absolute inset-0 z-20 flex items-center justify-center rounded-lg bg-white/80 backdrop-blur-md"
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
      </div>

      <div
        className="absolute bottom-6 left-1/2 z-30 -translate-x-1/2 opacity-0 transition-opacity duration-300 group-hover:opacity-100"
        onMouseEnter={() => setIsPoseMenuOpen(true)}
        onMouseLeave={() => setIsPoseMenuOpen(false)}
      >
        <AnimatePresence>
          {isPoseMenuOpen && (
            <motion.div
              initial={{ opacity: 0, y: 10, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 10, scale: 0.95 }}
              transition={{ duration: 0.2, ease: "easeOut" }}
              className="absolute bottom-full mb-3 w-56 sm:w-64 max-w-[calc(100vw-2rem)] rounded-lg border border-gray-200/80 bg-white/80 p-2 backdrop-blur-lg"
            >
              <div className="grid grid-cols-2 gap-2">
                {poseInstructions.map((pose, index) => (
                  <button
                    key={pose}
                    onClick={() => onSelectPose(index)}
                    disabled={isLoading || index === currentPoseIndex}
                    className="w-full rounded-md p-2 text-left text-sm font-medium text-gray-800 transition hover:bg-gray-200/70 disabled:cursor-not-allowed disabled:bg-gray-200/70 disabled:font-bold disabled:opacity-50"
                  >
                    {pose}
                  </button>
                ))}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
        <div className="flex items-center gap-1 sm:gap-2 rounded-lg border border-gray-300/50 bg-white/60 p-1.5 sm:p-2 backdrop-blur-md max-w-[calc(100vw-2rem)]">
          <button
            onClick={handlePreviousPose}
            className="rounded-lg p-2 transition hover:bg-white/80 active:scale-90 disabled:opacity-50"
            disabled={isLoading}
            aria-label="Previous pose"
          >
            <ChevronLeftIcon className="h-5 w-5 text-gray-800" />
          </button>
          <span
            className="w-32 sm:w-40 md:w-48 truncate text-center text-xs sm:text-sm font-semibold text-gray-800 max-w-full"
            title={poseInstructions[currentPoseIndex]}
          >
            {poseInstructions[currentPoseIndex]}
          </span>
          <button
            onClick={handleNextPose}
            className="rounded-lg p-2 transition hover:bg-white/80 active:scale-90 disabled:opacity-50"
            disabled={isLoading}
            aria-label="Next pose"
          >
            <ChevronRightIcon className="h-5 w-5 text-gray-800" />
          </button>
        </div>
      </div>
      </div>
    </div>
  );
};

export default CanvasDisplay;
