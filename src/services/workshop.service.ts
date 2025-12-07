import type { SaveTryOnOutfitRequest, SaveTryOnOutfitResponse } from '@/views/try-on/types'
import { ClientApi } from './client-api.service'

export interface GeminiTryOnRequest {
  Images: string[] // Array of filenames: [modelFileName, garment1FileName, garment2FileName, ...] or [modelFileName, outfitFileName]
  Prompt?: string
  PoseInstruction?: string
  OutfitStackItems?: string[] // Array of all item filenames currently in outfit stack (both associated and newly added)
}

export interface TryOnResponse {
  imageUrl: string
  fileName: string
  mimeType?: string
  historyBoardId?: number
}

export interface GeminiImageResponse {
  imageUrl?: string
  ImageBase64?: string
  fileName?: string
  mimeType?: string
}

export interface ModelPictureRequest {
  ImageBase64: string
}

export interface ModelPictureResponse {
  fileName: string
  imageUrl: string

}

class WorkshopService {
  /**
   * Gemini Try-On API - Multi image try-on
   */
  async geminiTryOn(data: GeminiTryOnRequest, endpoint: string = '/Workshop/multiTryOn'): Promise<TryOnResponse> {
    console.log('🎬 WorkshopService.geminiTryOn called with:')
    console.log('  Endpoint:', endpoint)
    console.log('  Data:', JSON.stringify(data, null, 2))
    console.log('  Images:', data.Images)
    console.log('  OutfitStackItems:', data.OutfitStackItems)
    console.log('  clothingItemIds:', (data as any).clothingItemIds)
    const response = await ClientApi.post<TryOnResponse>(endpoint, data)

    return response.getRaw().data
  }

  /**
   * Generate model enhancement
   */
  async generateModelEnhancement(data: GeminiTryOnRequest): Promise<GeminiImageResponse> {
    const response = await ClientApi.post<GeminiImageResponse>('/Workshop/backgroundGeminiImageGenerate', data)
    return response.getRaw().data
  }

  /**
   * Request pose variation
   */
  async requestPoseVariation(data: GeminiTryOnRequest): Promise<GeminiImageResponse> {
    const response = await ClientApi.post<GeminiImageResponse>('/Workshop/poseVariation', data)

    return response.getRaw().data
  }

  /**
   * Save model picture
   */
  async saveModelPicture(data: ModelPictureRequest): Promise<ModelPictureResponse> {
    const response = await ClientApi.post<ModelPictureResponse>('/Workshop/modelPicture', data)

    return response.getRaw().data
  }

  /**
   * Delete model picture
   */
  async deleteModelPicture(fileName: string): Promise<{ message: string }> {
    const response = await ClientApi.delete<{ message: string }>(`/Workshop/${encodeURIComponent(fileName)}`)

    return response.getRaw().data
  }

  /**
   * Save try-on result as outfit
   */
  async saveTryOnOutfit(data: SaveTryOnOutfitRequest): Promise<SaveTryOnOutfitResponse> {
    // console.log('💾 WorkshopService.saveTryOnOutfit called with:')
    // console.log('  HistoryBoardId:', data.HistoryBoardId)
    // console.log('  Name:', data.Name)
    // console.log('  Comment:', data.Comment)
    // console.log('  Seasons:', data.Seasons)
    // console.log('  IsFavorite:', data.IsFavorite)
    // console.log('  modelFileName:', data.modelFileName)
    // console.log('  ClothingItemIds:', data.ClothingItemIds)
    // console.log('  ClothingItemIds type:', typeof data.ClothingItemIds)
    // if (data.ClothingItemIds) {
    //   console.log('  ClothingItemIds.length:', data.ClothingItemIds.length)
    //   console.log('  ClothingItemIds values:', data.ClothingItemIds.map((id, idx) => `[${idx}]: ${id} (type: ${typeof id})`).join(', '))
    // }
    const response = await ClientApi.post<SaveTryOnOutfitResponse>('/Outfit/save-from-tryon', data)

    return response.getRaw().data
  }
}

export const workshopService = new WorkshopService()
