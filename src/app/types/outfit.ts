/**
 * Outfit Type Definitions
 * 
 * Updated to match OutfitResponseModel from backend
 */

/**
 * Outfit Response Model
 * Matches the OutfitResponseModel from the backend API
 * 
 * Backend returns flat string arrays for seasons (no circular references)
 */
export interface Outfit {
  id: number;
  name?: string | null;
  imagePreview: string;
  imageUrl: string | null; // Pre-signed Wasabi URL
  isPublic: boolean;
  isFavorite: boolean;
  comment?: string | null;
  createdAt: string;
  updatedAt?: string | null;
  outfitSeasons: string[]; // Changed from OutfitSeason[] to string[]
  jsonTemplate?: string | null;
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
