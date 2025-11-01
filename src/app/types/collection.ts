/**
 * Collection Type Definitions
 *
 * Types for managing outfit collections
 */

import { Outfit } from './outfit';

/**
 * Collection Response Model
 * Matches the CollectionResponseModel from the backend API
 */
export interface Collection {
  id: number;
  userId: number;
  name: string;
  description?: string | null;
  imageCover?: string | null;
  imageCoverUrl?: string | null; // Pre-signed Wasabi URL
  isPublic: boolean;
  createdAt: string;
  updatedAt: string;
  outfitCount: number;
}

/**
 * Collection Detail Response Model
 * Includes the full list of outfits
 */
export interface CollectionDetail extends Collection {
  outfits: Outfit[];
}

/**
 * Create Collection Request
 */
export interface CreateCollectionRequest {
  name: string;
  description?: string;
  imageCoverFile?: File;
  isPublic: boolean;
}

/**
 * Update Collection Request
 */
export interface UpdateCollectionRequest {
  name?: string;
  description?: string;
  imageCoverFile?: File;
  isPublic?: boolean;
}

/**
 * Add Outfit to Collection Request
 */
export interface AddOutfitToCollectionRequest {
  outfitId: number;
}

/**
 * Get User Collections Response
 */
export interface GetUserCollectionsResponse {
  collections: Collection[];
}

/**
 * Get Public Collections Response (with pagination)
 */
export interface GetPublicCollectionsResponse {
  collections: Collection[];
  totalCount: number;
  pageNumber: number;
  pageSize: number;
}
