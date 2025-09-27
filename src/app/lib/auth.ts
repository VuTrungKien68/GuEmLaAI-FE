import { LoginCredentials, RegisterData, RegisterResponse, User } from '../types/auth';

// Google OAuth configuration
const GOOGLE_CLIENT_ID = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;
const GOOGLE_REDIRECT_URI = process.env.NEXT_PUBLIC_GOOGLE_REDIRECT_URI || 'http://localhost:3000/api/auth/google/callback';

// Your API base URL
const API_BASE_URL = 'http://localhost:7016/api';

// Authentication service
export const authService = {
  async register(data: RegisterData): Promise<RegisterResponse> {
    const response = await fetch(`${API_BASE_URL}/Authentication/Register`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
      },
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
    const response = await fetch(`${API_BASE_URL}/Authentication/Login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(credentials),
    });
    
    if (!response.ok) {
      throw new Error('Login failed');
    }
    
    return response.json();
  },

  async loginWithGoogle(): Promise<void> {
    // Simple redirect approach - let the backend handle everything
    // The key is to tell the backend to redirect back to our domain
    const returnUrl = encodeURIComponent(window.location.origin);
    
    // Direct redirect to backend Google OAuth
    window.location.href = `https://localhost:7016/api/Authentication/login-google?returnUrl=${returnUrl}`;
  },

  async logout(): Promise<void> {
    // TODO: Replace with actual API call
    await fetch('/api/auth/logout', { method: 'POST' });
  },

  async getCurrentUser(): Promise<User | null> {
    // TODO: Replace with actual API call
    try {
      const response = await fetch('/api/auth/me');
      if (response.ok) {
        return response.json();
      }
    } catch (error) {
      console.error('Failed to get current user:', error);
    }
    return null;
  },
};