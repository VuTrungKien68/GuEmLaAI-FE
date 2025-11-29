import { useState, useEffect } from "react";
import { API, fetchWardrobeWithCache } from "../../../lib/api";
import { urlToBase64 } from "../utils/imageHelper";

const GENERATION_MESSAGES = [
    "Rendering your outfits—this can take a minute, please keep this tab open.",
    "Generating try-on images, hang tight for 30-90 seconds.",
    "Putting the looks together... thanks for waiting a bit.",
    "Styling and rendering now. It may take a minute or so.",
];

const pickGenerationMessage = () =>
    GENERATION_MESSAGES[Math.floor(Math.random() * GENERATION_MESSAGES.length)];

interface SuggestTask {
    id: string;
    query: string;
    isLoading: boolean;
    hasSent?: boolean;
    statusLabel: string;
    thinkingDots: string;
    generatedImage: string[] | null;
    outfitDetails?: string[][];
    outfitItemIds?: number[][];
    error?: string | null;
}

export function useSuggestMulti() {
    const [tasks, setTasks] = useState<SuggestTask[]>([]);
    const clearTasks = () => {
        setTasks([]);
    };

    const updateTask = (id: string, data: Partial<SuggestTask>) =>
        setTasks(prev =>
            prev.map(task => (task.id === id ? { ...task, ...data } : task))
        );

    // Animate "Thinking..." dots
    useEffect(() => {
        const intervals: Record<string, NodeJS.Timeout> = {};

        tasks.forEach((task) => {
            if (task.isLoading && !intervals[task.id]) {
                let count = 0;
                intervals[task.id] = setInterval(() => {
                    count = (count + 1) % 4;
                    setTasks((prev) =>
                        prev.map((t) =>
                            t.id === task.id ? { ...t, thinkingDots: ".".repeat(count) } : t
                        )
                    );
                }, 500);
            }
        });
        return () => {
            Object.values(intervals).forEach(clearInterval);
        };
    }, [tasks]);

    const handleSend = async (query: string) => {
        if (!query.trim()) return;
        const id = crypto.randomUUID();
        const token = localStorage.getItem("accessToken");
        const userRaw = localStorage.getItem("user");
        const user = userRaw ? JSON.parse(userRaw) : null;
        const userId = user?.id ?? user?.userId;

        // Create new task
        setTasks((prev) => [
            ...prev,
            {
                id,
                query,
                isLoading: true,
                hasSent: true,
                statusLabel: "Thinking",
                thinkingDots: "",
                generatedImage: null,
                outfitDetails: [],
                outfitItemIds: [],
                error: null,
            },
        ]);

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
                    query,
                    wardrobe: wardrobeSnapshot?.wardrobe,
                    wardrobe_version: wardrobeSnapshot?.version,
                }),
            });

            if (!res.ok) throw new Error(`Server error: ${res.status}`);

            const data = await res.json();
            let outfitSets: number[][] = [];

            if (Array.isArray(data.selected_ids)) {
                // Could be array of strings or arrays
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
                    } else {
                        return [];
                    }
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

            if ((!outfitSets.length || !outfitSets[0].length) && data.suggestion) {
                setTasks((prev) =>
                    prev.map((t) =>
                        t.id === id
                            ? {
                                ...t,
                                isLoading: false,
                                statusLabel: data.suggestion,
                                generatedImage: null,
                            }
                            : t
                    )
                );
                return;
            }

            if (!outfitSets.length || !outfitSets[0].length) {
                throw new Error("No matching outfits found.");
            }

            const modelImageName = user?.model_image || user?.modelImage || user?.modelPicture;

            if (!modelImageName) {
                throw new Error("No model picture found. Please upload one before using try-on.");
            }

            const modelPresignRes = await fetch(
                `${API.ENDPOINTS.WASABI.GET_PRESIGNED_URL(modelImageName)}?folder=items`,
                {
                    headers: {
                        Authorization: `Bearer ${token}`,
                    },
                }
            );

            if (!modelPresignRes.ok) {
                throw new Error("Failed to load model picture. Please re-upload it and try again.");
            }

            const modelPresignData = await modelPresignRes.json();
            const modelImageUrl = modelPresignData.url;

            console.log("Model image URL:", modelImageUrl);

            const originalModelBase64 = await urlToBase64(modelImageUrl);
            let enhancedModelBase64 = originalModelBase64;

            // Fetch the corresponding item image URLs
            const allItemIds = [...new Set(outfitSets.flat())];

            const imagePromises = [
                Promise.resolve(modelImageUrl), // model image first
                ...allItemIds.map(async (id: number) => {
                    const itemRes = await fetch(API.ENDPOINTS.ITEM.GET_ITEM(id), {
                        headers: { Authorization: `Bearer ${token}` },
                    });
                    const itemData = await itemRes.json();
                    return itemData.imageUrl;
                }),
            ];
            const urls = await Promise.all(imagePromises);

            // Build outfits + image URLs per set
            const modelUrl = urls[0];
            const itemUrls = urls.slice(1);

            const outfitImageSets = outfitSets.map((set) =>
                set.map((id) => itemUrls[allItemIds.indexOf(id)])
            );

            console.log("Outfit 1 images:", outfitImageSets[0]);
            console.log("Outfit 2 images:", outfitImageSets[1]);

            // Convert each outfit + model to base64 and call Gemini Try-On in parallel
            const totalStart = performance.now();

            setTasks((prev) =>
                prev.map((t) =>
                    t.id === id
                        ? { ...t, statusLabel: pickGenerationMessage() }
                        : t
                )
            );

            const tryOnPromises = outfitImageSets.map(async (set, index) => {
                const start = performance.now();
                try {
                    const garmentBase64s = await Promise.all(set.map(urlToBase64));
                    const base64Images = [enhancedModelBase64, ...garmentBase64s];
                    const garmentIds = outfitSets[index] ?? [];
                    console.log(
                        `Try-On #${index + 1} garment item IDs:`,
                        garmentIds.length ? garmentIds.join(", ") : "(none)"
                    );

                    console.log(`Sending Try-On #${index + 1} with ${base64Images.length} images`);

                    const tryOnRes = await fetch(API.ENDPOINTS.WORKSHOP.GEMINI_TRY_ON, {
                        method: "POST",
                        headers: {
                            "Content-Type": "application/json",
                            Authorization: `Bearer ${token}`,
                        },
                        body: JSON.stringify({
                            images: base64Images,
                            clothingItemIds: outfitSets[index],
                            output: {
                                preferred_format: "image/png",
                                transparent_background: false,
                                background_color: "white"
                            }
                        }),
                    });

                    const end = performance.now();
                    const duration = ((end - start) / 1000).toFixed(2);

                    if (!tryOnRes.ok) {
                        const err = await tryOnRes.json();
                        console.error(`Try-on ${index + 1} failed after ${duration}s:`, err);
                        throw new Error(`Try-on ${index + 1} failed`);
                    }

                    const tryOnData = await tryOnRes.json();
                    console.log(`Try-on ${index + 1} success after ${duration}s:`, tryOnData.imageUrl);

                    return tryOnData.imageUrl;
                } catch (error) {
                    const end = performance.now();
                    console.error(`Try-on ${index + 1} error after ${((end - start) / 1000).toFixed(2)}s:`, error);
                    return null;
                }
            });

            // Run all try-ons concurrently
            const tryOnResults = await Promise.all(tryOnPromises);

            const totalEnd = performance.now();
            const totalDuration = ((totalEnd - totalStart) / 1000).toFixed(2);

            console.log(`All try-ons completed in ${totalDuration}s`);

            setTasks((prev) =>
                prev.map((t) =>
                    t.id === id
                        ? {
                            ...t,
                            isLoading: false,
                            generatedImage: tryOnResults.filter(Boolean),
                            outfitDetails: outfitImageSets,
                            outfitItemIds: outfitSets,
                            statusLabel: `Done in ${totalDuration}s`,
                            thinkingDots: "",
                        }
                        : t
                )
            );
        } catch (err: any) {
            setTasks((prev) =>
                prev.map((t) =>
                    t.id === id
                        ? {
                            ...t,
                            isLoading: false,
                            error: err.message,
                            statusLabel: err?.message || "Error occurred",
                            thinkingDots: "",
                        }
                        : t
                )
            );
            console.error("Error:", err);
        }
    };

    const handleRegenerate = (id: string) => {
        setTasks((prev) => prev.filter((t) => t.id !== id));
    };

    return {
        tasks,
        handleSend,
        handleRegenerate,
        clearTasks
    };
}
