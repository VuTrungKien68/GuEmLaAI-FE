import { useState, useEffect } from "react";
import { ClientApi } from "@/services/client-api.service";
import { showErrorToast } from "@/services/toast.service";
import { workshopService } from "@/services/workshop.service";
import { urlToBase64 } from "../utils/imageHelper";

interface SuggestTask {
  id: string;
  query: string;
  isLoading: boolean;
  hasSent?: boolean;
  statusLabel: string;
  thinkingDots: string;
  generatedImage: string[] | null;
  outfitDetails?: string[][];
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
        error: null,
      },
    ]);

    // Define the response type for suggestion
    interface SuggestionResponse {
      selected_ids: number[][] | string | any[];
      suggestion?: string;
    }

    // 1️⃣ Ask Model Backend to suggest outfit items
    const res = await ClientApi.post<SuggestionResponse>('/suggest-outfit', { query });

    res.onSuccess(async (data) => {
      try {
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
                  statusLabel: data.suggestion || "No suggestion provided",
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

        // Get Model Image
        const modelImageName = "7621e3b2-0fec-48c1-81a4-b5e26008cb20.jpg";
        // Using ClientApi to get presigned URL
        const modelUrlRes = await ClientApi.get<{ url: string }>(`/Wasabi/presigned-url/${modelImageName}`);
        const modelImageUrl = modelUrlRes.getRaw().data?.url;

        if (!modelImageUrl) throw new Error("Failed to get model image URL");

        const originalModelBase64 = await urlToBase64(modelImageUrl);
        let enhancedModelBase64 = originalModelBase64;

        try {
          const enhanceData = await workshopService.generateModelEnhancement({
            Images: [`data:image/jpeg;base64,${originalModelBase64}`]
          });

          if (enhanceData?.imageBase64) {
            enhancedModelBase64 = enhanceData.imageBase64;
          }
        } catch (enhanceErr) {
          console.warn("Unable to enhance model image, using original.", enhanceErr);
        }

        // 2️⃣ Fetch the corresponding item image URLs
        const allItemIds = [...new Set(outfitSets.flat())];

        const imagePromises = [
          Promise.resolve(modelImageUrl),
          ...allItemIds.map(async (itemId: number) => {
            const itemRes = await ClientApi.get<{ imageUrl: string }>(`/Item/${itemId}`);
            return itemRes.getRaw().data?.imageUrl;
          }),
        ];
        const urls = await Promise.all(imagePromises);

        const itemUrls = urls.slice(1);

        const outfitImageSets = outfitSets.map((set) =>
          set.map((itemId) => itemUrls[allItemIds.indexOf(itemId)])
        );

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
            const garmentBase64s = await Promise.all(set.map(async (url) => {
              if (!url) return "";
              return await urlToBase64(url);
            }));
            const base64Images = [enhancedModelBase64, ...garmentBase64s.filter(Boolean)];

            const tryOnRes = await ClientApi.post<{ imageUrl: string }>('/Workshop/multiTryOn', {
              Images: base64Images,
              Output: {
                PreferredFormat: "image/png",
                TransparentBackground: false,
                BackgroundColor: "white"
              }
            });

            const end = performance.now();
            const duration = ((end - start) / 1000).toFixed(2);

            const tryOnData = tryOnRes.getRaw().data;
            return tryOnData?.imageUrl;
          } catch (error) {
            console.error(`❌ Try-on ${index + 1} error:`, error);
            return null;
          }
        });

        const tryOnResults = await Promise.all(tryOnPromises);
        const totalEnd = performance.now();
        const totalDuration = ((totalEnd - totalStart) / 1000).toFixed(2);

        setTasks((prev) =>
          prev.map((t) =>
            t.id === id
              ? {
                ...t,
                isLoading: false,
                generatedImage: tryOnResults.filter(Boolean) as string[],
                outfitDetails: outfitImageSets,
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
        showErrorToast(err.message || "An error occurred");
      }
    })
      .onError((error: any) => {
        setTasks((prev) =>
          prev.map((t) =>
            t.id === id
              ? {
                ...t,
                isLoading: false,
                error: error.message,
                statusLabel: "Error occurred",
                thinkingDots: "",
              }
              : t
          )
        );
      });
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
