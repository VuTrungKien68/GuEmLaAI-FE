export interface TryOnWardrobeItem {
  id: string
  name: string
  url: string
}

export interface PoseImage {
  url: string // Presigned URL for display
  fileName: string // Extracted filename (e.g., 'image.webp') for API calls
}

export interface OutfitLayer {
  garment: TryOnWardrobeItem | null
  poseImages: Record<string, PoseImage>
}

// Helper function to extract filename from presigned URL
export const extractFileNameFromUrl = (url: string): string => {
  if (!url) return ''
  return url.split('/').pop()?.split('?')[0] || url
}

export interface HistoryBoardImage {
  id: number
  fileName: string
  url: string
}

export interface ItemTemplate {
  id: number
  imagePreview: string
  imageUrl: string
  name: string
  categoryCode: string
}

export interface HistoryBoardImageInfo {
  id: number
  url: string
  itemsTemplate: ItemTemplate[]
}

export interface SaveTryOnOutfitRequest {
  HistoryBoardId: number
  Name?: string
  Comment?: string
  Seasons?: string[]
  IsFavorite?: boolean
  modelFileName?: string[]
  ClothingItemIds?: number[]
}

export interface SaveTryOnOutfitResponse {
  outfitId: number
  message: string
}

