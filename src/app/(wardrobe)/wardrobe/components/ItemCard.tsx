"use client";

import { useState, useEffect } from "react";
import { Heart, Star } from "lucide-react";
import { Item } from "../../../types";
import { getProxiedImageUrl } from "../../../lib/api/config";

interface ItemCardProps {
  item: Item;
  onClick: () => void;
  onToggleFavorite?: (itemId: number) => void;
  getTimeAgo: (dateString: string) => string;
}

const ItemCard: React.FC<ItemCardProps> = ({
  item,
  onClick,
  onToggleFavorite,
  getTimeAgo,
}) => {
  const [imageLoaded, setImageLoaded] = useState(false);
  const [imageError, setImageError] = useState(false);

  useEffect(() => {
    if (item.imageUrl) {
      // Preload the image using proxied URL
      const img = new Image();
      img.src = getProxiedImageUrl(item.imageUrl);
      img.onload = () => {
        setImageLoaded(true);
      };
      img.onerror = () => {
        setImageError(true);
        setImageLoaded(true);
      };
    } else {
      setImageLoaded(true);
    }
  }, [item.imageUrl]);

  return (
    <div className="group cursor-pointer">
      {/* Item Image */}
      <div
        className="relative aspect-square rounded-2xl overflow-hidden bg-gray-200 mb-3 group-hover:shadow-lg transition-shadow"
        onClick={onClick}
      >
        {!imageLoaded && item.imageUrl && (
          // Skeleton loading animation
          <div className="skeleton w-full h-full"></div>
        )}

        {imageLoaded && (
          <>
            {item.imageUrl && !imageError ? (
              // Item image as background
              <div
                className="w-full h-full"
                style={{
                  backgroundImage: `url(${getProxiedImageUrl(item.imageUrl)})`,
                  backgroundSize: "cover",
                  backgroundPosition: "center",
                  backgroundRepeat: "no-repeat",
                }}
              />
            ) : (
              // Placeholder when no image or error
              <div className="w-full h-full bg-gray-300 flex items-center justify-center">
                <span className="text-gray-500 text-sm">No Image</span>
              </div>
            )}

            {/* Hover overlay */}
            <div className="absolute inset-0 bg-black opacity-0 group-hover:opacity-20 transition-opacity duration-200"></div>

            {/* Favorite Icon - Shows on hover or if favorited */}
            {onToggleFavorite && (
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onToggleFavorite(item.id);
                }}
                className={`absolute top-3 right-3 p-2 rounded-full shadow-lg transition-all duration-200 transform hover:scale-110 z-10 ${
                  item.isFavorite
                    ? "bg-red-500 text-white opacity-100"
                    : "bg-white text-gray-600 opacity-0 group-hover:opacity-100"
                }`}
                aria-label="Toggle favorite"
              >
                <Heart
                  size={16}
                  className={item.isFavorite ? "fill-current" : ""}
                />
              </button>
            )}

            {/* Public Badge */}
            {item.isPublic && (
              <div className="absolute top-3 left-3 bg-blue-500 text-white px-2 py-1 rounded-full text-xs font-medium">
                Public
              </div>
            )}
          </>
        )}
      </div>

      {/* Item Info */}
      <div>
        <h3 className="text-base font-semibold text-gray-900 mb-0.5 group-hover:underline line-clamp-1">
          {item.categoryName}
        </h3>
        <div className="flex items-center justify-between text-sm text-gray-600">
          <span>{getTimeAgo(item.createdAt)}</span>
          {item.itemSizes.length > 0 && (
            <span className="text-xs bg-gray-100 px-2 py-0.5 rounded-full">
              {item.itemSizes[0].size}
            </span>
          )}
        </div>
        {item.comment && (
          <p className="text-xs text-gray-500 mt-1 line-clamp-2">
            {item.comment}
          </p>
        )}
      </div>
    </div>
  );
};

export default ItemCard;
