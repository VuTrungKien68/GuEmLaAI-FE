"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";

const LOADING_VARIANTS = [
  "Rendering your outfits—this may take up to a minute.",
  "Generating try-on looks, please keep this tab open.",
  "Stitching the pieces together. Thanks for waiting!",
  "Almost there—making sure the outfits look sharp.",
];

function OutfitDetailModal({
  isOpen,
  onClose,
  imageUrl,
  outfitItems,
  outfitItemIds,
  outfitItemCategories,
}: {
  isOpen: boolean;
  onClose: () => void;
  imageUrl: string;
  outfitItems: string[];
  outfitItemIds: number[];
  outfitItemCategories?: (string | null)[];
}) {
  const router = useRouter();
  const params = useParams();
  const lang = (Array.isArray(params?.lang) ? params?.lang[0] : params?.lang) || "";
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    const handleEsc = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", handleEsc);
    return () => window.removeEventListener("keydown", handleEsc);
  }, [onClose]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(JSON.stringify(outfitItems, null, 2));
      alert("Copied outfit image URLs to clipboard!");
    } catch (err) {
      console.error("Failed to copy:", err);
    }
  };

  const handleSaveOutfit = () => {
    if (isSaving) return;

    try {
      setIsSaving(true);

      if (!outfitItems || outfitItems.length === 0) {
        throw new Error("No outfit items available to save.");
      }

      const payload = {
        itemIds: outfitItemIds || [],
        itemImageUrls: outfitItems,
        previewImageUrl: imageUrl,
        createdAt: Date.now(),
      };

      localStorage.setItem("pendingOutfitFromSuggest", JSON.stringify(payload));
      const targetLang = lang || "en";
      router.push(`/${targetLang}/wardrobe/outfit?suggest=1`);
    } catch (error) {
      console.error("Failed to stage outfit for saving:", error);
      alert(
        error instanceof Error
          ? error.message
          : "Cannot open the save flow right now. Please try again."
      );
      setIsSaving(false);
    }
  };

  const formatCategoryLabel = (category?: string | null) => {
    if (!category) return null;
    const trimmed = category.trim();
    if (!trimmed) return null;

    // Drop the leading prefix (e.g., "top_") and turn underscores into spaces
    if (trimmed.includes("_")) {
      const [, ...rest] = trimmed.split("_");
      const withoutPrefix = rest.join(" ").replace(/\s+/g, " ").trim();
      if (withoutPrefix) return withoutPrefix;
      return trimmed.replace(/_/g, " ").trim();
    }

    return trimmed;
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          className="fixed inset-0 bg-black/70 flex items-center justify-center z-[9999]"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
        >
          <motion.div
            className="bg-white rounded-2xl shadow-2xl overflow-hidden flex relative max-w-6xl w-full mx-4"
            initial={{ scale: 0.95, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.95, opacity: 0 }}
            transition={{ type: "spring", duration: 0.4 }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Left: clothing items */}
            <div className="bg-gray-100 p-4 flex flex-col justify-start items-center gap-4 w-56 border-r border-gray-200 overflow-y-auto max-h-[80vh]">
              <div className="flex justify-between items-center w-full mb-2">
                <span className="text-gray-700 font-semibold">Items</span>
                <button
                  onClick={handleCopy}
                  className="p-1 bg-blue-500 hover:bg-blue-600 text-white rounded-full flex items-center justify-center"
                  title="Copy URLs"
                >
                  <i className="tabler-copy text-base" />
                </button>
              </div>

              {outfitItems && outfitItems.length > 0 ? (
                outfitItems.map((url, idx) => (
                  <motion.div
                    key={idx}
                    className="group flex flex-col items-center cursor-pointer"
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: idx * 0.1 }}
                  >
                    <div className="relative w-24 h-24 rounded-lg overflow-hidden bg-gray-100 mb-2 hover:shadow-lg transition-shadow">
                      <img
                        src={url}
                        alt={`Item ${idx + 1}`}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
                        onError={(e) => {
                          e.currentTarget.style.display = "none";
                        }}
                      />
                      {/* Hover Overlay */}
                      <div className="absolute inset-0 bg-black opacity-0 group-hover:opacity-10 transition-opacity duration-200"></div>
                    </div>

                    <div className="text-sm font-medium text-gray-700 text-center truncate">
                      {formatCategoryLabel(outfitItemCategories?.[idx]) || `Item ${idx + 1}`}
                    </div>
                  </motion.div>
                ))
              ) : (
                <div className="text-gray-500 text-sm mt-10">No item data</div>
              )}
            </div>

            {/* Right: full-size outfit image */}
            <div className="relative bg-white p-4 flex justify-center items-center flex-1">
              <img
                src={imageUrl}
                alt="Full Outfit"
                className="max-h-[80vh] rounded-xl object-contain"
              />
              <button
                onClick={onClose}
                className="absolute top-4 right-4 bg-white/80 hover:bg-white rounded-full p-2 shadow flex items-center justify-center"
              >
                <i className="tabler-x text-xl text-gray-700" />
              </button>
              <button
                onClick={handleSaveOutfit}
                disabled={isSaving}
                className="absolute bottom-4 right-4 bg-blue-600 text-white px-4 py-2 rounded-full shadow-lg hover:bg-blue-700 disabled:opacity-60 disabled:cursor-not-allowed flex items-center gap-2"
              >
                <i className="tabler-cloud-upload text-lg" />
                {isSaving ? "Saving..." : "Save to outfits"}
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export function TryOnResults({
  isLoading,
  thinkingDots,
  statusLabel,
  generatedImage,
  outfitDetails,
  outfitItemIds,
  outfitItemCategories,
  handleRegenerate,
}: {
  isLoading: boolean;
  thinkingDots: string;
  statusLabel: string;
  generatedImage: string[] | null;
  outfitDetails?: string[][];
  outfitItemIds?: number[][];
  outfitItemCategories?: (string | null)[][];
  handleRegenerate: () => void;
}) {
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const [cycleIndex, setCycleIndex] = useState(0);

  useEffect(() => {
    if (!isLoading) {
      setCycleIndex(0);
      return;
    }
    setCycleIndex(0);
    const id = setInterval(
      () => setCycleIndex((prev) => (prev + 1) % (LOADING_VARIANTS.length + 1)),
      4500
    );
    return () => clearInterval(id);
  }, [isLoading, statusLabel]);

  const loadingText =
    cycleIndex === 0
      ? statusLabel
      : LOADING_VARIANTS[(cycleIndex - 1) % LOADING_VARIANTS.length];

  return (
    <main
      className={`flex-1 flex flex-col items-center justify-center p-8 relative ${
        isLoading ? "opacity-70 blur-[0.5px] pointer-events-none" : ""
      }`}
    >
      {isLoading ? (
        <div className="flex flex-col items-center justify-center gap-4 py-12 relative">
          <motion.div
            animate={{ rotate: 360 }}
            transition={{ repeat: Infinity, duration: 1, ease: "linear" }}
            className="w-10 h-10 border-4 border-blue-500 border-t-transparent rounded-full"
          />

          <motion.div
            initial={{ opacity: 0.3 }}
            animate={{ opacity: [0.3, 1, 0.3] }}
            transition={{ duration: 1.2, repeat: Infinity }}
            className="text-gray-600 text-lg"
          >
            {loadingText}
            {thinkingDots}
          </motion.div>
        </div>
      ) : generatedImage && generatedImage.length > 0 ? (
        <>
          <div className="flex flex-wrap justify-center gap-8 overflow-y-auto max-h-[70vh] p-4">
            {generatedImage.map((imgUrl, index) => (
              <motion.img
                key={index}
                src={imgUrl}
                alt={`Generated try-on result ${index + 1}`}
                className="rounded-xl shadow-lg w-80 h-80 object-cover cursor-pointer hover:scale-105 transition-transform"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.5 }}
                onClick={() => setSelectedIndex(index)}
              />
            ))}
          </div>

          {selectedIndex !== null && (
            <OutfitDetailModal
              isOpen={selectedIndex !== null}
              onClose={() => setSelectedIndex(null)}
              imageUrl={generatedImage[selectedIndex]}
              outfitItems={outfitDetails?.[selectedIndex] || []}
              outfitItemIds={outfitItemIds?.[selectedIndex] || []}
              outfitItemCategories={outfitItemCategories?.[selectedIndex] || []}
            />
          )}
        </>
      ) : (
        <div className="flex flex-col items-center">
          <div className="text-gray-500 text-lg">{statusLabel}</div>
          <button
            onClick={handleRegenerate}
            className="mt-10 px-6 py-3 bg-blue-600 text-white rounded-full hover:bg-blue-700 transition flex items-center gap-2"
          >
            <i className="tabler-sparkles text-lg" /> Try Again
          </button>
        </div>
      )}
    </main>
  );
}
