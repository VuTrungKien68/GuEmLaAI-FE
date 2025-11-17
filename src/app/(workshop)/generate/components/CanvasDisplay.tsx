"use client";

import React, { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { RotateCcwIcon, ChevronLeftIcon, ChevronRightIcon } from "./icons";
import Spinner from "./Spinner";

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
  showPoseMenu = false,
}) => {
  const [isPoseMenuOpen, setIsPoseMenuOpen] = useState(false);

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
    <div className="group relative flex h-full w-full items-center justify-center p-2 sm:p-4">
      <button
        onClick={onStartOver}
        className="absolute left-4 top-4 z-30 flex items-center rounded-lg border border-gray-300/80 bg-white/60 px-4 py-2 text-sm font-semibold text-gray-700 transition-all duration-200 hover:bg-white hover:border-gray-400"
      >
        <RotateCcwIcon className="mr-2 h-4 w-4" />
        Start Over
      </button>

      <div className="relative flex h-full w-full items-center justify-center">
        {displayImageUrl ? (
          <img
            key={displayImageUrl}
            src={displayImageUrl}
            alt="Virtual try-on result"
            className="max-h-[60vh] max-w-[70vw] rounded-lg object-contain transition-opacity duration-500 sm:max-h-[65vh] sm:max-w-[60vw] lg:max-h-[70vh] lg:max-w-[520px]"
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

      {displayImageUrl && !isLoading && showPoseMenu && (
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
                className="absolute bottom-full mb-3 w-64 rounded-lg border border-gray-200/80 bg-white/80 p-2 backdrop-blur-lg"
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
          <div className="flex items-center gap-2 rounded-lg border border-gray-300/50 bg-white/60 p-2 backdrop-blur-md">
            <button
              onClick={handlePreviousPose}
              className="rounded-lg p-2 transition hover:bg-white/80 active:scale-90 disabled:opacity-50"
              disabled={isLoading}
              aria-label="Previous pose"
            >
              <ChevronLeftIcon className="h-5 w-5 text-gray-800" />
            </button>
            <span
              className="w-48 truncate text-center text-sm font-semibold text-gray-800"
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
      )}
    </div>
  );
};

export default CanvasDisplay;
