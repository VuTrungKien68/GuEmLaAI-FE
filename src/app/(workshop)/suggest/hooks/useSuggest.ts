import { useState, useEffect } from "react";
import { API, fetchWardrobeWithCache } from "../../../lib/api";
import { urlToBase64 } from "../utils/imageHelper";
import { fetchModelImageUrl } from "../utils/modelImageHelper";

const GENERATION_MESSAGES = [
    "Rendering your outfits—this can take up to a minute, please stay on the page.",
    "Generating try-on images, hang tight for 30-60 seconds.",
    "Putting the look together... this may take a minute or two.",
    "Styling and rendering now. Thanks for your patience!",
];

const pickGenerationMessage = (progress?: string) => {
    const base = GENERATION_MESSAGES[Math.floor(Math.random() * GENERATION_MESSAGES.length)];
    return progress ? `${base} ${progress}`.trim() : base;
};

export function useSuggest() {
    const [generatedImage, setGeneratedImage] = useState<string[] | null>(null);
    const [input, setInput] = useState("");
    const [isLoading, setIsLoading] = useState(false);
    const [thinkingDots, setThinkingDots] = useState("");
    const [hasSent, setHasSent] = useState(false);
    const [statusLabel, setStatusLabel] = useState("Thinking");
    const [outfitDetails, setOutfitDetails] = useState<string[][]>([]);
    const [outfitItemIds, setOutfitItemIds] = useState<number[][]>([]);

    // Animate "Thinking..." dots
    useEffect(() => {
        if (!isLoading) return;
        let count = 0;
        const interval = setInterval(() => {
            count = (count + 1) % 4;
            setThinkingDots(".".repeat(count));
        }, 500);
        return () => clearInterval(interval);
    }, [isLoading]);

    const handleSend = async () => {
        if (!input.trim()) return;
        setHasSent(true);
        setGeneratedImage(null);
        setIsLoading(true);
        setStatusLabel("Thinking");

        const token = localStorage.getItem("accessToken");
        const userRaw = localStorage.getItem("user");
        const user = userRaw ? JSON.parse(userRaw) : null;
        const userId = user?.id ?? user?.userId;

        try {
            if (!userId) {
                throw new Error("Please login again to use wardrobe suggestions.");
            }

            const wardrobeSnapshot = await fetchWardrobeWithCache(userId, token);

            // Ask FastAPI to suggest outfit items
            const res = await fetch(API.ENDPOINTS.WORKSHOP.SUGGEST, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${token}`,
                },
                body: JSON.stringify({
                    query: input,
                    wardrobe: wardrobeSnapshot?.wardrobe,
                    wardrobe_version: wardrobeSnapshot?.version,
                }),
            });

            if (!res.ok) throw new Error(`Server error: ${res.status}`);
            const data = await res.json();

            console.log("Raw selected_ids:", data.selected_ids);

            // Parse selected_ids robustly
            let outfitSets: number[][] = [];

            if (Array.isArray(data.selected_ids)) {
                outfitSets = data.selected_ids.map((set: any) => {
                    if (typeof set === "string") {
                        try {
                            const parsed = JSON.parse(set);
                            return Array.isArray(parsed) ? parsed.map(Number) : [];
                        } catch {
                            return [];
                        }
                    } else if (Array.isArray(set)) {
                        return set.map(Number);
                    } else return [];
                });
            } else if (typeof data.selected_ids === "string") {
                try {
                    const parsed = JSON.parse(data.selected_ids);
                    outfitSets = Array.isArray(parsed)
                        ? parsed.map((set: any) =>
                            Array.isArray(set) ? set.map(Number) : []
                        )
                        : [];
                } catch {
                    console.warn("Could not parse selected_ids string");
                }
            }

            console.log("Parsed outfitSets:", outfitSets);

            if ((!outfitSets.length || !outfitSets[0].length) && data.suggestion) {
                setStatusLabel(data.suggestion);
                setGeneratedImage(null);
                setIsLoading(false);
                setThinkingDots("");
                return;
            }

            if (!outfitSets.length || !outfitSets[0].length) {
                throw new Error("No matching outfits found.");
            }

            setOutfitItemIds(outfitSets);

            const modelImageUrl = await fetchModelImageUrl(token);

            // Fetch the corresponding item image URLs
            const allItemIds = [...new Set(outfitSets.flat())];
            const imagePromises = [
                Promise.resolve(modelImageUrl),
                ...allItemIds.map(async (id: number) => {
                    const itemRes = await fetch(API.ENDPOINTS.ITEM.GET_ITEM(id), {
                        headers: { Authorization: `Bearer ${token}` },
                    });
                    const itemData = await itemRes.json();
                    return itemData.imageUrl;
                }),
            ];
            const urls = await Promise.all(imagePromises);
            const modelUrl = urls[0];
            const itemUrls = urls.slice(1);

            const outfitImageSets = outfitSets.map((set) =>
                set.map((id) => itemUrls[allItemIds.indexOf(id)])
            );

            setOutfitDetails(outfitImageSets);

            // Convert each outfit + model to base64 sequentially
            const tryOnResults: string[] = [];

            console.log("Starting sequential try-ons...");
            const totalStart = performance.now();

            for (let i = 0; i < outfitImageSets.length; i++) {
                const start = performance.now();
                setStatusLabel(
                    pickGenerationMessage(`(${i + 1}/${outfitImageSets.length})`)
                );

                const urlsForTryOn = [modelImageUrl, ...outfitImageSets[i]];
                const base64Images = await Promise.all(urlsForTryOn.map(urlToBase64));

                console.log(`Sending Try-On #${i + 1} with ${base64Images.length} images`);

                const tryOnRes = await fetch(API.ENDPOINTS.WORKSHOP.GEMINI_TRY_ON, {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                        Authorization: `Bearer ${token}`,
                    },
                    body: JSON.stringify({
                        images: base64Images,
                        clothingItemIds: outfitSets[i],
                        prompt: "Dress the person",
                    }),
                });

                const end = performance.now();
                const duration = ((end - start) / 1000).toFixed(2);

                if (!tryOnRes.ok) {
                    const err = await tryOnRes.json();
                    console.error(`Try-on ${i + 1} failed after ${duration}s:`, err);
                    continue;
                }

                const tryOnData = await tryOnRes.json();
                console.log(`Try-on ${i + 1} success after ${duration}s:`, tryOnData.imageUrl);
                tryOnResults.push(tryOnData.imageUrl);
            }

            const totalEnd = performance.now();
            const totalDuration = ((totalEnd - totalStart) / 1000).toFixed(2);
            console.log(`Total Try-On time: ${totalDuration}s`);

            // Display both results
            setGeneratedImage(tryOnResults);
            setStatusLabel(`Done in ${totalDuration}s`);
        } catch (err) {
            console.error("Error:", err);
            if (err instanceof Error && err.message) {
                setStatusLabel(err.message);
            }
        } finally {
            setIsLoading(false);
            setThinkingDots("");
        }
    };

    const handleRegenerate = () => {
        setHasSent(false);
        setGeneratedImage(null);
        setOutfitDetails([]);
        setOutfitItemIds([]);
        setInput("");
    };

    return {
        input,
        setInput,
        isLoading,
        thinkingDots,
        hasSent,
        statusLabel,
        generatedImage,
        outfitDetails,
        outfitItemIds,
        handleSend,
        handleRegenerate,
    };
}
