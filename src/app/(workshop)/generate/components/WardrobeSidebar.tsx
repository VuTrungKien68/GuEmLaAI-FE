/**
 * WardrobeSidebar Component
 * 
 * Sidebar containing outfit stack and wardrobe selection
 */

import React from "react";
import { ChevronDownIcon, ChevronUpIcon } from "./icons";
import WardrobeTabsContent from "../../../components/shared/WardrobeTabsContent";
import OutfitStack from "./OutfitStack";
import { OutfitLayer } from "./types";
import { Item, Outfit } from "../../../types";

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
  outfitHistory,
  onRemoveGarment,
  onResetOutfit,
  onRemovePendingGarment,
  onRemoveOutfit,
  userId,
  onItemSelect,
  onOutfitSelect,
  onOpenHistory,
}) => {
  return (
    <aside
      className={`md:relative md:flex-shrink-0 md:border-l md:border-base-300 ${isCollapsed
        ? "translate-y-[calc(100%-2rem)] md:translate-y-0"
        : "translate-y-0"
        } absolute bottom-0 right-0 w-full border-t border-base-300 bg-base-200/90 backdrop-blur-md transition-transform duration-500 ease-in-out ${isCollapsed ? "h-auto" : "h-[calc(100vh-4rem)]"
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
        {/* Save Outfit Button - Shows when outfit is ready */}
        {canSaveOutfit && (
          <div className="mb-4 flex-shrink-0">
            <button
              onClick={onSaveOutfit}
              disabled={isLoading}
              className="w-full py-3 px-4 rounded-lg font-semibold text-white bg-gradient-to-r from-success to-info hover:from-success/80 hover:to-info/80 shadow-md hover:shadow-lg transform hover:scale-105 transition-all"
            >
              💾 Save this Outfit
            </button>
          </div>
        )}

        {/* Mobile: Tabs */}
        <div className="md:hidden flex gap-2 mb-4 border-b border-base-300 flex-shrink-0 relative z-20">
          <button
            onClick={() => onTabChange("stack")}
            className={`px-4 py-2 font-medium transition-colors relative z-20 ${sidebarTab === "stack"
              ? "text-accent border-b-2 border-accent"
              : "text-base-content/60 hover:text-base-content"
              }`}
          >
            Outfit Stack
            {(outfitHistory.length > 1 ||
              pendingGarments.length > 0 ||
              selectedOutfit) && (
                <span className="ml-2 inline-flex items-center justify-center w-5 h-5 text-xs font-bold text-white bg-accent rounded-full">
                  {outfitHistory.length -
                    1 +
                    pendingGarments.length +
                    (selectedOutfit ? 1 : 0)}
                </span>
              )}
          </button>
          <button
            onClick={() => onTabChange("wardrobe")}
            className={`px-4 py-2 font-medium transition-colors relative z-20 ${sidebarTab === "wardrobe"
              ? "text-accent border-b-2 border-accent"
              : "text-base-content/60 hover:text-base-content"
              }`}
          >
            Wardrobe
          </button>
        </div>

        {/* Mobile: Tab Content (one at a time) */}
        <div className="md:hidden flex-1 min-h-0 overflow-hidden flex flex-col">
          {sidebarTab === "stack" ? (
            <div className="flex-1 min-h-0 overflow-y-auto">
              <OutfitStack
                outfitHistory={outfitHistory}
                onRemoveGarment={onRemoveGarment}
                onResetOutfit={onResetOutfit}
                pendingGarments={pendingGarments}
                selectedOutfit={selectedOutfit}
                onRemovePendingGarment={onRemovePendingGarment}
                onRemoveOutfit={onRemoveOutfit}
              />
            </div>
          ) : (
            <div className="flex-1 min-h-0 overflow-hidden flex flex-col">
              <WardrobeTabsContent
                userId={userId}
                onItemSelect={onItemSelect}
                onOutfitSelect={onOutfitSelect}
                showUploadButton={true}
                compactMode={true}
                selectedItems={pendingGarments}
                selectedOutfit={selectedOutfit}
              />
            </div>
          )}
        </div>

        {/* Desktop: Split View (both visible) */}
        <div className="hidden md:flex flex-1 min-h-0 overflow-hidden gap-4">
          {/* Outfit Stack Section */}
          <div className="flex-1 flex flex-col min-h-0 overflow-hidden border-r border-base-300 pr-4">
            <h3 className="text-lg font-semibold text-base-content mb-3 flex items-center justify-between flex-shrink-0">
              <span>Outfit Stack</span>
              {(outfitHistory.length > 1 ||
                pendingGarments.length > 0 ||
                selectedOutfit) && (
                  <span className="inline-flex items-center justify-center w-6 h-6 text-xs font-bold text-white bg-accent rounded-full">
                    {outfitHistory.length -
                      1 +
                      pendingGarments.length +
                      (selectedOutfit ? 1 : 0)}
                  </span>
                )}
            </h3>
            <div className="flex-1 min-h-0 overflow-y-auto">
              <OutfitStack
                outfitHistory={outfitHistory}
                onRemoveGarment={onRemoveGarment}
                onResetOutfit={onResetOutfit}
                pendingGarments={pendingGarments}
                selectedOutfit={selectedOutfit}
                onRemovePendingGarment={onRemovePendingGarment}
                onRemoveOutfit={onRemoveOutfit}
              />
            </div>
          </div>

          {/* Wardrobe Section */}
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
              />
            </div>
          </div>
        </div>
      </div>

      {/* Floating History Button */}
      <button
        onClick={onOpenHistory}
        className="absolute bottom-4 right-4 btn btn-circle btn-accent shadow-lg z-30"
        title="View Generation History"
      >
        <svg
          xmlns="http://www.w3.org/2000/svg"
          className="h-6 w-6"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"
          />
        </svg>
      </button>
    </aside>
  );
};

export default WardrobeSidebar;
