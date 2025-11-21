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
    <div className="flex flex-col flex-shrink-0">
      <div className="flex items-center justify-end mb-3 border-b border-gray-400/50 pb-2">
        <button
          onClick={onResetOutfit}
          className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-base-300 hover:bg-base-content/20 text-base-content text-sm font-medium transition-colors"
          title="Reset to base model"
        >
          <RotateCcwIcon className="h-4 w-4" />
          Reset
        </button>
      </div>
      <div className="space-y-3">
        {/* Generated outfit layers */}
        {outfitHistory.map((layer, index) => (
          <div
            key={layer.garment?.id || `base-${index}`}
            className="flex items-center justify-between rounded-lg border border-gray-200/80 bg-white/50 p-2"
          >
            <div className="flex items-center overflow-hidden">
              <span className="mr-3 flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-full bg-gray-200 text-xs font-bold text-gray-600">
                {index + 1}
              </span>
              {layer.garment && (
                <img
                  src={layer.garment.url}
                  alt={layer.garment.name}
                  className="mr-3 h-12 w-12 flex-shrink-0 rounded-md object-cover"
                />
              )}
              <span
                className="truncate font-semibold text-gray-800"
                title={layer.garment?.name}
              >
                {layer.garment ? layer.garment.name : "Base Model"}
              </span>
            </div>
            {index > 0 && (
              <button
                onClick={() => onRemoveGarment(index)}
                className="flex-shrink-0 rounded-md p-2 text-gray-500 transition hover:bg-red-50 hover:text-red-600"
                aria-label="Remove layer"
              >
                <Trash2Icon className="h-5 w-5" />
              </button>
            )}
          </div>
        ))}

        {/* Selected Outfit (not yet generated) - mutually exclusive with pending items */}
        {selectedOutfit && (
          <div
            key={`outfit-${selectedOutfit.id}`}
            className="relative flex items-center rounded-lg border-2 border-accent bg-accent/20 p-3"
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
                className="h-20 w-20 flex-shrink-0 rounded-md object-cover mr-3"
              />
            ) : (
              <div className="h-20 w-20 flex-shrink-0 rounded-md bg-accent/30 flex items-center justify-center mr-3">
                <span className="text-xs text-accent-content">Outfit</span>
              </div>
            )}

            {/* Text */}
            <span
              className="flex-1 font-semibold text-base-content truncate"
              title={selectedOutfit.name || "Outfit"}
            >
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
        {!selectedOutfit && limitedPendingGarments.length > 0 && (
          <div className="space-y-2">
            {limitedPendingGarments.map((item, index) => (
              <div
                key={`pending-${item.id}`}
                className="relative flex items-center rounded-lg border-2 border-accent bg-accent/10 p-3"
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
                    className="h-20 w-20 flex-shrink-0 rounded-md object-cover mr-3"
                  />
                ) : (
                  <div className="h-20 w-20 flex-shrink-0 rounded-md bg-accent/30 flex items-center justify-center mr-3">
                    <span className="text-xs text-accent-content">Item</span>
                  </div>
                )}

                {/* Text */}
                <span
                  className="flex-1 font-semibold text-base-content truncate"
                  title={item.categoryName || `Item #${item.id}`}
                >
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
        )}

        {/* Limit indicator for pending garments */}
        {!selectedOutfit && limitedPendingGarments.length > 0 && (
          <div className="text-center text-xs text-accent font-medium">
            {limitedPendingGarments.length} / {maxPendingGarments} items selected
          </div>
        )}

        {outfitHistory.length === 1 &&
          limitedPendingGarments.length === 0 &&
          !selectedOutfit && (
            <p className="pt-4 text-center text-sm text-gray-500">
              Your stacked items will appear here. Select up to {maxPendingGarments} items or an outfit
              from the wardrobe below.
            </p>
          )}
      </div>
    </div>
  );
};

export default OutfitStack;
