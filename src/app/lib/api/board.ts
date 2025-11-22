/**
 * Board API Service
 * 
 * API calls for board and history management
 */

import { API_ENDPOINTS, getAuthHeaders } from './config';
import { HistoryBoardImage, HistoryBoardImageInfo } from '../../types/board';

/**
 * Get history board images for a user
 * @param userId - The user ID
 * @param urlExpiryMinutes - Optional URL expiry time in minutes (default: 60)
 * @param token - Authentication token
 * @returns Array of history board image URLs
 */
export const getHistoryBoardImages = async (
  userId: number,
  token: string,
  urlExpiryMinutes: number = 60
): Promise<HistoryBoardImage[]> => {
  try {
    const response = await fetch(
      API_ENDPOINTS.BOARD.GET_HISTORY_BOARD_IMAGES(userId, urlExpiryMinutes),
      {
        method: 'GET',
        headers: getAuthHeaders(token),
      }
    );
    
    if (!response.ok) {
      throw new Error(`Failed to fetch history: ${response.statusText}`);
    }

    const data = await response.json();
    return data;
  } catch (error) {
    console.error('Error fetching history board images:', error);
    throw error;
  }
};

/**
 * Get history board image details with associated items
 * @param boardId - The history board image ID
 * @param token - Authentication token
 * @returns History board image info with associated items
 */
export const getHistoryBoardImageInfo = async (
  boardId: number,
  token: string
): Promise<HistoryBoardImageInfo> => {
  try {
    const response = await fetch(
      API_ENDPOINTS.BOARD.GET_HISTORY_BOARD_IMAGES_INFO(boardId),
      {
        method: 'GET',
        headers: getAuthHeaders(token),
      }
    );
    
    if (!response.ok) {
      throw new Error(`Failed to fetch image info: ${response.statusText}`);
    }

    const data = await response.json();
    return data;
  } catch (error) {
    console.error('Error fetching history board image info:', error);
    throw error;
  }
};
