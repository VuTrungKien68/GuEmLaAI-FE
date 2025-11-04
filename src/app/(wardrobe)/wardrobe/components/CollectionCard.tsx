"use client";

import { useState, useEffect } from "react";
import { Pencil, Layers } from "lucide-react";
import { Collection } from "../../../types";

interface CollectionCardProps {
  collection: Collection;
  onClick: () => void;
  onEdit: () => void;
  getTimeAgo: (dateString: string) => string;
}

const CollectionCard: React.FC<CollectionCardProps> = ({
  collection,
  onClick,
  onEdit,
  getTimeAgo,
}) => {
  const [imageLoaded, setImageLoaded] = useState(false);
  const [imageError, setImageError] = useState(false);

  useEffect(() => {
    if (collection.imageCoverUrl) {
      // Preload the image
      const img = new Image();
      img.src = collection.imageCoverUrl;
      img.onload = () => {
        console.log("✅ Collection image loaded:", collection.name);
        setImageLoaded(true);
      };
      img.onerror = () => {
        console.error("❌ Collection image failed to load:", collection.name);
        setImageError(true);
        setImageLoaded(true); // Stop showing skeleton
      };
    } else {
      setImageLoaded(true); // No image to load
    }
  }, [collection.imageCoverUrl, collection.name]);

  return (
    <div className="group cursor-pointer">
      {/* Collection Cover Image */}
      <div
        className="relative aspect-square rounded-2xl overflow-hidden bg-gradient-to-br from-purple-100 to-pink-100 mb-3 group-hover:shadow-lg transition-shadow"
        onClick={onClick}
      >
        {!imageLoaded && collection.imageCoverUrl && (
          // Skeleton loading animation
          <div className="skeleton w-full h-full"></div>
        )}

        {imageLoaded && (
          <>
            {collection.imageCoverUrl && !imageError ? (
              // Cover image
              <div
                className="w-full h-full"
                style={{
                  backgroundImage: `url(${collection.imageCoverUrl})`,
                  backgroundSize: "cover",
                  backgroundPosition: "center",
                  backgroundRepeat: "no-repeat",
                }}
              />
            ) : (
              // Default placeholder when no cover image or error
              <div className="flex items-center justify-center h-full w-full bg-gradient-to-br from-purple-200 to-pink-200">
                <Layers size={48} className="text-white opacity-50" />
              </div>
            )}
            {/* Hover overlay */}
            <div className="absolute inset-0 bg-black opacity-0 group-hover:opacity-20 transition-opacity duration-200"></div>

            {/* Outfit count badge - Top left */}
            <div className="absolute top-3 left-3 bg-white/90 backdrop-blur-sm text-purple-700 px-3 py-1.5 rounded-full shadow-md flex items-center gap-1.5">
              <Layers size={14} />
              <span className="text-xs font-semibold">
                {collection.outfitCount} {collection.outfitCount === 1 ? "outfit" : "outfits"}
              </span>
            </div>

            {/* Public/Private badge - Top right */}
            {collection.isPublic && (
              <div className="absolute top-3 right-3 bg-blue-500/90 backdrop-blur-sm text-white px-2.5 py-1 rounded-full shadow-md">
                <span className="text-xs font-semibold">Public</span>
              </div>
            )}

            {/* Edit Button - Shows on hover */}
            <button
              onClick={(e) => {
                e.stopPropagation();
                onEdit();
              }}
              className="absolute bottom-3 right-3 bg-white hover:bg-gray-100 text-gray-800 p-3 rounded-full shadow-lg opacity-0 group-hover:opacity-100 transition-all duration-200 transform hover:scale-110 z-10"
              aria-label="Edit collection"
            >
              <Pencil size={18} />
            </button>
          </>
        )}
      </div>

      {/* Collection Info */}
      <div>
        <h3 className="text-base font-semibold text-gray-900 mb-0.5 group-hover:underline truncate">
          {collection.name}
        </h3>
        <p className="text-sm text-gray-600">
          Updated {getTimeAgo(collection.updatedAt)}
        </p>
        {collection.description && (
          <p className="text-xs text-gray-500 mt-1 line-clamp-2">
            {collection.description}
          </p>
        )}
      </div>
    </div>
  );
};

export default CollectionCard;
