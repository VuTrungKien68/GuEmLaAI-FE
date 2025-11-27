/**
 * Item Types
 * 
 * Type definitions for Item-related API responses and data models
 */

/**
 * Item Response Model
 * Matches the ItemResponseModel from the backend API
 * 
 * Backend now returns flat string arrays for seasons and colors (no circular references)
 */
export interface Item {
  id: number;
  categoryName: string;
  imagePreview: string;
  imageUrl: string | null; // Pre-signed Wasabi URL
  isPublic: boolean;
  isFavorite: boolean;
  comment: string | null;
  description?: string; // New attribute
  createdAt: string;
  updatedAt: string | null;
  itemSeasons: string[]; // Changed from ItemSeason[] to string[]
  itemColors: string[];  // Changed from ItemColor[] to string[]
  itemOccasions?: string[]; // New attribute
  size: string;
}

/**
 * Get User Items Response
 * Response from GET /api/Item/{userId}/items
 */
export type GetUserItemsResponse = Item[];
