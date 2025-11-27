/**
 * WardrobeSidebar Component
 * 
 * Sidebar containing wardrobe selection
 */

import React from "react";
import { ChevronDownIcon, ChevronUpIcon } from "./icons";
import WardrobeTabsContent from "../../../components/shared/WardrobeTabsContent";
import { OutfitLayer } from "./types";
import { Item, Outfit } from "../../../types";


const MAX_PENDING_GARMENTS = 4;

interface WardrobeSidebarProps {
  isCollapsed: boolean;
  onToggleCollapse: () => void;
  error: string | null;
  isLoading: boolean;
  pendingGarments: Item[];
  selectedOutfit: Outfit | null;
  onGenerate: () => void;
  onSaveOutfit: () => void;
  canSaveOutfit: boolean;
  sidebarTab: "stack" | "wardrobe";
  onTabChange: (tab: "stack" | "wardrobe") => void;
  outfitHistory: OutfitLayer[];
  onRemoveGarment: (index: number) => void;
  onResetOutfit: () => void;
  onRemovePendingGarment: (itemId: number) => void;
  onRemoveOutfit: () => void;
  userId: number | undefined;
  onItemSelect: (item: Item) => void;
  onOutfitSelect: (outfit: Outfit) => void;
  onOpenHistory: () => void;
}

const WardrobeSidebar: React.FC<WardrobeSidebarProps> = ({
  isCollapsed,
  onToggleCollapse,
  error,
  isLoading,
  pendingGarments,
  selectedOutfit,
  onGenerate,
  onSaveOutfit,
  canSaveOutfit,
  sidebarTab,
  onTabChange,
  userId,
  onItemSelect,
  onOutfitSelect,
  onOpenHistory,
}) => {
  return (
    <aside
      className={`md:relative md:flex-shrink-0 md:border-l md:border-base-300 ${
        isCollapsed
          ? "translate-y-[calc(100%-1rem)] md:translate-y-0"
          : "translate-y-0"
      } absolute bottom-0 right-0 w-full border-t border-base-300 bg-base-200/90 backdrop-blur-md transition-transform duration-500 ease-in-out ${
        isCollapsed ? "h-auto" : "h-[calc(100vh-4rem)]"
      } md:h-full md:w-2/5 md:max-w-2xl md:border-t-0 md:min-h-0`}
    >
      <button
        onClick={onToggleCollapse}
        className="flex h-8 w-full items-center justify-center bg-base-300/50 md:hidden hover:bg-base-300 transition-colors relative z-10"
        aria-label={isCollapsed ? "Expand panel" : "Collapse panel"}
      >
        {isCollapsed ? (
          <ChevronUpIcon className="h-6 w-6 text-base-content/60" />
        ) : (
          <ChevronDownIcon className="h-6 w-6 text-base-content/60" />
        )}
      </button>

      <div className="flex flex-col h-full min-h-0 overflow-hidden p-4 pb-12 md:p-5">
        {error && (
          <div className="alert alert-error mb-4" role="alert">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              className="stroke-current shrink-0 h-6 w-6"
              fill="none"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2"
                d="M10 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2m7-2a9 9 0 11-18 0 9 9 0 0118 0z"
              />
            </svg>
            <div>
              <div className="font-bold">Something went wrong</div>
              <div className="text-sm">{error}</div>
            </div>
          </div>
        )}

        {/* Generate Button - Always Visible */}
        <div className="mb-4 flex-shrink-0">
          <button
            onClick={onGenerate}
            disabled={
              isLoading || (pendingGarments.length === 0 && !selectedOutfit)
            }
            className={`w-full py-3 px-4 rounded-lg font-semibold text-white transition-all ${pendingGarments.length === 0 && !selectedOutfit
              ? "bg-base-300 cursor-not-allowed opacity-50"
              : "bg-gradient-to-r from-accent to-error hover:from-accent/80 hover:to-error/80 shadow-md hover:shadow-lg transform hover:scale-105"
              }`}
          >
            {isLoading ? (
              <span className="flex items-center justify-center gap-2">
                <svg
                  className="animate-spin h-5 w-5"
                  xmlns="http://www.w3.org/2000/svg"
                  fill="none"
                  viewBox="0 0 24 24"
                >
                  <circle
                    className="opacity-25"
                    cx="12"
                    cy="12"
                    r="10"
                    stroke="currentColor"
                    strokeWidth="4"
                  ></circle>
                  <path
                    className="opacity-75"
                    fill="currentColor"
                    d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                  ></path>
                </svg>
                Generating...
              </span>
            ) : selectedOutfit ? (
              `Generate Outfit`
            ) : (
              `Generate${pendingGarments.length > 0
                ? ` (${pendingGarments.length} item${pendingGarments.length > 1 ? "s" : ""
                })`
                : ""
              }`
            )}
          </button>
        </div>
        {/* Save Outfit Button - Always visible, enabled when outfit is ready */}
        <div className="mb-4 flex-shrink-0">
          <button
            onClick={onSaveOutfit}
            disabled={isLoading || !canSaveOutfit}
            title={!canSaveOutfit ? "Generate an outfit with at least 3 items first" : "Save your outfit"}
            className={`w-full py-3 px-4 rounded-lg font-semibold text-white shadow-md hover:shadow-lg transform transition-all ${
              canSaveOutfit
                ? "bg-gradient-to-r from-success to-info hover:from-success/80 hover:to-info/80 hover:scale-105 cursor-pointer"
                : "bg-base-300 text-base-content/50 cursor-not-allowed"
            }`}
          >
            💾 Save this Outfit
          </button>
        </div>

        {/* Mobile: Tab Header */}
        <div className="md:hidden flex gap-2 mb-4 border-b border-base-300 flex-shrink-0 relative z-20">
          <button
            className="px-4 py-2 font-medium transition-colors relative z-20 text-accent border-b-2 border-accent"
          >
            Wardrobe
          </button>
        </div>

        {/* Mobile: Wardrobe Content */}
        <div className="md:hidden flex-1 min-h-0 overflow-hidden flex flex-col">
          <div className="flex-1 min-h-0 overflow-hidden flex flex-col">
            <WardrobeTabsContent
              userId={userId}
              onItemSelect={onItemSelect}
              onOutfitSelect={onOutfitSelect}
              showUploadButton={true}
              compactMode={true}
              selectedItems={pendingGarments}
              selectedOutfit={selectedOutfit}
               maxSelectable={MAX_PENDING_GARMENTS}
            />
          </div>
        </div>

        {/* Desktop: Wardrobe View (full width) */}
        <div className="hidden md:flex flex-1 min-h-0 overflow-hidden">
          <div className="flex-1 flex flex-col min-h-0 overflow-hidden">
            <h3 className="text-lg font-semibold text-base-content mb-3 flex-shrink-0">
              Wardrobe
            </h3>
            <div className="flex-1 min-h-0 overflow-hidden flex flex-col">
              <WardrobeTabsContent
                userId={userId}
                onItemSelect={onItemSelect}
                onOutfitSelect={onOutfitSelect}
                showUploadButton={true}
                compactMode={true}
                selectedItems={pendingGarments}
                selectedOutfit={selectedOutfit}
                maxSelectable={MAX_PENDING_GARMENTS}
              />
            </div>
          </div>
        </div>
      </div>
    </aside>
  );
};

export default WardrobeSidebar;
