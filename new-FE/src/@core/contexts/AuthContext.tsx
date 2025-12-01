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
    localStorage.removeItem('user')
    localStorage.removeItem('accessToken')
    localStorage.removeItem('authToken')
    localStorage.removeItem('userRole')
    ClientApi.setAccessToken('')
  }, [])

  // Load user from localStorage on mount
  useEffect(() => {
    const loadUser = () => {
      try {
        const storedUser = localStorage.getItem('user')
        const accessToken = localStorage.getItem('accessToken')

        if (storedUser && accessToken) {
          const userData = JSON.parse(storedUser)

          setUserState(userData)

          // Set access token for API calls
          ClientApi.setAccessToken(accessToken)
        } else {
          setUserState(null)
          ClientApi.setAccessToken('')
        }
      } catch (error) {
        console.error('Error loading user from localStorage:', error)
        setUserState(null)
        ClientApi.setAccessToken('')
      } finally {
        setIsLoading(false)
      }
    }

    loadUser()

    // Listen for storage changes (e.g., from other tabs)
    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === 'user' || e.key === 'accessToken') {
        loadUser()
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
      localStorage.setItem('user', JSON.stringify(userData))


      // Set access token for API calls
      if (userData.accessToken) {
        localStorage.setItem('accessToken', userData.accessToken)
        ClientApi.setAccessToken(userData.accessToken)
      }
    } else {
      localStorage.removeItem('user')
      localStorage.removeItem('accessToken')
      localStorage.removeItem('authToken')
      localStorage.removeItem('userRole')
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

