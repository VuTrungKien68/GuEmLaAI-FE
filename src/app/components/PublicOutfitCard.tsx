"use client";

import React from "react";
import { ExternalLink, Heart, ShoppingBag } from "lucide-react";
import { PublicOutfitResponse } from "@/app/types/publicCollection";

interface PublicOutfitCardProps {
  outfit: PublicOutfitResponse;
  onViewDetails: (id: number) => void;
  onSaveToWardrobe: (id: number) => void;
  isSaving?: boolean;
}

export const PublicOutfitCard: React.FC<PublicOutfitCardProps> = ({
  outfit,
  onViewDetails,
  onSaveToWardrobe,
  isSaving = false,
}) => {
  return (
    <div className="group relative bg-base-200 rounded-2xl overflow-hidden shadow-lg hover:shadow-2xl transition-all duration-300 border border-base-300">
      {/* Image */}
      <div
        className="relative h-80 overflow-hidden cursor-pointer"
        onClick={() => onViewDetails(outfit.id)}
      >
        <img
          src={outfit.imageUrl}
          alt={outfit.name}
          className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />

        {/* Seasons Badge */}
        {outfit.seasons && outfit.seasons.length > 0 && (
          <div className="absolute top-4 right-4 flex flex-wrap gap-2">
            {outfit.seasons.slice(0, 2).map((season) => (
              <span
                key={season}
                className="px-3 py-1 bg-accent/90 text-accent-content text-xs font-semibold rounded-full backdrop-blur-sm"
              >
                {season}
              </span>
            ))}
            {outfit.seasons.length > 2 && (
              <span className="px-3 py-1 bg-accent/90 text-accent-content text-xs font-semibold rounded-full backdrop-blur-sm">
                +{outfit.seasons.length - 2}
              </span>
            )}
          </div>
        )}

        {/* View Details Overlay */}
        <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-300">
          <button
            className="btn btn-primary btn-lg gap-2"
            onClick={(e) => {
              e.stopPropagation();
              onViewDetails(outfit.id);
            }}
          >
            <ExternalLink className="w-5 h-5" />
            View Details
          </button>
        </div>
      </div>

      {/* Content */}
      <div className="p-6">
        <h3 className="text-xl font-bold text-base-content mb-2 line-clamp-1">
          {outfit.name}
        </h3>
        
        {outfit.description && (
          <p className="text-base-content/70 text-sm mb-4 line-clamp-2">
            {outfit.description}
          </p>
        )}

        {/* Action Button */}
        <button
          onClick={() => onSaveToWardrobe(outfit.id)}
          disabled={isSaving}
          className="btn btn-accent w-full gap-2"
        >
          {isSaving ? (
            <>
              <span className="loading loading-spinner loading-sm"></span>
              Saving...
            </>
          ) : (
            <>
              <Heart className="w-5 h-5" />
              Save to Wardrobe
            </>
          )}
        </button>
      </div>
    </div>
  );
};