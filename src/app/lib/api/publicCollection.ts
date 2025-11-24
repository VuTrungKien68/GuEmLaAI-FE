import { API_ENDPOINTS, getAuthHeaders } from './config';
import {
  PublicOutfitResponse,
  PublicOutfitDetail,
  SavePublicOutfitToWardrobeRequest,
  SavePublicItemToWardrobeRequest,
  PublicOutfitCreateRequest,
  PublicOutfitUpdateRequest,
  PublicItemCreateRequest,
  PublicItemUpdateRequest,
} from '@/app/types/publicCollection';

// ===== PUBLIC ENDPOINTS (For all users) =====

export const getPublicOutfits = async (): Promise<PublicOutfitResponse[]> => {
  const response = await fetch(API_ENDPOINTS.PUBLIC_COLLECTION.GET_OUTFITS);
  if (!response.ok) throw new Error('Failed to fetch public outfits');
  const data = await response.json();
  return data.data;
};

export const getPublicOutfitDetail = async (id: number): Promise<PublicOutfitDetail> => {
  const response = await fetch(API_ENDPOINTS.PUBLIC_COLLECTION.GET_OUTFIT_DETAIL(id));
  if (!response.ok) throw new Error('Failed to fetch outfit detail');
  return response.json();
};

export const saveOutfitToWardrobe = async (
  id: number,
  request: SavePublicOutfitToWardrobeRequest,
  token: string
): Promise<{ outfitId: number; message: string }> => {
  const response = await fetch(
    API_ENDPOINTS.PUBLIC_COLLECTION.SAVE_OUTFIT_TO_WARDROBE(id),
    {
      method: 'POST',
      headers: getAuthHeaders(token),
      body: JSON.stringify(request),
    }
  );
  if (!response.ok) throw new Error('Failed to save outfit to wardrobe');
  return response.json();
};

export const saveItemToWardrobe = async (
  id: number,
  request: SavePublicItemToWardrobeRequest,
  token: string
): Promise<{ itemId: number; message: string }> => {
  const response = await fetch(
    API_ENDPOINTS.PUBLIC_COLLECTION.SAVE_ITEM_TO_WARDROBE(id),
    {
      method: 'POST',
      headers: getAuthHeaders(token),
      body: JSON.stringify(request),
    }
  );
  if (!response.ok) throw new Error('Failed to save item to wardrobe');
  return response.json();
};

// ===== ADMIN ENDPOINTS =====

export const adminGetOutfits = async (token: string): Promise<PublicOutfitResponse[]> => {
  const response = await fetch(API_ENDPOINTS.PUBLIC_COLLECTION.ADMIN_GET_OUTFITS, {
    headers: getAuthHeaders(token),
  });
  if (!response.ok) throw new Error('Failed to fetch outfits');
  const data = await response.json();
  return data.data;
};

export const adminGetOutfitDetail = async (id: number, token: string): Promise<PublicOutfitDetail> => {
  const response = await fetch(
    API_ENDPOINTS.PUBLIC_COLLECTION.ADMIN_GET_OUTFIT_DETAIL(id),
    {
      headers: getAuthHeaders(token),
    }
  );
  if (!response.ok) throw new Error('Failed to fetch outfit detail');
  return response.json();
};

export const adminCreateOutfit = async (
  request: PublicOutfitCreateRequest,
  token: string
): Promise<{ outfitId: number; message: string }> => {
  const formData = new FormData();
  formData.append('Name', request.name);
  if (request.description) formData.append('Description', request.description);
  formData.append('ImageFile', request.imageFile);
  formData.append('IsActive', request.isActive.toString());
  formData.append('DisplayOrder', request.displayOrder.toString());
  if (request.seasons) {
    request.seasons.forEach((season) => formData.append('Seasons', season));
  }

  const response = await fetch(API_ENDPOINTS.PUBLIC_COLLECTION.ADMIN_CREATE_OUTFIT, {
    method: 'POST',
    headers: getAuthHeaders(token, true),
    body: formData,
  });
  if (!response.ok) throw new Error('Failed to create outfit');
  return response.json();
};

export const adminUpdateOutfit = async (
  id: number,
  request: PublicOutfitUpdateRequest,
  token: string
): Promise<{ message: string }> => {
  const formData = new FormData();
  if (request.name) formData.append('Name', request.name);
  if (request.description !== undefined) formData.append('Description', request.description);
  if (request.imageFile) formData.append('ImageFile', request.imageFile);
  if (request.isActive !== undefined) formData.append('IsActive', request.isActive.toString());
  if (request.displayOrder !== undefined) formData.append('DisplayOrder', request.displayOrder.toString());
  if (request.seasons) {
    request.seasons.forEach((season) => formData.append('Seasons', season));
  }

  const response = await fetch(API_ENDPOINTS.PUBLIC_COLLECTION.ADMIN_UPDATE_OUTFIT(id), {
    method: 'PUT',
    headers: getAuthHeaders(token, true),
    body: formData,
  });
  if (!response.ok) throw new Error('Failed to update outfit');
  return response.json();
};

export const adminDeleteOutfit = async (id: number, token: string): Promise<void> => {
  const response = await fetch(API_ENDPOINTS.PUBLIC_COLLECTION.ADMIN_DELETE_OUTFIT(id), {
    method: 'DELETE',
    headers: getAuthHeaders(token),
  });
  if (!response.ok) throw new Error('Failed to delete outfit');
};

export const adminAddItem = async (
  outfitId: number,
  request: PublicItemCreateRequest,
  token: string
): Promise<{ itemId: number; message: string }> => {
  const formData = new FormData();
  formData.append('Name', request.name);
  formData.append('ImageFile', request.imageFile);
  if (request.buyLink) formData.append('BuyLink', request.buyLink);
  if (request.color) formData.append('Color', request.color);
  formData.append('DisplayOrder', request.displayOrder.toString());

  const response = await fetch(API_ENDPOINTS.PUBLIC_COLLECTION.ADMIN_ADD_ITEM(outfitId), {
    method: 'POST',
    headers: getAuthHeaders(token, true),
    body: formData,
  });
  if (!response.ok) throw new Error('Failed to add item');
  return response.json();
};

export const adminUpdateItem = async (
  itemId: number,
  request: PublicItemUpdateRequest,
  token: string
): Promise<{ message: string }> => {
  const formData = new FormData();
  if (request.name) formData.append('Name', request.name);
  if (request.imageFile) formData.append('ImageFile', request.imageFile);
  if (request.buyLink !== undefined) formData.append('BuyLink', request.buyLink);
  if (request.color !== undefined) formData.append('Color', request.color);
  if (request.displayOrder !== undefined) formData.append('DisplayOrder', request.displayOrder.toString());

  const response = await fetch(API_ENDPOINTS.PUBLIC_COLLECTION.ADMIN_UPDATE_ITEM(itemId), {
    method: 'PUT',
    headers: getAuthHeaders(token, true),
    body: formData,
  });
  if (!response.ok) throw new Error('Failed to update item');
  return response.json();
};

export const adminDeleteItem = async (itemId: number, token: string): Promise<void> => {
  const response = await fetch(API_ENDPOINTS.PUBLIC_COLLECTION.ADMIN_DELETE_ITEM(itemId), {
    method: 'DELETE',
    headers: getAuthHeaders(token),
  });
  if (!response.ok) throw new Error('Failed to delete item');
};