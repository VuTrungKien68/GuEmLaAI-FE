import { useState, useEffect } from "react";
import { API } from "../../../lib/api";
import { urlToBase64 } from "../utils/imageHelper";
import { fetchModelImageUrl } from "../utils/modelImageHelper";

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
            // 1️⃣ Ask FastAPI to suggest outfit items
            const res = await fetch(API.ENDPOINTS.WORKSHOP.SUGGEST, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${token}`,
                },
                body: JSON.stringify({ query }),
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
                    console.warn("⚠️ Could not parse selected_ids string");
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

            const modelImageUrl = await fetchModelImageUrl(token);

            const originalModelBase64 = await urlToBase64(modelImageUrl);
            let enhancedModelBase64 = originalModelBase64;

            try {
                const enhanceRes = await fetch(API.ENDPOINTS.WORKSHOP.GEMINI_MODEL_ENHANCE, {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                        Authorization: `Bearer ${token}`,
                    },
                    body: JSON.stringify({
                        images: [`data:image/jpeg;base64,${originalModelBase64}`],
                    }),
                });

                if (enhanceRes.ok) {
                    const enhanceData = await enhanceRes.json();
                    if (enhanceData?.imageBase64) {
                        enhancedModelBase64 = enhanceData.imageBase64;
                    }
                } else {
                    console.warn("Gemini model enhancement failed, using original model image.");
                }
            } catch (enhanceErr) {
                console.warn("Unable to enhance model image, using original.", enhanceErr);
            }

            // 2️⃣ Fetch the corresponding item image URLs
            const allItemIds = [...new Set(outfitSets.flat())];

            const imagePromises = [
                Promise.resolve(modelImageUrl), // 👈 model image first
                ...allItemIds.map(async (id: number) => {
                    const itemRes = await fetch(API.ENDPOINTS.ITEM.GET_ITEM(id), {
                        headers: { Authorization: `Bearer ${token}` },
                    });
                    const itemData = await itemRes.json();
                    return itemData.imageUrl;
                }),
            ];
            const urls = await Promise.all(imagePromises);

            // ✨ Build outfits → image URLs per set
            const modelUrl = urls[0];
            const itemUrls = urls.slice(1);

            const outfitImageSets = outfitSets.map((set) =>
                set.map((id) => itemUrls[allItemIds.indexOf(id)])
            );

            console.log("👗 Outfit 1 images:", outfitImageSets[0]);
            console.log("🧥 Outfit 2 images:", outfitImageSets[1]);

            // =====================================================================================

            // 4️⃣ Convert each outfit + model → base64 and call Gemini Try-On in parallel
            const totalStart = performance.now();

            setTasks((prev) =>
                prev.map((t) =>
                    t.id === id
                        ? { ...t, statusLabel: `Generating images...` }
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
                        `🧾 Try-On #${index + 1} garment item IDs:`,
                        garmentIds.length ? garmentIds.join(", ") : "(none)"
                    );

                    console.log(`🧠 Sending Try-On #${index + 1} with ${base64Images.length} images`);

                    const tryOnRes = await fetch(API.ENDPOINTS.WORKSHOP.GEMINI_TRY_ON, {
                        method: "POST",
                        headers: {
                            "Content-Type": "application/json",
                            Authorization: `Bearer ${token}`,
                        },
                        body: JSON.stringify({
                            images: base64Images,
                            clothingItemIds: outfitSets[index],
                            // prompt: "Place the clothing items onto the person in the first image. Produce a single photorealistic, full-body image showing the model wearing the garments. Preserve the model's full face and head — do NOT crop, cut off, blur, mask, replace, or obscure the face; keep the original head pose, facial features, skin tone, hair, and expression. Do NOT crop above the forehead or below the chin; include at least 8–12% vertical padding above the head. Fit garments naturally to the model's body and pose; match lighting, shadows, seams, and edges. Do not add, remove, or move people or objects. Keep the same aspect ratio and show the entire body. Important: render the final image with a uniform color background across the entire image — do NOT produce gradients, two-tone backgrounds, shadows, tints, or any semi-transparent pixels. If any semi-transparent pixels would result, composite them over pure white. Ensure hair and garment edges are clean, anti-aliased against white, and free of halos. Do not add overlays, text, borders, or watermarks. Return either a base64 PNG string or a public URL to a PNG file with a pure white background.",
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
                        console.error(`❌ Try-on ${index + 1} failed after ${duration}s:`, err);
                        throw new Error(`Try-on ${index + 1} failed`);
                    }

                    const tryOnData = await tryOnRes.json();
                    console.log(`✅ Try-on ${index + 1} success after ${duration}s:`, tryOnData.imageUrl);

                    return tryOnData.imageUrl;
                } catch (error) {
                    const end = performance.now();
                    console.error(`❌ Try-on ${index + 1} error after ${((end - start) / 1000).toFixed(2)}s:`, error);
                    return null;
                }
            });

            // Run all try-ons concurrently
            const tryOnResults = await Promise.all(tryOnPromises);

            const totalEnd = performance.now();
            const totalDuration = ((totalEnd - totalStart) / 1000).toFixed(2);

            console.log(`⏱ All try-ons completed in ${totalDuration}s`);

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
                            statusLabel: "Error occurred",
                            thinkingDots: "",
                        }
                        : t
                )
            );
            console.error("❌ Error:", err);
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

