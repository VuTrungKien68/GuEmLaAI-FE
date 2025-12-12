'use client'

import React, { useEffect, useState, useRef } from 'react'
import Box from '@mui/material/Box'
import Alert from '@mui/material/Alert'
import AlertTitle from '@mui/material/AlertTitle'
import * as signalR from '@microsoft/signalr'
import { useAuth } from '@/@core/contexts/AuthContext'
import { notificationService } from '@/services/notification.service'
import type { GlobalNotification } from '@/types/notification.type'
import { NotificationType } from '@/types/notification.type'
import { showErrorToast } from '@/services/toast.service'

interface GlobalNotificationsProps {
  limit?: number
}

const toWsUrl = (httpUrl?: string | null) => {
  if (!httpUrl) return null

  try {
    const url = new URL(httpUrl)
    url.protocol = url.protocol === 'https:' ? 'wss:' : 'ws:'
    return `${url.origin}/hubs/notifications`
  } catch (error) {
    console.error('Invalid API URL for SignalR:', error)
    return null
  }
}

const GlobalNotifications: React.FC<GlobalNotificationsProps> = ({ limit = 50 }) => {
  const { isAuthenticated, user } = useAuth()
  const [notifications, setNotifications] = useState<GlobalNotification[]>([])
  const connectionRef = useRef<signalR.HubConnection | null>(null)

  const apiUrl = process.env.NEXT_PUBLIC_API_URL
  const hubUrl = toWsUrl(apiUrl)

  // Setup SignalR connection for real-time notifications
  useEffect(() => {
    if (!isAuthenticated || !hubUrl) return

    const accessToken = typeof window !== 'undefined' ? localStorage.getItem('accessToken') : null
    if (!accessToken) return

    let cancelled = false

    const setupConnection = async () => {
      try {
        const connection = new signalR.HubConnectionBuilder()
          .withUrl(hubUrl, {
            accessTokenFactory: () => accessToken,
            skipNegotiation: true,
            transport: signalR.HttpTransportType.WebSockets,
            withCredentials: false,
            ...(typeof window === 'undefined' && {
              httpClient: {
                get: (url: string) => Promise.resolve({ statusCode: 200 } as any),
                post: (url: string) => Promise.resolve({ statusCode: 200 } as any),
                delete: (url: string) => Promise.resolve({ statusCode: 200 } as any),
                put: (url: string) => Promise.resolve({ statusCode: 200 } as any),
                patch: (url: string) => Promise.resolve({ statusCode: 200 } as any)
              }
            })
          })
          .withAutomaticReconnect([0, 0, 2000, 5000, 10000])
          .configureLogging(signalR.LogLevel.Information)
          .build()

        connection.on('ReceiveGlobalNotification', (payload: any) => {
          if (!cancelled && payload) {
            if (payload.isRead) {
              // Remove notification if it becomes inactive
              setNotifications(prev => prev.filter(n => n.id !== payload.id))
            } else {
              // Add notification if it's active
              const newNotif: GlobalNotification = {
                id: payload.id,
                userId: payload.userId,
                type: payload.type,
                content: payload.content,
                isRead: payload.isRead,
                createdAt: payload.createdAt,
                category: undefined
              }
              setNotifications(prev => [newNotif, ...prev].slice(0, limit))
            }
          }
        })

        await connection.start()

        if (!cancelled) {
          connectionRef.current = connection
        }
      } catch (error) {
        console.error('SignalR connection error:', error)
      }
    }

    setupConnection()

    return () => {
      cancelled = true
      if (connectionRef.current) {
        connectionRef.current.stop()
      }
    }
  }, [isAuthenticated, hubUrl, limit])

  // Load initial active notifications
  useEffect(() => {
    if (!isAuthenticated || !user?.accessToken) return

    const loadNotifications = async () => {
      try {
        const data = await notificationService.getGlobalNotifications(true, limit)
        setNotifications(data)
      } catch (err) {
        const errorMessage = err instanceof Error ? err.message : 'Failed to load notifications'
        showErrorToast(errorMessage)
      }
    }

    loadNotifications()
  }, [isAuthenticated, user?.accessToken, limit])

  const getSeverity = (type: NotificationType | string | number): 'success' | 'info' | 'warning' | 'error' => {
    const typeNum = typeof type === 'number' ? type : (typeof type === 'string' ? NotificationType[type as keyof typeof NotificationType] : type)
    switch (typeNum) {
      case NotificationType.SYSTEM:
        return 'info'
      case NotificationType.WELCOME:
        return 'success'
      case NotificationType.CREDIT:
        return 'success'
      case NotificationType.REFERRAL:
        return 'success'
      case NotificationType.PAYMENT:
        return 'warning'
      case NotificationType.REMINDER:
        return 'warning'
      default:
        return 'info'
    }
  }

  const getTypeLabel = (type: NotificationType | string | number): string => {
    const typeNum = typeof type === 'number' ? type : (typeof type === 'string' ? NotificationType[type as keyof typeof NotificationType] : type)
    const labels: Record<number, string> = {
      [NotificationType.SYSTEM]: 'System',
      [NotificationType.WELCOME]: 'Welcome',
      [NotificationType.CREDIT]: 'Credit',
      [NotificationType.REFERRAL]: 'Referral',
      [NotificationType.PAYMENT]: 'Payment',
      [NotificationType.REMINDER]: 'Reminder'
    }
    return labels[typeNum] || 'Notification'
  }

  if (!isAuthenticated || notifications.length === 0) {
    return null
  }

  return (
    <Box
      sx={{
        position: 'fixed',
        bottom: 24,
        left: '50%',
        transform: 'translateX(-50%)',
        zIndex: 1300,
        maxWidth: 500,
        display: 'flex',
        flexDirection: 'column',
        gap: 1.5,
        pointerEvents: 'none'
      }}
    >
      {notifications.map(notification => (
        <Alert
          key={notification.id}
          severity={getSeverity(notification.type)}
          sx={{
            mb: 1,
            boxShadow: '0 4px 20px rgba(0, 0, 0, 0.15)',
            borderRadius: 1.5,
            animation: 'slideIn 0.3s ease-in-out',
            '@keyframes slideIn': {
              from: {
                opacity: 0,
                transform: 'translateY(-20px)'
              },
              to: {
                opacity: 1,
                transform: 'translateY(0)'
              }
            }
          }}
        >
          <AlertTitle>{getTypeLabel(notification.type)}</AlertTitle>
          {notification.content}
        </Alert>
      ))}
    </Box>
  )
}
export default GlobalNotifications
