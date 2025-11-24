"use client";

import React, { useState } from "react";
import { ChevronLeft, ChevronRight, X, Image as ImageIcon, Eye } from "lucide-react";
import OutfitDetailsModal from "./OutfitDetailsModal";
import { OutfitDetailsData } from "../types";
import { getAssociatedItemsFromOutfit } from "@/app/lib/api/calendar";

interface Garment {
  type: "item" | "outfit";
  id: number;
  imageUrl: string;
  imageFilename?: string;
  categoryName?: string;
  name?: string;
}

interface EventGarmentCarouselProps {
  garments: Garment[];
  eventId: number;
  onRemoveGarment?: (eventId: number, garmentIndex: number) => void;
  imageLoadErrors?: Set<number>;
}

const EventGarmentCarousel: React.FC<EventGarmentCarouselProps> = ({
  garments,
  eventId,
  onRemoveGarment,
  imageLoadErrors = new Set(),
}) => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [localImageErrors, setLocalImageErrors] = useState<Set<number>>(
    new Set()
  );
  const [isOutfitDetailsOpen, setIsOutfitDetailsOpen] = useState(false);
  const [outfitDetails, setOutfitDetails] = useState<OutfitDetailsData | null>(null);
  const [isLoadingOutfitDetails, setIsLoadingOutfitDetails] = useState(false);

  if (garments.length === 0) {
    return null;
  }

  // Reset currentIndex if it's out of bounds after garments array changes
  const safeIndex =
    currentIndex >= garments.length ? garments.length - 1 : currentIndex;
  const currentGarment = garments[safeIndex];
  const totalGarments = garments.length;

  // If safeIndex is different from currentIndex, update state
  if (safeIndex !== currentIndex) {
    setCurrentIndex(safeIndex);
  }

  // Guard against undefined currentGarment
  if (!currentGarment) {
    return null;
  }

  const goToPrevious = () => {
    setCurrentIndex((prev) => (prev === 0 ? totalGarments - 1 : prev - 1));
  };

  const goToNext = () => {
    setCurrentIndex((prev) => (prev === totalGarments - 1 ? 0 : prev + 1));
  };

  const handleImageError = () => {
    setLocalImageErrors((prev) => new Set([...prev, currentIndex]));
  };

  const handleViewOutfitDetails = async () => {
    if (currentGarment.type !== "outfit" || !currentGarment.id) return;

    try {
      setIsLoadingOutfitDetails(true);
      console.log(`📡 Fetching outfit details for ID: ${currentGarment.id}`);
      const response = await getAssociatedItemsFromOutfit(currentGarment.id);
      setOutfitDetails(response.data);
      setIsOutfitDetailsOpen(true);
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : "Failed to fetch outfit details";
      console.error("Failed to fetch outfit details:", error);
      
      if (errorMessage.includes("404") || errorMessage.includes("not found")) {
        alert("This outfit details could not be found. It may have been deleted or doesn't have associated items yet.");
      } else if (errorMessage.includes("session") || errorMessage.includes("Unauthorized")) {
        alert("Your session has expired. Please log in again.");
      } else {
        alert("Failed to load outfit details. Please try again.");
      }
    } finally {
      setIsLoadingOutfitDetails(false);
    }
  };

  const hasImageError = localImageErrors.has(currentIndex);

  return (
    <div className="mt-3 space-y-3">
      {/* Carousel Display */}
      <div className="relative bg-base-200 rounded-md p-2 flex items-center justify-center min-h-48">
        {/* Left Arrow */}
        {totalGarments > 1 && (
          <button
            onClick={goToPrevious}
            className="absolute left-2 top-1/2 -translate-y-1/2 bg-accent/80 hover:bg-accent text-accent-content rounded-full p-2 transition z-10"
            aria-label="Previous garment"
          >
            <ChevronLeft size={20} />
          </button>
        )}

        {/* Image or Error State */}
        {!hasImageError ? (
          <img
            src={currentGarment.imageUrl}
            alt={
              currentGarment.categoryName || currentGarment.name || "Garment"
            }
            className="max-h-56 max-w-full object-contain"
            onError={handleImageError}
          />
        ) : (
          <div className="w-full flex flex-col items-center justify-center">
            <ImageIcon size={40} className="text-base-content/30 mb-2" />
            <p className="text-base-content/50 text-sm font-medium">
              Image not available
            </p>
          </div>
        )}

        {/* Right Arrow */}
        {totalGarments > 1 && (
          <button
            onClick={goToNext}
            className="absolute right-2 top-1/2 -translate-y-1/2 bg-accent/80 hover:bg-accent text-accent-content rounded-full p-2 transition z-10"
            aria-label="Next garment"
          >
            <ChevronRight size={20} />
          </button>
        )}

        {/* View Outfit Details Button (for outfits only) */}
        {currentGarment.type === "outfit" && (
          <button
            onClick={handleViewOutfitDetails}
            disabled={isLoadingOutfitDetails}
            className="absolute top-1 left-1 bg-accent text-accent-content rounded-full p-1 hover:bg-accent/90 transition-colors z-10 disabled:opacity-50"
            aria-label="View outfit details"
            title="View outfit and associated items"
          >
            {isLoadingOutfitDetails ? (
              <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-accent-content"></div>
            ) : (
              <Eye size={14} />
            )}
          </button>
        )}

        {/* Remove Button */}
        {onRemoveGarment && (
          <button
            onClick={() => onRemoveGarment(eventId, currentIndex)}
            className="absolute top-1 right-1 bg-error text-error-content rounded-full p-1 hover:bg-error/90 transition-colors z-10"
            aria-label="Remove garment"
          >
            <X size={14} />
          </button>
        )}

        {/* Counter */}
        {totalGarments > 1 && (
          <div className="absolute bottom-2 left-1/2 -translate-x-1/2 bg-base-content/80 text-base-content/20 px-2 py-1 rounded-full text-xs font-medium">
            {currentIndex + 1} / {totalGarments}
          </div>
        )}
      </div>

      {/* Garment Info */}
      <div className="flex items-center justify-between">
        <div className="flex-1">
          <p className="text-sm font-semibold text-base-content">
            {currentGarment.categoryName ||
              currentGarment.name ||
              `${currentGarment.type} #${currentIndex + 1}`}
          </p>
          <p className="text-xs text-base-content/60 capitalize">
            {currentGarment.type}
          </p>
        </div>
        {totalGarments > 1 && (
          <div className="text-xs text-base-content/50 px-3 py-1 bg-base-300 rounded-full">
            {totalGarments} items
          </div>
        )}
      </div>

      {/* Thumbnail Navigation (show if more than 1 garment) */}
      {totalGarments > 1 && (
        <div className="flex gap-2 overflow-x-auto pb-1">
          {garments.map((garment, idx) => (
            <button
              key={idx}
              onClick={() => setCurrentIndex(idx)}
              className={`flex-shrink-0 w-12 h-12 rounded-lg border-2 overflow-hidden transition ${
                idx === currentIndex
                  ? "border-accent shadow-md"
                  : "border-base-300 opacity-60 hover:opacity-100"
              }`}
              aria-label={`Go to garment ${idx + 1}`}
            >
              <img
                src={garment.imageUrl}
                alt={`Thumbnail ${idx + 1}`}
                className="w-full h-full object-cover"
              />
            </button>
          ))}
        </div>
      )}

      {/* Outfit Details Modal */}
      <OutfitDetailsModal
        isOpen={isOutfitDetailsOpen}
        onClose={() => setIsOutfitDetailsOpen(false)}
        outfitData={outfitDetails}
        isLoading={isLoadingOutfitDetails}
      />
    </div>
  );
};

export default EventGarmentCarousel;
