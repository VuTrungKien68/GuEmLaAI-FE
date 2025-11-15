"use client";

import React, { useState, useEffect } from "react";
import { GarmentItem } from "../types";
import {
  ChevronLeft,
  ChevronRight,
  Trash2,
  Image as ImageIcon,
} from "lucide-react";
import { getCachedPresignedUrl } from "@/app/lib/imageUtils";

interface ItemCarouselProps {
  items: GarmentItem[];
  onDeleteItem?: (itemId: number) => void;
}

const ItemCarousel: React.FC<ItemCarouselProps> = ({ items, onDeleteItem }) => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [presignedUrls, setPresignedUrls] = useState<Map<number, string>>(
    new Map()
  );
  const [imageLoadErrors, setImageLoadErrors] = useState<Set<number>>(
    new Set()
  );
  const [isLoadingImages, setIsLoadingImages] = useState(true);

  // Generate presigned URLs for all items on mount and when items change
  useEffect(() => {
    const generatePresignedUrls = async () => {
      setIsLoadingImages(true);
      setImageLoadErrors(new Set());
      const urls = new Map<number, string>();

      for (const item of items) {
        // If imageUrl already exists (runtime cache from modal), use it
        if (item.imageUrl) {
          urls.set(item.id, item.imageUrl);
        }
        // If imageFilename exists (stored in database), generate presigned URL
        else if (item.imageFilename) {
          const url = await getCachedPresignedUrl(item.imageFilename);
          urls.set(item.id, url);
        }
      }

      setPresignedUrls(urls);
      setIsLoadingImages(false);

      // Reset currentIndex if it's out of bounds after items change
      if (currentIndex >= items.length) {
        setCurrentIndex(Math.max(0, items.length - 1));
      }
    };

    if (items.length > 0) {
      generatePresignedUrls();
    } else {
      setIsLoadingImages(false);
      setCurrentIndex(0);
    }
  }, [items]);

  const goToPrevious = () => {
    setCurrentIndex((prev) => (prev === 0 ? items.length - 1 : prev - 1));
  };

  const goToNext = () => {
    setCurrentIndex((prev) => (prev === items.length - 1 ? 0 : prev + 1));
  };

  if (!items || items.length === 0) return null;

  const currentItem = items[currentIndex];

  // Guard against undefined currentItem
  if (!currentItem) return null;

  const imageUrl = presignedUrls.get(currentItem.id) || "";
  const hasError = imageLoadErrors.has(currentItem.id);
  const totalItems = items.length;

  return (
    <div className="space-y-3">
      {/* Carousel Display */}
      <div className="relative bg-base-200 rounded-lg p-2 flex items-center justify-center min-h-48">
        {isLoadingImages ? (
          <div className="flex items-center justify-center w-full">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-accent"></div>
          </div>
        ) : (
          <>
            {/* Left Arrow */}
            {totalItems > 1 && (
              <button
                onClick={goToPrevious}
                className="absolute left-2 top-1/2 -translate-y-1/2 bg-accent/80 hover:bg-accent text-accent-content rounded-full p-2 transition z-10"
                aria-label="Previous item"
              >
                <ChevronLeft size={20} />
              </button>
            )}

            {/* Image or Error State */}
            {!hasError && imageUrl ? (
              <img
                src={imageUrl}
                alt={`Item ${currentIndex + 1}`}
                className="max-h-56 max-w-full object-contain"
                onError={() => {
                  console.error("Failed to load image:", imageUrl);
                  setImageLoadErrors(
                    (prev) => new Set([...prev, currentItem.id])
                  );
                }}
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
            {totalItems > 1 && (
              <button
                onClick={goToNext}
                className="absolute right-2 top-1/2 -translate-y-1/2 bg-accent/80 hover:bg-accent text-accent-content rounded-full p-2 transition z-10"
                aria-label="Next item"
              >
                <ChevronRight size={20} />
              </button>
            )}

            {/* Delete Button */}
            {onDeleteItem && (
              <button
                onClick={() => onDeleteItem(currentItem.id)}
                className="absolute top-2 right-2 bg-red-500 hover:bg-red-600 text-white rounded-full p-2 transition"
                title="Delete item"
              >
                <Trash2 size={18} />
              </button>
            )}

            {/* Counter */}
            {totalItems > 1 && (
              <div className="absolute bottom-2 left-1/2 -translate-x-1/2 bg-base-content/80 text-base-content/20 px-2 py-1 rounded-full text-xs font-medium">
                {currentIndex + 1} / {totalItems}
              </div>
            )}
          </>
        )}
      </div>

      {/* Item Info */}
      <div className="flex items-center justify-between">
        <div className="flex-1">
          <p className="text-sm font-semibold text-base-content">
            {currentItem.categoryName || `Item #${currentItem.id}`}
          </p>
          <p className="text-xs text-base-content/60">Item</p>
        </div>
        {totalItems > 1 && (
          <div className="text-xs text-base-content/50 px-3 py-1 bg-base-300 rounded-full">
            {totalItems} items
          </div>
        )}
      </div>

      {/* Thumbnail Navigation (show if more than 1 item) */}
      {totalItems > 1 && (
        <div className="flex gap-2 overflow-x-auto pb-1">
          {items.map((item, idx) => {
            const thumbUrl = presignedUrls.get(item.id) || "";
            return (
              <button
                key={item.id}
                onClick={() => setCurrentIndex(idx)}
                className={`flex-shrink-0 w-12 h-12 rounded-lg border-2 overflow-hidden transition ${
                  idx === currentIndex
                    ? "border-accent shadow-md"
                    : "border-base-300 opacity-60 hover:opacity-100"
                }`}
                aria-label={`Go to item ${idx + 1}`}
              >
                {thumbUrl ? (
                  <img
                    src={thumbUrl}
                    alt={`Thumbnail ${idx + 1}`}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full bg-base-300 flex items-center justify-center">
                    <ImageIcon size={16} className="text-base-content/30" />
                  </div>
                )}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default ItemCarousel;
