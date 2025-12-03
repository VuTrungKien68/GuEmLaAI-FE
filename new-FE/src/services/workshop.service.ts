import type { SaveTryOnOutfitRequest, SaveTryOnOutfitResponse } from '@/views/try-on/types'
import { ClientApi } from './client-api.service'

export interface GeminiTryOnRequest {
  Images: string[] // Array of filenames: [modelFileName, garment1FileName, garment2FileName, ...] or [modelFileName, outfitFileName]
  Prompt?: string
  PoseInstruction?: string
}

export interface TryOnResponse {
  imageUrl: string
  fileName: string
  imageBase64?: string
  mimeType?: string
  historyBoardId?: number
}

export interface GeminiImageResponse {
  imageBase64: string
  mimeType?: string
  imageUrl?: string
  fileName?: string
}

export interface ModelPictureRequest {
  ImageBase64: string
}

export interface ModelPictureResponse {
  fileName: string
  imageUrl: string
  imageBase64: string
  mimeType?: string
}

class WorkshopService {
  /**
   * Gemini Try-On API - Multi image try-on
   */
  async geminiTryOn(data: GeminiTryOnRequest, endpoint: string = '/Workshop/multiTryOn'): Promise<TryOnResponse> {
    const response = await ClientApi.post<TryOnResponse>(endpoint, data)

    return response.getRaw().data
  }

  /**
   * Generate model enhancement
   */
  async generateModelEnhancement(data: GeminiTryOnRequest): Promise<GeminiImageResponse> {
    console.log('WorkshopService.generateModelEnhancement calling endpoint:', '/Workshop/backgroundGeminiImageGenerate')
    console.log('WorkshopService.generateModelEnhancement data keys:', Object.keys(data))
    if (data.Images) {
      console.log('WorkshopService.generateModelEnhancement Images count:', data.Images.length)
    }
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
   * Save try-on result as outfit
   */
  async saveTryOnOutfit(data: SaveTryOnOutfitRequest): Promise<SaveTryOnOutfitResponse> {
    const response = await ClientApi.post<SaveTryOnOutfitResponse>('/Outfit/save-from-tryon', data)

    return response.getRaw().data
  }
}

export const workshopService = new WorkshopService()
