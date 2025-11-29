"use client";

import { motion, AnimatePresence } from "framer-motion";
import { Sparkles, X, Copy, Save } from "lucide-react";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";

const LOADING_VARIANTS = [
    "Rendering your outfits\u2014this may take up to a minute.",
    "Generating try-on looks, please keep this tab open.",
    "Stitching the pieces together. Thanks for waiting!",
    "Almost there\u2014making sure the outfits look sharp.",
];

function OutfitDetailModal({
    isOpen,
    onClose,
    imageUrl,
    outfitItems,
    outfitItemIds,
}: {
    isOpen: boolean;
    onClose: () => void;
    imageUrl: string;
    outfitItems: string[];
    outfitItemIds: number[];
}) {
    const [isSaving, setIsSaving] = useState(false);
    const router = useRouter();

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

    // Send outfit data to the wardrobe builder and open its Save modal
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

            localStorage.setItem(
                "pendingOutfitFromSuggest",
                JSON.stringify(payload)
            );

            router.push("/wardrobe/outfit?suggest=1");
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

    return (
        <AnimatePresence>
            {isOpen && (
                <motion.div
                    className="fixed inset-0 bg-black/70 flex items-center justify-center z-50"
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
                                    className="p-1 bg-blue-500 hover:bg-blue-600 text-white rounded-full"
                                    title="Copy URLs"
                                >
                                    <Copy size={16} />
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
                                            Item {idx + 1}
                                        </div>
                                    </motion.div>
                                ))
                            ) : (
                                <div className="text-gray-500 text-sm mt-10">No item data</div>
                            )}

                        </div>

                        {/* Right: full-size outfit image */}
                        <div className="relative bg-white p-4 flex justify-center items-center flex-1">
                            <div className="w-full max-w-4xl max-h-[80vh] flex justify-center">
                                <img
                                    src={imageUrl}
                                    alt="Full Outfit"
                                    className="max-h-[80vh] max-w-full rounded-xl shadow-lg object-contain bg-white"
                                />
                            </div>
                            <button
                                onClick={onClose}
                                className="absolute top-4 right-4 bg-white/80 hover:bg-white rounded-full p-2 shadow"
                            >
                                <X size={20} className="text-gray-700" />
                            </button>
                            <button
                                onClick={handleSaveOutfit}
                                disabled={isSaving}
                                className="absolute bottom-4 right-4 bg-blue-600 text-white px-4 py-2 rounded-full shadow-lg hover:bg-blue-700 disabled:opacity-60 disabled:cursor-not-allowed flex items-center gap-2"
                            >
                                <Save size={18} />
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
    handleRegenerate,
}: {
    isLoading: boolean;
    thinkingDots: string;
    statusLabel: string;
    generatedImage: string[] | null;
    outfitDetails?: string[][];
    outfitItemIds?: number[][];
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
            () =>
                setCycleIndex((prev) =>
                    (prev + 1) % (LOADING_VARIANTS.length + 1)
                ),
            4500
        );
        return () => clearInterval(id);
    }, [isLoading, statusLabel]);

    const loadingText =
        cycleIndex === 0
            ? statusLabel
            : LOADING_VARIANTS[(cycleIndex - 1) % LOADING_VARIANTS.length];

    return (
        <main className={`flex-1 flex flex-col items-center justify-center p-8 relative ${isLoading ? "opacity-70 blur-[0.5px] pointer-events-none" : ""
            }`}>
            {isLoading ? (
                <div className="flex flex-col items-center justify-center gap-4 py-12 relative">
                    {/* 🔄 Animated spinner */}
                    <motion.div
                        animate={{ rotate: 360 }}
                        transition={{ repeat: Infinity, duration: 1, ease: "linear" }}
                        className="w-10 h-10 border-4 border-blue-500 border-t-transparent rounded-full"
                    />

                    {/* 💬 Loading text + thinking dots */}
                    <motion.div
                        initial={{ opacity: 0.3 }}
                        animate={{ opacity: [0.3, 1, 0.3] }}
                        transition={{ duration: 1.2, repeat: Infinity }}
                        className="text-gray-600 text-lg"
                    >
                        {loadingText}
                    </motion.div>
                </div>
            ) : generatedImage && generatedImage.length > 0 ? (
                <>
                    <div className="flex flex-wrap justify-center gap-8 overflow-y-auto max-h-[70vh] p-4">
                        {generatedImage.map((imgUrl, index) => (
                            <motion.div
                                key={index}
                                className="w-80 aspect-[3/4] rounded-xl shadow-lg overflow-hidden bg-white cursor-pointer"
                                initial={{ opacity: 0 }}
                                animate={{ opacity: 1 }}
                                transition={{ duration: 0.5 }}
                                onClick={() => setSelectedIndex(index)}
                            >
                                <img
                                    src={imgUrl}
                                    alt={`Generated try-on result ${index + 1}`}
                                    className="w-full h-full object-cover hover:scale-105 transition-transform duration-200"
                                />
                            </motion.div>
                        ))}
                    </div>

                    {/* <button
                        onClick={handleRegenerate}
                        className="mt-10 px-6 py-3 bg-blue-600 text-white rounded-full hover:bg-blue-700 transition flex items-center gap-2"
                    >
                        <Sparkles size={18} /> Try Another Outfit
                    </button> */}

                    {selectedIndex !== null && (
                        <OutfitDetailModal
                            isOpen={selectedIndex !== null}
                            onClose={() => setSelectedIndex(null)}
                            imageUrl={generatedImage[selectedIndex]}
                            outfitItems={outfitDetails?.[selectedIndex] || []}
                            outfitItemIds={outfitItemIds?.[selectedIndex] || []}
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
                        <Sparkles size={18} /> Try Again
                    </button>
                </div>
            )}
        </main>
    );
}
