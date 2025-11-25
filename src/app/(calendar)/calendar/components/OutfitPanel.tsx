"use client";

import React, { useState, useEffect } from "react";
import { Outfit } from "../types";
import { Trash2, Image as ImageIcon } from "lucide-react";
import { getCachedPresignedUrl } from "@/app/lib/imageUtils";

interface OutfitPanelProps {
  outfit: Outfit | null;
  onDeleteOutfit?: () => void;
  onAddOutfit?: () => void;
}

const OutfitPanel: React.FC<OutfitPanelProps> = ({
  outfit,
  onDeleteOutfit,
  onAddOutfit,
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

      console.log("🎯 OutfitPanel - Loading outfit:", {
        id: outfit.id,
        name: outfit.name,
        hasImageFilename: !!outfit.imageFilename,
        hasImageUrl: !!outfit.imageUrl,
        imageFilename: outfit.imageFilename,
      });

      // Priority 1: If imageFilename exists (stored in database), generate fresh presigned URL
      if (outfit.imageFilename) {
        console.log(
          "📝 Generating fresh presigned URL from filename:",
          outfit.imageFilename
        );
        const url = await getCachedPresignedUrl(outfit.imageFilename);
        console.log("✅ Generated presigned URL:", url);
        setPresignedUrl(url);
        setIsLoadingImage(false);
      }
      // Priority 2: If only imageUrl exists (fallback for old data), use it directly
      else if (outfit.imageUrl) {
        console.log(
          "⚠️ Using cached imageUrl (no filename available):",
          outfit.imageUrl
        );
        setPresignedUrl(outfit.imageUrl);
        setIsLoadingImage(false);
      } else {
        console.log("❌ No image data available for outfit");
        setIsLoadingImage(false);
      }
    };

    generatePresignedUrl();
  }, [outfit]);

  if (!outfit) {
    return null; // Don't render if no outfit
  }

  return (
    <div className="bg-base-200 p-6 rounded-2xl shadow-sm border border-base-300 relative">
      <h2 className="text-xl font-bold mb-4 text-base-content">
        {outfit.name || `Outfit #${outfit.id}`}
        <p className="text-sm font-semibold text-base-content bg-base-300 py-2 px-3 rounded-lg inline-block"></p>
      </h2>
      <div className="relative">
        {isLoadingImage ? (
          <div className="w-full min-h-64 flex items-center justify-center bg-base-300 rounded-lg">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-accent"></div>
          </div>
        ) : imageLoadError || !presignedUrl ? (
          <div className="w-full min-h-64 flex flex-col items-center justify-center bg-gradient-to-br from-base-300 to-base-200 rounded-lg border-2 border-dashed border-base-400">
            <ImageIcon size={48} className="text-base-content/30 mb-2" />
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
            className="w-full max-h-96 object-contain rounded-lg"
            onError={() => {
              setImageLoadError(true);
              console.error("Failed to load outfit image:", presignedUrl);
            }}
          />
        )}
        {onDeleteOutfit && (
          <button
            onClick={onDeleteOutfit}
            className="absolute top-4 right-4 bg-red-500 hover:bg-red-600 text-white rounded-full p-2 transition"
            title="Delete outfit"
          >
            <Trash2 size={20} />
          </button>
        )}
      </div>

      {/* Outfit Name Display */}
      <div className="mt-4"></div>
    </div>
  );
};

export default OutfitPanel;
