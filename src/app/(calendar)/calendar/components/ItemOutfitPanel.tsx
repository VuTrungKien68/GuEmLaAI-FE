"use client";

import React, { useState, useEffect } from "react";
import { GarmentItem, Outfit } from "../types";
import ItemCarousel from "./ItemCarousel";
import { Plus, Trash2, Image as ImageIcon } from "lucide-react";
import { getCachedPresignedUrl } from "@/app/lib/imageUtils";

interface ItemOutfitPanelProps {
  items: GarmentItem[];
  outfit: Outfit | null;
  onDeleteItem?: (itemId: number) => void;
  onDeleteOutfit?: () => void;
  onAddItemOrOutfit?: () => void;
}

const ItemOutfitPanel: React.FC<ItemOutfitPanelProps> = ({
  items,
  outfit,
  onDeleteItem,
  onDeleteOutfit,
  onAddItemOrOutfit,
}) => {
  const [presignedUrl, setPresignedUrl] = useState<string>("");
  const [isLoadingImage, setIsLoadingImage] = useState(true);
  const [imageLoadError, setImageLoadError] = useState(false);

  // Generate presigned URL from imageFilename when outfit changes
  useEffect(() => {
    const generatePresignedUrl = async () => {
      if (!outfit) {
        setIsLoadingImage(false);
        return;
      }

      setIsLoadingImage(true);
      setImageLoadError(false);

      // If imageUrl already exists (runtime cache from modal), use it
      if (outfit.imageUrl) {
        setPresignedUrl(outfit.imageUrl);
        setIsLoadingImage(false);
      }
      // If imageFilename exists (stored in database), generate presigned URL
      else if (outfit.imageFilename) {
        const url = await getCachedPresignedUrl(outfit.imageFilename);
        setPresignedUrl(url);
        setIsLoadingImage(false);
      } else {
        setIsLoadingImage(false);
      }
    };

    generatePresignedUrl();
  }, [outfit]);

  const hasItems = items.length > 0;
  const hasOutfit = outfit !== null;
  const hasContent = hasItems || hasOutfit;

  return (
    <div className="bg-base-200 p-6 rounded-2xl shadow-sm border border-base-300 flex flex-col gap-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-bold text-base-content">Items & Outfit</h2>
        {onAddItemOrOutfit && (
          <button
            onClick={onAddItemOrOutfit}
            className="flex items-center gap-2 px-3 py-1 text-sm bg-accent hover:bg-accent/90 text-accent-content rounded-lg transition"
            title="Add item or outfit from database"
          >
            <Plus size={16} />
            <span>Add</span>
          </button>
        )}
      </div>

      {/* Content Layout */}
      <div
        className={`flex gap-4 ${
          hasItems && hasOutfit ? "flex-row" : "flex-col"
        }`}
      >
        {/* Items Section */}
        {hasItems && (
          <div className={`flex flex-col ${hasOutfit ? "flex-1" : ""}`}>
            <h3 className="text-lg font-semibold text-base-content mb-3">
              Item of Today
            </h3>
            <ItemCarousel items={items} onDeleteItem={onDeleteItem} />
          </div>
        )}

        {/* Divider - only show when both sections exist */}
        {hasItems && hasOutfit && <div className="w-px bg-base-300"></div>}

        {/* Outfit Section */}
        {hasOutfit && outfit && (
          <div className={`flex flex-col ${hasItems ? "flex-1" : ""}`}>
            <h3 className="text-lg font-semibold text-base-content mb-3">
              Outfit of Today
            </h3>
            <div className="flex flex-col">
              <div className="relative flex items-center justify-center">
                {isLoadingImage ? (
                  <div className="w-full h-48 flex items-center justify-center bg-base-300 rounded-lg">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-accent"></div>
                  </div>
                ) : imageLoadError || !presignedUrl ? (
                  <div className="w-full h-48 flex flex-col items-center justify-center bg-gradient-to-br from-base-300 to-base-200 rounded-lg border-2 border-dashed border-base-400">
                    <ImageIcon
                      size={40}
                      className="text-base-content/30 mb-2"
                    />
                    <p className="text-base-content/50 text-sm font-medium">
                      Image not available
                    </p>
                    <p className="text-base-content/40 text-xs mt-1">
                      File may have been deleted from storage
                    </p>
                  </div>
                ) : (
                  <img
                    src={presignedUrl}
                    alt="Outfit"
                    className="max-h-64 max-w-full object-contain rounded-lg"
                    onError={() => {
                      setImageLoadError(true);
                      console.error(
                        "Failed to load outfit image:",
                        presignedUrl
                      );
                    }}
                  />
                )}
                {onDeleteOutfit && (
                  <button
                    onClick={onDeleteOutfit}
                    className="absolute top-2 right-2 bg-red-500 hover:bg-red-600 text-white rounded-full p-2 transition"
                    title="Delete outfit"
                  >
                    <Trash2 size={18} />
                  </button>
                )}
              </div>
              {/* Outfit Name Display */}
              <div className="mt-3">
                <p className="text-sm font-semibold text-base-content bg-base-300 py-2 px-3 rounded-lg inline-block">
                  {outfit.name || `Outfit #${outfit.id}`}
                </p>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default ItemOutfitPanel;
