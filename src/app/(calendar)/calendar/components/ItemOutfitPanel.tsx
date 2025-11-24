"use client";

import React, { useState, useEffect } from "react";
import { GarmentItem, Outfit, OutfitDetailsData } from "../types";
import ItemCarousel from "./ItemCarousel";
import OutfitDetailsModal from "./OutfitDetailsModal";
import { Plus, Trash2, Image as ImageIcon } from "lucide-react";
import { getCachedPresignedUrl } from "@/app/lib/imageUtils";
import { getAssociatedItemsFromOutfit } from "@/app/lib/api/calendar";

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
  const [isOutfitDetailsOpen, setIsOutfitDetailsOpen] = useState(false);
  const [outfitDetails, setOutfitDetails] = useState<OutfitDetailsData | null>(null);
  const [isLoadingOutfitDetails, setIsLoadingOutfitDetails] = useState(false);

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

  const handleOutfitImageClick = async () => {
    // Debug: Log the outfit object to see what data is stored
    console.group("🎯 Outfit Data Debug");
    console.log("Full outfit object:", outfit);
    console.log("Outfit ID:", outfit?.id);
    console.log("Outfit Name:", outfit?.name);
    console.log("Outfit Image URL:", outfit?.imageUrl);
    console.log("Outfit Image Filename:", outfit?.imageFilename);
    console.groupEnd();

    if (!outfit || !outfit.id) {
      console.error("❌ Outfit or outfit.id is missing!");
      alert("Error: Outfit data is incomplete. Please try again.");
      return;
    }

    try {
      setIsLoadingOutfitDetails(true);
      console.log(`📡 Calling API with outfitId: ${outfit.id}`);
      const response = await getAssociatedItemsFromOutfit(outfit.id);
      setOutfitDetails(response.data);
      setIsOutfitDetailsOpen(true);
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : "Failed to fetch outfit details";
      console.error("Failed to fetch outfit details:", error);
      
      // Show user-friendly error message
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
              <div
                className="relative flex items-center justify-center cursor-pointer group"
                onClick={handleOutfitImageClick}
              >
                {isLoadingImage ? (
                  <div className="w-full h-48 flex items-center justify-center bg-base-300 rounded-lg">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-accent"></div>
                  </div>
                ) : imageLoadError || !presignedUrl ? (
                  <div className="w-full h-48 flex flex-col items-center justify-center bg-gradient-to-br from-base-300 to-base-200 rounded-lg border-2 border-dashed border-base-400 group-hover:border-accent transition">
                    <ImageIcon
                      size={40}
                      className="text-base-content/30 mb-2 group-hover:text-accent/60 transition"
                    />
                    <p className="text-base-content/50 text-sm font-medium">
                      Image not available
                    </p>
                    <p className="text-base-content/40 text-xs mt-1">
                      File may have been deleted from storage
                    </p>
                  </div>
                ) : (
                  <>
                    <img
                      src={presignedUrl}
                      alt="Outfit"
                      className="max-h-64 max-w-full object-contain rounded-lg group-hover:opacity-90 transition"
                      onError={() => {
                        setImageLoadError(true);
                        console.error(
                          "Failed to load outfit image:",
                          presignedUrl
                        );
                      }}
                    />
                    {/* Overlay hint on hover */}
                    <div className="absolute inset-0 bg-black/0 group-hover:bg-black/10 rounded-lg transition flex items-center justify-center">
                      <div className="opacity-0 group-hover:opacity-100 transition">
                        <svg
                          xmlns="http://www.w3.org/2000/svg"
                          className="h-8 w-8 text-white"
                          fill="currentColor"
                          viewBox="0 0 24 24"
                        >
                          <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 18c-4.42 0-8-3.58-8-8s3.58-8 8-8 8 3.58 8 8-3.58 8-8 8zm3.5-9c.83 0 1.5-.67 1.5-1.5S16.33 8 15.5 8 14 8.67 14 9.5s.67 1.5 1.5 1.5zm-7 0c.83 0 1.5-.67 1.5-1.5S9.33 8 8.5 8 7 8.67 7 9.5 7.67 11 8.5 11zm3.5 6.5c2.33 0 4.31-1.46 5.11-3.5H6.89c.8 2.04 2.78 3.5 5.11 3.5z" />
                        </svg>
                      </div>
                    </div>
                  </>
                )}
                {onDeleteOutfit && (
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      onDeleteOutfit();
                    }}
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

export default ItemOutfitPanel;
