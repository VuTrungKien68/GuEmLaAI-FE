"use client";

import { useState, useEffect } from "react";
import { Pencil } from "lucide-react";
import { Board } from "../../../types";

interface BoardCardProps {
  board: Board;
  onClick: () => void;
  onEdit: () => void;
  getTimeAgo: (dateString: string) => string;
}

const BoardCard: React.FC<BoardCardProps> = ({
  board,
  onClick,
  onEdit,
  getTimeAgo,
}) => {
  const [imageLoaded, setImageLoaded] = useState(false);
  const [imageError, setImageError] = useState(false);

  useEffect(() => {
    if (board.coverImageUrl) {
      // Preload the image
      const img = new Image();
      img.src = board.coverImageUrl;
      img.onload = () => {
        console.log("✅ Image loaded:", board.title);
        setImageLoaded(true);
      };
      img.onerror = () => {
        console.error("❌ Image failed to load:", board.title);
        setImageError(true);
        setImageLoaded(true); // Stop showing skeleton
      };
    } else {
      setImageLoaded(true); // No image to load
    }
  }, [board.coverImageUrl, board.title]);

  return (
    <div className="group cursor-pointer">
      {/* Board Image Grid */}
      <div
        className="relative aspect-square rounded-2xl overflow-hidden bg-base-200 mb-3 group-hover:shadow-lg transition-shadow border border-base-300"
        onClick={onClick}
      >
        {!imageLoaded && board.coverImageUrl && (
          // Skeleton loading animation
          <div className="skeleton w-full h-full"></div>
        )}

        {imageLoaded && (
          <>
            {board.coverImageUrl && !imageError ? (
              // Cover image as background
              <div
                className="w-full h-full"
                style={{
                  backgroundImage: `url(${board.coverImageUrl})`,
                  backgroundSize: "cover",
                  backgroundPosition: "center",
                  backgroundRepeat: "no-repeat",
                }}
              />
            ) : (
              // Default grid layout when no cover image or error
              <div className="grid grid-cols-2 gap-0.5 h-full w-full">
                {[0, 1, 2, 3].map((idx) => (
                  <div key={idx} className="bg-base-300" />
                ))}
              </div>
            )}
            {/* Hover overlay */}
            <div className="absolute inset-0 bg-black opacity-0 group-hover:opacity-20 transition-opacity duration-200"></div>

            {/* Edit Button - Shows on hover */}
            <button
              onClick={(e) => {
                e.stopPropagation();
                onEdit();
              }}
              className="absolute bottom-3 right-3 bg-base-100 hover:bg-base-200 text-base-content p-3 rounded-full shadow-lg opacity-0 group-hover:opacity-100 transition-all duration-200 transform hover:scale-110 z-10 border border-base-300"
              aria-label="Edit board"
            >
              <Pencil size={18} />
            </button>
          </>
        )}
      </div>

      {/* Board Info */}
      <div>
        <h3 className="text-base font-semibold text-base-content mb-0.5 group-hover:underline">
          {board.title}
        </h3>
        <p className="text-sm text-base-content/60">
          0 Pins · {getTimeAgo(board.createdAt)}
        </p>
        {board.description && (
          <p className="text-xs text-base-content/50 mt-1 line-clamp-2">
            {board.description}
          </p>
        )}
      </div>
    </div>
  );
};

export default BoardCard;
