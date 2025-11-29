import { API_ENDPOINTS } from "./config";

export interface WardrobeSnapshot {
  wardrobe: any[];
  lastModified?: string;
  version?: string;
  cachedAt?: number;
}

const storageKey = (userId: number) => `wardrobe_${userId}`;
const isWardrobeMetadataMissing = (snapshot: WardrobeSnapshot | null) => {
  if (!snapshot?.wardrobe?.length) return true;

  const hasDescriptions = snapshot.wardrobe.some((item) => "description" in item);
  const hasOccasions = snapshot.wardrobe.some(
    (item) => "itemOccasions" in item || "occasions" in item || "occasion" in item
  );

  return !hasDescriptions || !hasOccasions;
};

export const fetchWardrobeWithCache = async (
  userId: number,
  token: string | null | undefined
): Promise<WardrobeSnapshot> => {
  if (typeof window === "undefined") {
    throw new Error("Wardrobe cache is client-only.");
  }

  if (!token) {
    throw new Error("Missing auth token");
  }

  const cachedRaw = localStorage.getItem(storageKey(userId));
  const cached: WardrobeSnapshot | null = cachedRaw ? JSON.parse(cachedRaw) : null;
  const cachedMissingMetadata = isWardrobeMetadataMissing(cached);

  const headers: Record<string, string> = {
    Authorization: `Bearer ${token}`,
  };

  // Skip conditional request when we know the cached data is missing new metadata fields
  if (cached?.version && !cachedMissingMetadata) {
    headers["If-None-Match"] = `W/"${cached.version}"`;
  }

  const response = await fetch(API_ENDPOINTS.USER.GET_WARDROBE_RAW(userId), {
    method: "GET",
    headers,
  });

  if (response.status === 304 && cached && !cachedMissingMetadata) {
    return cached;
  }

  // If cached metadata was incomplete but server still returned 304 (edge caches),
  // force a refetch without ETag to get the new fields.
  if (response.status === 304 && cachedMissingMetadata) {
    const freshResponse = await fetch(API_ENDPOINTS.USER.GET_WARDROBE_RAW(userId), {
      method: "GET",
      headers: { Authorization: `Bearer ${token}` },
    });

    if (!freshResponse.ok) {
      throw new Error("Failed to fetch wardrobe");
    }

    const freshData = await freshResponse.json();
    const freshSnapshot: WardrobeSnapshot = {
      wardrobe: freshData?.wardrobe ?? [],
      lastModified: freshData?.lastModified,
      version: freshData?.version,
      cachedAt: Date.now(),
    };

    localStorage.setItem(storageKey(userId), JSON.stringify(freshSnapshot));
    return freshSnapshot;
  }

  if (!response.ok) {
    throw new Error("Failed to fetch wardrobe");
  }

  const data = await response.json();
  const snapshot: WardrobeSnapshot = {
    wardrobe: data?.wardrobe ?? [],
    lastModified: data?.lastModified,
    version: data?.version,
    cachedAt: Date.now(),
  };

  localStorage.setItem(storageKey(userId), JSON.stringify(snapshot));
  return snapshot;
};
