export interface TryOnWardrobeItem {
  id: string
  name: string
  url: string
}

export interface OutfitLayer {
  garment: TryOnWardrobeItem | null
  poseImages: Record<string, string>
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
  ClothingItemIds?: number[]
}

export interface SaveTryOnOutfitResponse {
  outfitId: number
  message: string
}

