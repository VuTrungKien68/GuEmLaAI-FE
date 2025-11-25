/**
 * Board Types
 * 
 * Type definitions for Board-related API responses and data models
 */

/**
 * Board Response Model
 * Matches the BoardResponseModel from the backend API
 */
export interface Board {
  id: number;
  title: string;
  description: string | null;
  createdAt: string;
  coverImageId: number | null;
  coverImageUrl: string | null; // Pre-signed Wasabi URL for the cover image
}

/**
 * Create Board Request
 */
export interface CreateBoardRequest {
  title: string;
  description?: string | null;
}

/**
 * Board with Images (for detailed board view)
 */
export interface BoardWithImages extends Board {
  boardImages?: BoardImage[];
  pinCount?: number;
}

/**
 * Board Image Model
 */
export interface BoardImage {
  id: number;
  boardId: number;
  picture: string;
  imageUrl?: string; // Pre-signed URL
  addedAt?: string;
}

/**
 * Board Image Response from GET /api/Board/{boardId}/images
 * This is the actual response format from the backend API
 */
export interface BoardImageResponse {
  id: number;
  fileName: string;
  url: string; // Pre-signed Wasabi URL
}

/**
 * History Board Response Model
 * Matches the HistoryBoardResponseModel from the backend API
 */
export interface HistoryBoard {
  id: number;
  userId: number;
  image: string;
  imageUrl: string; // Pre-signed Wasabi URL
  createdAt: string;
  expiredAt: string;
}

/**
 * History Board Image Response
 * Response from GET /api/Board/history/{userId}/images
 */
export interface HistoryBoardImage {
  id: number;
  fileName: string;
  url: string; // Pre-signed Wasabi URL
}

/**
 * Item Template in History Board Image Info
 */
export interface ItemTemplate {
  id: number;
  imagePreview: string;
  imageUrl: string; // Pre-signed Wasabi URL
  name: string;
  categoryCode: string;
}

/**
 * History Board Image Info Response
 * Response from GET /api/Board/history/{boardId}
 * Contains the items used in the generated image and the image URL
 */
export interface HistoryBoardImageInfo {
  id: number;
  url: string; // Pre-signed Wasabi URL for the generated image
  itemsTemplate: ItemTemplate[];
}

/**
 * Get User Boards Response
 * Combined response containing regular boards and the most recent history board
 */
export interface GetUserBoardsResponse {
  boards: Board[];
  historyBoard: HistoryBoard | null; // Single most recent history board
}

