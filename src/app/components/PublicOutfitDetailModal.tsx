"use client";

import React, { useState } from "react";
import { X, ExternalLink, Heart, ShoppingBag } from "lucide-react";
import { PublicOutfitDetail, PublicItemResponse } from "@/app/types/publicCollection";

interface PublicOutfitDetailModalProps {
  outfit: PublicOutfitDetail | null;
  isOpen: boolean;
  onClose: () => void;
  onSaveOutfit: (id: number) => void;
  onSaveItem: (itemId: number) => void;
  isSavingOutfit?: boolean;
  savingItemId?: number | null;
}

export const PublicOutfitDetailModal: React.FC<PublicOutfitDetailModalProps> = ({
  outfit,
  isOpen,
  onClose,
  onSaveOutfit,
  onSaveItem,
  isSavingOutfit = false,
  savingItemId = null,
}) => {
  if (!isOpen || !outfit) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-base-100 rounded-3xl max-w-4xl w-full max-h-[90vh] overflow-hidden shadow-2xl border border-base-300">
        {/* Header */}
        <div className="sticky top-0 bg-base-100 border-b border-base-300 px-6 py-4 flex items-center justify-between z-10">
          <div className="flex-1">
            <h2 className="text-2xl font-bold text-base-content">{outfit.name}</h2>
            {outfit.description && (
              <p className="text-base-content/60 text-sm mt-1">{outfit.description}</p>
            )}
          </div>
          <button
            onClick={onClose}
            className="btn btn-ghost btn-circle"
            aria-label="Close"
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 overflow-y-auto max-h-[calc(90vh-200px)]">
          {/* Outfit Image */}
          <div className="mb-6">
            <img
              src={outfit.imageUrl}
              alt={outfit.name}
              className="w-full h-96 object-contain rounded-2xl bg-base-200"
            />
          </div>

          {/* Seasons */}
          {outfit.seasons && outfit.seasons.length > 0 && (
            <div className="mb-6">
              <h3 className="text-lg font-semibold text-base-content mb-3">
                Seasons
              </h3>
              <div className="flex flex-wrap gap-2">
                {outfit.seasons.map((season) => (
                  <span
                    key={season}
                    className="px-4 py-2 bg-accent/20 text-accent-content rounded-full text-sm font-medium"
                  >
                    {season}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Save Full Outfit Button */}
          <div className="mb-8">
            <button
              onClick={() => onSaveOutfit(outfit.id)}
              disabled={isSavingOutfit}
              className="btn btn-accent btn-lg w-full gap-2"
            >
              {isSavingOutfit ? (
                <>
                  <span className="loading loading-spinner loading-sm"></span>
                  Saving Outfit...
                </>
              ) : (
                <>
                  <Heart className="w-5 h-5" />
                  Save Full Outfit to Wardrobe
                </>
              )}
            </button>
          </div>

          {/* Items List */}
          {outfit.items && outfit.items.length > 0 && (
            <div>
              <h3 className="text-xl font-bold text-base-content mb-4">
                Items in this Outfit ({outfit.items.length})
              </h3>
              <div className="space-y-4">
                {outfit.items.map((item) => (
                  <PublicItemRow
                    key={item.id}
                    item={item}
                    onSave={onSaveItem}
                    isSaving={savingItemId === item.id}
                  />
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

// Item Row Component
interface PublicItemRowProps {
  item: PublicItemResponse;
  onSave: (itemId: number) => void;
  isSaving: boolean;
}

const PublicItemRow: React.FC<PublicItemRowProps> = ({ item, onSave, isSaving }) => {
  return (
    <div className="bg-base-200 rounded-2xl p-4 border border-base-300 hover:border-accent transition-colors">
      <div className="flex gap-4">
        {/* Item Image */}
        <div className="flex-shrink-0">
          <img
            src={item.imageUrl}
            alt={item.name}
            className="w-32 h-32 object-cover rounded-xl"
          />
        </div>

        {/* Item Info */}
        <div className="flex-1 flex flex-col justify-between">
          <div>
            <h4 className="text-lg font-semibold text-base-content mb-2">
              {item.name}
            </h4>
            
            {item.color && (
              <div className="mb-2">
                <span className="text-sm text-base-content/60">Color: </span>
                <span className="text-sm font-medium">{item.color}</span>
              </div>
            )}

            {item.buyLink && (
              <a
                href={item.buyLink}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-sm text-accent hover:underline"
              >
                <ExternalLink className="w-4 h-4" />
                Buy this item
              </a>
            )}
          </div>

          {/* Save Button */}
          <button
            onClick={() => onSave(item.id)}
            disabled={isSaving}
            className="btn btn-sm btn-outline btn-accent gap-2 mt-2"
          >
            {isSaving ? (
              <>
                <span className="loading loading-spinner loading-xs"></span>
                Saving...
              </>
            ) : (
              <>
                <ShoppingBag className="w-4 h-4" />
                Add to Wardrobe
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};