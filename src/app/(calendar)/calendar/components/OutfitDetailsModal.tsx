"use client";

import React, { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { X, ChevronLeft, ChevronRight, Image as ImageIcon, AlertCircle } from "lucide-react";
import { OutfitDetailsData } from "../types";

interface OutfitDetailsModalProps {
  isOpen: boolean;
  onClose: () => void;
  outfitData: OutfitDetailsData | null;
  isLoading: boolean;
}

const OutfitDetailsModal: React.FC<OutfitDetailsModalProps> = ({
  isOpen,
  onClose,
  outfitData,
  isLoading,
}) => {
  const [currentItemIndex, setCurrentItemIndex] = useState(0);
  const [failedImageIds, setFailedImageIds] = useState<Set<number>>(new Set());

  if (!outfitData) return null;

  const associatedItems = outfitData.associatedItems || [];
  const hasItems = associatedItems.length > 0;

  const goToPrevious = () => {
    if (hasItems) {
      setCurrentItemIndex((prev) =>
        prev === 0 ? associatedItems.length - 1 : prev - 1
      );
    }
  };

  const goToNext = () => {
    if (hasItems) {
      setCurrentItemIndex((prev) =>
        prev === associatedItems.length - 1 ? 0 : prev + 1
      );
    }
  };

  const currentItem = hasItems ? associatedItems[currentItemIndex] : null;

  const handleImageError = (e: React.SyntheticEvent<HTMLImageElement>) => {
    const img = e.target as HTMLImageElement;
    img.src = "";
    // Track failed image loads
    const itemId = parseInt(img.getAttribute("data-item-id") || "0");
    if (itemId) {
      setFailedImageIds((prev) => new Set([...prev, itemId]));
    }
  };

  const isItemDeleted = (item: typeof associatedItems[0]) => {
    // Check if imageUrl is missing/empty or if the image failed to load
    return !item.imageUrl || item.imageUrl.trim() === "" || failedImageIds.has(item.id);
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
        >
          <motion.div
            className="bg-base-100 rounded-lg shadow-2xl w-full max-w-4xl max-h-[90vh] overflow-hidden flex flex-col"
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.9, opacity: 0 }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="flex items-center justify-between p-6 border-b border-base-300 bg-base-200">
              <div>
                <h2 className="text-2xl font-bold text-base-content">
                  {outfitData.name || `Outfit #${outfitData.id}`}
                </h2>
                <p className="text-sm text-base-content/60 mt-1">
                  {associatedItems.length} item{associatedItems.length !== 1 ? "s" : ""} in this outfit
                </p>
              </div>
              <button
                onClick={onClose}
                className="btn btn-sm btn-circle btn-ghost"
              >
                <X size={20} />
              </button>
            </div>

            {/* Content */}
            <div className="flex-1 overflow-hidden flex flex-col lg:flex-row gap-6 p-6">
              {/* Left: Outfit Image */}
              <div className="flex flex-col items-center justify-center flex-1 min-w-0">
                <div className="w-full h-full max-h-96 bg-base-200 rounded-lg overflow-hidden flex items-center justify-center border-2 border-base-300">
                  {isLoading ? (
                    <div className="flex flex-col items-center justify-center">
                      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-accent"></div>
                      <p className="text-base-content/60 text-sm mt-2">
                        Loading...
                      </p>
                    </div>
                  ) : outfitData.imageUrl ? (
                    <img
                      src={outfitData.imageUrl}
                      alt={outfitData.name || "Outfit"}
                      className="max-w-full max-h-full object-contain"
                      onError={handleImageError}
                    />
                  ) : (
                    <div className="flex flex-col items-center justify-center text-center">
                      <ImageIcon
                        size={40}
                        className="text-base-content/30 mb-2"
                      />
                      <p className="text-base-content/50 text-sm">
                        Image not available
                      </p>
                    </div>
                  )}
                </div>
                <p className="text-xs text-base-content/50 mt-2 text-center">
                  {outfitData.name || `Outfit #${outfitData.id}`}
                </p>
              </div>

              {/* Right: Associated Items */}
              <div className="flex flex-col flex-1 min-w-0">
                <h3 className="text-lg font-semibold text-base-content mb-4">
                  Associated Items
                </h3>

                {hasItems ? (
                  <div className="flex flex-col gap-4">
                    {/* Current Item Display */}
                    <div className="flex-1 relative bg-base-200 rounded-lg overflow-hidden flex items-center justify-center border-2 border-base-300 min-h-64">
                      {/* Previous Button */}
                      {associatedItems.length > 1 && (
                        <button
                          onClick={goToPrevious}
                          className="absolute left-2 top-1/2 -translate-y-1/2 bg-accent/80 hover:bg-accent text-accent-content rounded-full p-2 transition z-10"
                          aria-label="Previous item"
                        >
                          <ChevronLeft size={20} />
                        </button>
                      )}

                      {currentItem && currentItem.imageUrl && !failedImageIds.has(currentItem.id) ? (
                        <img
                          src={currentItem.imageUrl}
                          alt={currentItem.name}
                          className="max-w-full max-h-full object-contain p-2"
                          data-item-id={currentItem.id}
                          onError={handleImageError}
                        />
                      ) : currentItem && isItemDeleted(currentItem) ? (
                        <div className="flex flex-col items-center justify-center text-center gap-3">
                          <div className="bg-warning/10 p-4 rounded-full">
                            <AlertCircle size={40} className="text-warning" />
                          </div>
                          <div>
                            <p className="text-base-content font-semibold text-sm">
                              This item has been removed
                            </p>
                            <p className="text-base-content/60 text-xs mt-1">
                              ID: {currentItem.id}
                            </p>
                          </div>
                        </div>
                      ) : (
                        <div className="flex flex-col items-center justify-center text-center">
                          <ImageIcon
                            size={40}
                            className="text-base-content/30 mb-2"
                          />
                          <p className="text-base-content/50 text-sm">
                            Image not available
                          </p>
                        </div>
                      )}

                      {/* Next Button */}
                      {associatedItems.length > 1 && (
                        <button
                          onClick={goToNext}
                          className="absolute right-2 top-1/2 -translate-y-1/2 bg-accent/80 hover:bg-accent text-accent-content rounded-full p-2 transition z-10"
                          aria-label="Next item"
                        >
                          <ChevronRight size={20} />
                        </button>
                      )}

                      {/* Counter */}
                      {associatedItems.length > 1 && (
                        <div className="absolute bottom-2 left-1/2 -translate-x-1/2 bg-base-content/80 text-base-content/20 px-2 py-1 rounded-full text-xs font-medium">
                          {currentItemIndex + 1} / {associatedItems.length}
                        </div>
                      )}
                    </div>

                    {/* Item Info */}
                    {currentItem && (
                      <div className={`rounded-lg p-4 ${isItemDeleted(currentItem) ? "bg-warning/10 border border-warning/30" : "bg-base-200"}`}>
                        <p className="text-sm font-semibold text-base-content break-words">
                          {isItemDeleted(currentItem) ? "Deleted Item" : currentItem.name}
                        </p>
                        <p className="text-xs text-base-content/60 mt-1 break-words">
                          ID: {currentItem.id}
                        </p>
                      </div>
                    )}

                    {/* Thumbnail Navigation */}
                    {associatedItems.length > 1 && (
                      <div className="flex gap-2 overflow-x-auto pb-1">
                        {associatedItems.map((item, idx) => (
                          <button
                            key={item.id}
                            onClick={() => setCurrentItemIndex(idx)}
                            className={`flex-shrink-0 w-14 h-14 rounded-lg border-2 overflow-hidden transition flex items-center justify-center ${
                              idx === currentItemIndex
                                ? "border-accent shadow-md"
                                : "border-base-300 opacity-60 hover:opacity-100"
                            }`}
                            aria-label={`Go to item ${idx + 1}`}
                          >
                            {isItemDeleted(item) ? (
                              <div className="w-full h-full bg-warning/10 flex items-center justify-center">
                                <AlertCircle size={18} className="text-warning" />
                              </div>
                            ) : (
                              <img
                                src={item.imageUrl}
                                alt={`Thumbnail ${idx + 1}`}
                                className="w-full h-full object-cover"
                                data-item-id={item.id}
                                onError={handleImageError}
                              />
                            )}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="flex items-center justify-center h-full text-center text-base-content/40">
                    <p>No associated items found</p>
                  </div>
                )}
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default OutfitDetailsModal;
