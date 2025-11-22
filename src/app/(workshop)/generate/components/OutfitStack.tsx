"use client";

import React from "react";
import { OutfitLayer } from "./types";
import { Trash2Icon, RotateCcwIcon } from "./icons";
import { Item, Outfit } from "../../../types";

interface OutfitStackProps {
  outfitHistory: OutfitLayer[];
  onRemoveGarment: (index: number) => void;
  onResetOutfit: () => void;
  pendingGarments?: Item[];
  selectedOutfit?: Outfit | null;
  onRemovePendingGarment?: (itemId: number) => void;
  onRemoveOutfit?: () => void;
}

const OutfitStack: React.FC<OutfitStackProps> = ({
  outfitHistory,
  onRemoveGarment,
  onResetOutfit,
  pendingGarments = [],
  selectedOutfit = null,
  onRemovePendingGarment,
  onRemoveOutfit,
}) => {
  // Limit pending garments to maximum 2 items
  const maxPendingGarments = 2;
  const limitedPendingGarments = pendingGarments.slice(0, maxPendingGarments);
  const canAddMoreGarments = pendingGarments.length < maxPendingGarments && !selectedOutfit;

  return (
    <div className="flex flex-col flex-shrink-0 gap-3">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold text-base-content">Outfit Stack</h3>
        <button
          onClick={onResetOutfit}
          className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-base-300 hover:bg-base-content/20 text-base-content text-sm font-medium transition-colors"
          title="Reset to base model"
        >
          <RotateCcwIcon className="h-4 w-4" />
          Reset
        </button>
      </div>

      {/* Horizontal scrolling container */}
      <div className="flex items-center gap-3 overflow-x-auto pb-2 scrollbar-hide">
        {/* Generated outfit layers */}
        {outfitHistory.map((layer, index) => (
          <div
            key={layer.garment?.id || `base-${index}`}
            className="flex-shrink-0 w-32 h-40 flex flex-col items-center justify-center gap-2 rounded-lg border-2 border-base-300 bg-white/50 p-3 transition-all hover:shadow-md"
          >
            {layer.garment && (
              <img
                src={layer.garment.url}
                alt={layer.garment.name}
                className="h-20 w-20 rounded-md object-cover"
              />
            )}
            <div className="flex flex-col items-center gap-1 w-full">
              <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-gray-300 text-xs font-bold text-gray-700">
                {index + 1}
              </span>
              <span className="truncate text-xs font-semibold text-gray-800 text-center w-full px-1" title={layer.garment?.name}>
                {layer.garment ? layer.garment.name : "Base"}
              </span>
            </div>
            {index > 0 && (
              <button
                onClick={() => onRemoveGarment(index)}
                className="absolute top-2 right-2 rounded-full p-1 text-gray-400 transition hover:bg-red-50 hover:text-red-600"
                aria-label="Remove layer"
              >
                <Trash2Icon className="h-4 w-4" />
              </button>
            )}
          </div>
        ))}

        {/* Selected Outfit (not yet generated) */}
        {selectedOutfit && (
          <div
            key={`outfit-${selectedOutfit.id}`}
            className="flex-shrink-0 w-32 h-40 relative flex flex-col items-center justify-center gap-2 rounded-lg border-2 border-accent bg-accent/20 p-3 transition-all hover:shadow-md"
          >
            {/* Badge */}
            <span className="absolute -top-2 -left-2 flex h-6 w-6 items-center justify-center rounded-full bg-accent text-accent-content text-xs font-bold">
              {outfitHistory.length}
            </span>

            {/* Image */}
            {selectedOutfit.imageUrl ? (
              <img
                src={selectedOutfit.imageUrl}
                alt={selectedOutfit.name || "Outfit"}
                className="h-20 w-20 rounded-md object-cover"
              />
            ) : (
              <div className="h-20 w-20 rounded-md bg-accent/30 flex items-center justify-center">
                <span className="text-xs text-accent-content">Outfit</span>
              </div>
            )}

            {/* Text */}
            <span className="truncate text-xs font-semibold text-base-content text-center w-full px-1" title={selectedOutfit.name || "Outfit"}>
              {selectedOutfit.name || "Outfit"}
            </span>

            {/* Delete button */}
            {onRemoveOutfit && (
              <button
                onClick={onRemoveOutfit}
                className="absolute -top-2 -right-2 rounded-full p-1 bg-red-100 text-gray-500 transition hover:bg-red-200 hover:text-red-600"
                aria-label="Remove outfit"
              >
                <Trash2Icon className="h-4 w-4" />
              </button>
            )}
          </div>
        )}

        {/* Pending garments (not yet generated) - only shown if no outfit selected, max 2 items */}
        {!selectedOutfit && limitedPendingGarments.map((item, index) => (
          <div
            key={`pending-${item.id}`}
            className="flex-shrink-0 w-32 h-40 relative flex flex-col items-center justify-center gap-2 rounded-lg border-2 border-accent bg-accent/10 p-3 transition-all hover:shadow-md"
          >
            {/* Badge - showing pending index */}
            <span className="absolute -top-2 -left-2 flex h-6 w-6 items-center justify-center rounded-full bg-accent text-accent-content text-xs font-bold">
              {outfitHistory.length + index + 1}
            </span>

            {/* Image */}
            {item.imageUrl ? (
              <img
                src={item.imageUrl}
                alt={item.categoryName || "Item"}
                className="h-20 w-20 rounded-md object-cover"
              />
            ) : (
              <div className="h-20 w-20 rounded-md bg-accent/30 flex items-center justify-center">
                <span className="text-xs text-accent-content">Item</span>
              </div>
            )}

            {/* Text */}
            <span className="truncate text-xs font-semibold text-base-content text-center w-full px-1" title={item.categoryName || `Item #${item.id}`}>
              {item.categoryName || `Item #${item.id}`}
            </span>

            {/* Delete button */}
            {onRemovePendingGarment && (
              <button
                onClick={() => onRemovePendingGarment(item.id)}
                className="absolute -top-2 -right-2 rounded-full p-1 bg-red-100 text-gray-500 transition hover:bg-red-200 hover:text-red-600"
                aria-label="Remove pending item"
              >
                <Trash2Icon className="h-4 w-4" />
              </button>
            )}
          </div>
        ))}
      </div>

      {/* Limit indicator for pending garments */}
      {!selectedOutfit && limitedPendingGarments.length > 0 && (
        <div className="text-center text-xs text-accent font-medium">
          {limitedPendingGarments.length} / {maxPendingGarments} items selected
        </div>
      )}

      {outfitHistory.length === 1 &&
        limitedPendingGarments.length === 0 &&
        !selectedOutfit && (
          <p className="text-center text-sm text-gray-500">
            Select up to {maxPendingGarments} items or an outfit
          </p>
        )}
    </div>
  );
};

export default OutfitStack;
