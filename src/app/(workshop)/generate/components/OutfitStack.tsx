"use client";

import React from "react";
import { OutfitLayer } from "./types";
import { Trash2Icon } from "./icons";

interface OutfitStackProps {
  outfitHistory: OutfitLayer[];
  onRemoveLastGarment: () => void;
}

const OutfitStack: React.FC<OutfitStackProps> = ({
  outfitHistory,
  onRemoveLastGarment,
}) => {
  return (
    <div className="flex flex-col">
      <h2 className="mb-3 border-b border-gray-400/50 pb-2 font-serif text-xl tracking-wider text-gray-800">
        Outfit Stack
      </h2>
      <div className="space-y-2">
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
            {index > 0 && index === outfitHistory.length - 1 && (
              <button
                onClick={onRemoveLastGarment}
                className="flex-shrink-0 rounded-md p-2 text-gray-500 transition hover:bg-red-50 hover:text-red-600"
                aria-label="Remove layer"
              >
                <Trash2Icon className="h-5 w-5" />
              </button>
            )}
          </div>
        ))}
        {outfitHistory.length === 1 && (
          <p className="pt-4 text-center text-sm text-gray-500">
            Your stacked items will appear here. Select an item from the wardrobe
            below.
          </p>
        )}
      </div>
    </div>
  );
};

export default OutfitStack;
