import { LoginCredentials, RegisterData, RegisterResponse, User } from '../types/auth';
import { API_ENDPOINTS, getAuthHeaders, API_CONFIG } from './api';

// Google OAuth configuration
const GOOGLE_CLIENT_ID = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;

// Authentication service
export const authService = {
  async register(data: RegisterData): Promise<RegisterResponse> {
    const response = await fetch(API_ENDPOINTS.AUTH.REGISTER, {
      method: 'POST',
      headers: API_CONFIG.DEFAULT_HEADERS,
      body: JSON.stringify({
        username: data.username,
        password: data.password,
        confirmPassword: data.confirmPassword,
        email: data.email,
      }),
    });
    
    if (!response.ok) {
      const errorData = await response.text();
      throw new Error(errorData || 'Registration failed');
    }
    
    return response.json();
  },

  async login(credentials: LoginCredentials): Promise<User> {
    // TODO: Replace with actual login API call
    const response = await fetch(API_ENDPOINTS.AUTH.LOGIN, {
      method: 'POST',
      headers: API_CONFIG.DEFAULT_HEADERS,
      body: JSON.stringify(credentials),
    });
    
    if (!response.ok) {
      throw new Error('Login failed');
    }
    
    return response.json();
  },

  async loginWithGoogle(referralCode?: string | null): Promise<void> {
    // Simple redirect approach - let the backend handle everything
    // The key is to tell the backend to redirect back to our domain
    const returnUrl = encodeURIComponent(window.location.origin);
    
    // Build URL with optional referralCode parameter
    let url = `${API_ENDPOINTS.AUTH.GOOGLE_LOGIN}?returnUrl=${returnUrl}`;
    
    console.log('Google login URL:', url);

    // Add referralCode if it exists
    if (referralCode) {
      url += `&referralCode=${encodeURIComponent(referralCode)}`;
    }
    
    // Direct redirect to backend Google OAuth
    window.location.href = url;
  },

  async logout(): Promise<void> {
    // TODO: Replace with actual API call
    await fetch(API_ENDPOINTS.AUTH.LOGOUT, { method: 'POST' });
  },

  async getCurrentUser(): Promise<User | null> {
    // TODO: Replace with actual API call
    try {
      const response = await fetch(API_ENDPOINTS.AUTH.ME);
      if (response.ok) {
        return response.json();
      }
    } catch (error) {
      console.error('Failed to get current user:', error);
    }
    return null;
  },
};