/**
 * Outfit Type Definitions
 */

export interface OutfitSeason {
  id: number;
  outfitId: number;
  season: string;
}

export interface Outfit {
  id: number;
  name?: string;
  imagePreview: string;
  imageUrl: string | null; // Pre-signed Wasabi URL
  isPublic: boolean;
  isFavorite: boolean;
  comment?: string;
  createdAt: string;
  updatedAt?: string;
  outfitSeasons?: OutfitSeason[];
}

export interface OutfitCreateRequest {
  userId: number;
  name?: string;
  imageFile?: File; // PNG image from canvas
  jsonTemplate: string;
  isPublic: boolean;
  isFavorite: boolean;
  comment?: string;
  seasons?: string[];
}

export interface GetUserOutfitsResponse {
  outfits: Outfit[];
}
