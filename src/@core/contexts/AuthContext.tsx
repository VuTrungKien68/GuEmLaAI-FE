'use client'

import type { ReactNode } from 'react';
import React, { createContext, useContext, useState, useEffect, useCallback } from 'react'
import type { IAccount } from '@/types/auth.type'
import { ClientApi } from '@/services/client-api.service'

interface AuthContextType {
  user: IAccount | null
  isAuthenticated: boolean
  isLoading: boolean
  setUser: (user: IAccount | null) => void
  logout: () => void
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

export const useAuth = () => {
  const context = useContext(AuthContext)

  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider')
  }

  return context
}

interface AuthProviderProps {
  children: ReactNode
}

export const AuthProvider: React.FC<AuthProviderProps> = ({ children }) => {
  const [user, setUserState] = useState<IAccount | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  const logout = useCallback(() => {
    setUserState(null)
    localStorage.removeItem('accessToken')
    ClientApi.setAccessToken('')
  }, [])

  // Load access token from localStorage on mount
  useEffect(() => {
    const loadToken = async () => {
      try {
        const accessToken = localStorage.getItem('accessToken')

        if (accessToken) {
          // Set access token for API calls
          ClientApi.setAccessToken(accessToken)

          // Fetch user profile from backend
          try {
            const response = await ClientApi.get<any>('/UserProfile/profile')
            const profileData = response.getRaw().data

            if (profileData) {
              // Create user object from profile data
              const userData: IAccount = {
                id: profileData.id || '',
                email: profileData.email || '',
                displayName: profileData.displayName || '',
                fullName: profileData.fullName || profileData.displayName || '',
                avatar: profileData.profilePictureUrl,
                role: profileData.role || 3,
                accessToken: accessToken,
                isActive: profileData.isActive !== false
              }
              setUserState(userData)
            } else {
              setUserState(null)
            }
          } catch (profileError) {
            console.warn('Failed to fetch user profile, will be null until explicitly set:', profileError)
            setUserState(null)
          }
        } else {
          setUserState(null)
          ClientApi.setAccessToken('')
        }
      } catch (error) {
        console.error('Error loading access token from localStorage:', error)
        setUserState(null)
        ClientApi.setAccessToken('')
      } finally {
        setIsLoading(false)
      }
    }

    loadToken()

    // Listen for storage changes (e.g., from other tabs)
    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === 'accessToken') {
        loadToken()
      }
    }

    window.addEventListener('storage', handleStorageChange)

    return () => {
      window.removeEventListener('storage', handleStorageChange)
    }
  }, [])

  const setUser = (userData: IAccount | null) => {
    setUserState(userData)

    if (userData) {
      // Set access token for API calls
      if (userData.accessToken) {
        localStorage.setItem('accessToken', userData.accessToken)
        ClientApi.setAccessToken(userData.accessToken)
      }
    } else {
      localStorage.removeItem('accessToken')
      ClientApi.setAccessToken('')
    }
  }

  useEffect(() => {
    ClientApi.setUnauthorizedHandler(logout)

    return () => {
      ClientApi.clearUnauthorizedHandler()
    }
  }, [logout])

  const value: AuthContextType = {
    user,
    isAuthenticated: !!user,
    isLoading,
    setUser,
    logout
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

