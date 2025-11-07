"use client";

import { useState, useEffect } from "react";
import { Clock } from "lucide-react";
import { HistoryBoard } from "../../../types";

interface HistoryBoardCardProps {
  historyBoard: HistoryBoard;
  onClick: () => void;
  getTimeAgo: (dateString: string) => string;
}

const HistoryBoardCard: React.FC<HistoryBoardCardProps> = ({
  historyBoard,
  onClick,
  getTimeAgo,
}) => {
  const [imageLoaded, setImageLoaded] = useState(false);
  const [imageError, setImageError] = useState(false);

  useEffect(() => {
    if (historyBoard.imageUrl) {
      // Preload the image
      const img = new Image();
      img.src = historyBoard.imageUrl;
      img.onload = () => {
        console.log("✅ History image loaded:", historyBoard.id);
        setImageLoaded(true);
      };
      img.onerror = () => {
        console.error("❌ History image failed to load:", historyBoard.id);
        setImageError(true);
        setImageLoaded(true);
      };
    } else {
      setImageLoaded(true);
    }
  }, [historyBoard.imageUrl, historyBoard.id]);

  // Check if board is expired
  const isExpired = new Date(historyBoard.expiredAt) < new Date();

  return (
    <div className="group cursor-pointer" onClick={onClick}>
      {/* History Board Image */}
      <div className="relative aspect-square rounded-2xl overflow-hidden bg-base-200 mb-3 group-hover:shadow-lg transition-shadow border border-base-300">
        {!imageLoaded && historyBoard.imageUrl && (
          // Skeleton loading animation
          <div className="skeleton w-full h-full"></div>
        )}

        {imageLoaded && (
          <>
            {historyBoard.imageUrl && !imageError ? (
              // History image as background
              <div
                className="w-full h-full"
                style={{
                  backgroundImage: `url(${historyBoard.imageUrl})`,
                  backgroundSize: "cover",
                  backgroundPosition: "center",
                  backgroundRepeat: "no-repeat",
                }}
              />
            ) : (
              // Fallback when no image
              <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-accent/20 to-error/20">
                <Clock size={48} className="text-base-content/30" />
              </div>
            )}

            {/* Expired Overlay */}
            {isExpired && (
              <div className="absolute inset-0 bg-black bg-opacity-60 flex items-center justify-center">
                <div className="text-base-content text-center">
                  <Clock size={32} className="mx-auto mb-2" />
                  <p className="text-sm font-semibold">Expired</p>
                </div>
              </div>
            )}

            {/* Hover overlay */}
            <div className="absolute inset-0 bg-black opacity-0 group-hover:opacity-20 transition-opacity duration-200"></div>
          </>
        )}
      </div>

      {/* History Board Info */}
      <div>
        <h3 className="text-base font-semibold text-base-content mb-0.5 group-hover:underline">
          History
        </h3>
        <div className="flex items-center space-x-2 text-sm text-base-content/60">
          <Clock size={14} />
          <span>{getTimeAgo(historyBoard.createdAt)}</span>
        </div>
        {isExpired ? (
          <p className="text-xs text-error mt-1">
            Expired {getTimeAgo(historyBoard.expiredAt)}
          </p>
        ) : (
          <p className="text-xs text-success mt-1">
            Expires {getTimeAgo(historyBoard.expiredAt)}
          </p>
        )}
      </div>
    </div>
  );
};

export default HistoryBoardCard;
