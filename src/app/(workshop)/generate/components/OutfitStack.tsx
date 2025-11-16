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
      <div className="space-y-2">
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
            className="flex items-center justify-between rounded-lg border-2 border-accent bg-accent/20 p-2"
          >
            <div className="flex items-center overflow-hidden">
              <span className="mr-3 flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-full bg-accent text-accent-content text-xs font-bold">
                {outfitHistory.length}
              </span>
              {selectedOutfit.imageUrl && (
                <img
                  src={selectedOutfit.imageUrl}
                  alt={selectedOutfit.name || "Outfit"}
                  className="mr-3 h-12 w-12 flex-shrink-0 rounded-md object-cover"
                />
              )}
              <span
                className="truncate font-semibold text-base-content"
                title={selectedOutfit.name || "Outfit"}
              >
                {selectedOutfit.name || "Outfit"}
              </span>
            </div>
            {onRemoveOutfit && (
              <button
                onClick={onRemoveOutfit}
                className="flex-shrink-0 rounded-md p-2 text-gray-500 transition hover:bg-red-50 hover:text-red-600"
                aria-label="Remove outfit"
              >
                <Trash2Icon className="h-5 w-5" />
              </button>
            )}
          </div>
        )}

        {/* Pending garments (not yet generated) - only shown if no outfit selected */}
        {!selectedOutfit &&
          pendingGarments.map((item, index) => (
            <div
              key={`pending-${item.id}`}
              className="flex items-center justify-between rounded-lg border border-accent/50 bg-accent/10 p-2"
            >
              <div className="flex items-center overflow-hidden">
                <span className="mr-3 flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-full bg-accent text-accent-content text-xs font-bold">
                  {outfitHistory.length + index}
                </span>
                {item.imageUrl && (
                  <img
                    src={item.imageUrl}
                    alt={item.categoryName || "Item"}
                    className="mr-3 h-12 w-12 flex-shrink-0 rounded-md object-cover"
                  />
                )}
                <span
                  className="truncate font-semibold text-base-content"
                  title={item.categoryName || `Item #${item.id}`}
                >
                  {item.categoryName || `Item #${item.id}`}
                </span>
              </div>
              {onRemovePendingGarment && (
                <button
                  onClick={() => onRemovePendingGarment(item.id)}
                  className="flex-shrink-0 rounded-md p-2 text-gray-500 transition hover:bg-red-50 hover:text-red-600"
                  aria-label="Remove pending item"
                >
                  <Trash2Icon className="h-5 w-5" />
                </button>
              )}
            </div>
          ))}

        {outfitHistory.length === 1 &&
          pendingGarments.length === 0 &&
          !selectedOutfit && (
            <p className="pt-4 text-center text-sm text-gray-500">
              Your stacked items will appear here. Select items or an outfit
              from the wardrobe below.
            </p>
          )}
      </div>
    </div>
  );
};

export default OutfitStack;
