/**
 * Item Types
 * 
 * Type definitions for Item-related API responses and data models
 */

/**
 * Item Season Model
 */
export interface ItemSeason {
  id: number;
  itemId: number;
  season: string;
}

/**
 * Item Color Model
 */
export interface ItemColor {
  id: number;
  itemId: number;
  color: string;
}

/**
 * Item Size Model
 */
export interface ItemSize {
  id: number;
  itemId: number;
  size: string;
}

/**
 * Item Response Model
 * Matches the ItemResponseModel from the backend API
 */
export interface Item {
  id: number;
  categoryName: string;
  imagePreview: string;
  imageUrl: string | null; // Pre-signed Wasabi URL
  isPublic: boolean;
  isFavorite: boolean;
  comment: string | null;
  createdAt: string;
  updatedAt: string;
  itemSeasons: ItemSeason[];
  itemColors: ItemColor[];
  itemSizes: ItemSize[];
}

/**
 * Get User Items Response
 * Response from GET /api/Item/{userId}/items
 */
export type GetUserItemsResponse = Item[];
