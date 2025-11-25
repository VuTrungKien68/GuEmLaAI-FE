export interface PublicOutfitResponse {
  id: number;
  name: string;
  description?: string;
  imageUrl: string;
  isActive: boolean;
  displayOrder: number;
  seasons: string[];
  createdAt: string;
  updatedAt?: string;
}

export interface PublicItemResponse {
  id: number;
  name: string;
  imageUrl: string;
  buyLink?: string;
  color?: string;
  displayOrder: number;
}

export interface PublicOutfitDetail extends PublicOutfitResponse {
  items: PublicItemResponse[];
}

// Request models
export interface SavePublicOutfitToWardrobeRequest {
  publicOutfitId: number;
  customName?: string;
}

export interface SavePublicItemToWardrobeRequest {
  publicItemId: number;
  categoryName?: string;
  seasons?: string[];
}

// Admin request models
export interface PublicOutfitCreateRequest {
  name: string;
  description?: string;
  imageFile: File;
  isActive: boolean;
  displayOrder: number;
  seasons?: string[];
}

export interface PublicOutfitUpdateRequest {
  name?: string;
  description?: string;
  imageFile?: File;
  isActive?: boolean;
  displayOrder?: number;
  seasons?: string[];
}

export interface PublicItemCreateRequest {
  name: string;
  imageFile: File;
  buyLink?: string;
  color?: string;
  displayOrder: number;
}

export interface PublicItemUpdateRequest {
  name?: string;
  imageFile?: File;
  buyLink?: string;
  color?: string;
  displayOrder?: number;
}