import { ClientApi } from './client-api.service'
import type { HistoryBoardImage, HistoryBoardImageInfo } from '@/views/try-on/types'

class HistoryService {
  async getHistoryBoardImages(userId: number, urlExpiryMinutes: number = 60): Promise<HistoryBoardImage[]> {
    if (!userId) {
      return []
    }

    const response = await ClientApi.get<HistoryBoardImage[]>(
      `/Board/history/${userId}/images?urlExpiryMinutes=${urlExpiryMinutes}`
    )

    return response.getRaw().data || []
  }

  async getHistoryBoardImageInfo(boardId: number): Promise<HistoryBoardImageInfo> {
    const response = await ClientApi.get<HistoryBoardImageInfo>(`/Board/history/${boardId}`)

    return response.getRaw().data
  }
}

export const historyService = new HistoryService()

