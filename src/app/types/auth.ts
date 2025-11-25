export interface User {
  id: number;
  displayName: string;  // Changed from username to displayName to match API
  email?: string;
  role: number;
  accessToken?: string;
  avatar?: string;
  modelPicture?: string;
  modelPictureUrl?: string;
  provider?: 'email' | 'google' | 'github'; // Track auth provider
  
  itemUploadCount?: number;
  outfitUploadCount?: number;
  virtualTryOnUsedCount?: number;
  
  // Daily API call limits (real-time synced via SignalR)
  todayImageGeneratedCount?: number;     // Try-on generation count (limit: 5/day)
  todayModelPictureCreatedCount?: number; // Model enhancement count (limit: 1/day)
}

export interface LoginCredentials {
  email: string;
  password: string;
}

export interface RegisterData {
  username: string;
  password: string;
  confirmPassword: string;
  email: string;
}

export interface RegisterResponse {
  accessToken: string;
  displayName: string;  // Changed from username to displayName
  id: number;
  role: number;
}

export interface AuthState {
  user: User | null;
  isLoading: boolean;
  error: string | null;
}

export interface GoogleOAuthResponse {
  access_token: string;
  id_token: string;
  refresh_token?: string;
  expires_in: number;
}

export interface GoogleUserProfile {
  id: string;
  email: string;
  verified_email: boolean;
  name: string;
  given_name: string;
  family_name: string;
  picture: string;
  locale: string;
}
