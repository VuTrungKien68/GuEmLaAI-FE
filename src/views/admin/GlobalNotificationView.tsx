'use client'

import React, { useEffect, useState } from 'react'
import Box from '@mui/material/Box'
import Card from '@mui/material/Card'
import CardContent from '@mui/material/CardContent'
import Typography from '@mui/material/Typography'
import Button from '@mui/material/Button'
import TextField from '@mui/material/TextField'
import Dialog from '@mui/material/Dialog'
import DialogTitle from '@mui/material/DialogTitle'
import DialogContent from '@mui/material/DialogContent'
import DialogActions from '@mui/material/DialogActions'
import Table from '@mui/material/Table'
import TableBody from '@mui/material/TableBody'
import TableCell from '@mui/material/TableCell'
import TableContainer from '@mui/material/TableContainer'
import TableHead from '@mui/material/TableHead'
import TableRow from '@mui/material/TableRow'
import CircularProgress from '@mui/material/CircularProgress'
import Alert from '@mui/material/Alert'
import Chip from '@mui/material/Chip'
import MenuItem from '@mui/material/MenuItem'
import Select from '@mui/material/Select'
import FormControl from '@mui/material/FormControl'
import InputLabel from '@mui/material/InputLabel'
import IconButton from '@mui/material/IconButton'
import { useTheme } from '@mui/material/styles'
import { useAdminAuth } from '@/@core/hooks/useAdminAuth'
import { notificationService } from '@/services/notification.service'
import type { GlobalNotification, SendGlobalNotificationRequest } from '@/types/notification.type'
import { NotificationType } from '@/types/notification.type'
import { showSuccessToast, showErrorToast } from '@/services/toast.service'
import { useTranslation } from '@/@core/hooks/useTranslation'

const GlobalNotificationView: React.FC = () => {
  const theme = useTheme()
  const { t } = useTranslation()
  const { isAdmin, user } = useAdminAuth()

  // State
  const [notifications, setNotifications] = useState<GlobalNotification[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [createLoading, setCreateLoading] = useState(false)

  // Form state
  const [formData, setFormData] = useState<SendGlobalNotificationRequest>({
    content: '',
    type: NotificationType.SYSTEM
  })

  useEffect(() => {
    if (user?.accessToken && isAdmin) {
      loadNotifications()
    }
  }, [user, isAdmin])

  const loadNotifications = async () => {
    if (!user?.accessToken) return

    setLoading(true)
    setError(null)

    try {
      const data = await notificationService.getGlobalNotifications(false, 100)
      setNotifications(data)
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to load notifications'
      setError(errorMessage)
      showErrorToast(errorMessage)
    } finally {
      setLoading(false)
    }
  }

  const handleCreateNotification = async () => {
    if (!user?.accessToken) return

    if (!formData.content.trim()) {
      showErrorToast('Content is required')
      return
    }

    setCreateLoading(true)

    try {
      const newNotification = await notificationService.sendGlobalNotification(formData)
      setNotifications([newNotification, ...notifications])
      setFormData({ content: '', type: NotificationType.SYSTEM })
      setShowCreateModal(false)
      showSuccessToast('Global notification created successfully')
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to create notification'
      showErrorToast(errorMessage)
    } finally {
      setCreateLoading(false)
    }
  }

  const handleToggleActive = async (id: number, currentStatus: boolean) => {
    if (!user?.accessToken) return

    try {
      const newStatus = !currentStatus
      await notificationService.setGlobalNotificationStatus(id, newStatus)
      setNotifications(
        notifications.map(n =>
          n.id === id ? { ...n, isRead: newStatus } : n
        )
      )
      showSuccessToast(`Notification ${newStatus ? 'deactivated' : 'activated'}`)
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to update notification'
      showErrorToast(errorMessage)
    }
  }

  const handleDeleteNotification = async (id: number) => {
    if (!user?.accessToken) return

    if (!window.confirm('Are you sure you want to delete this notification?')) {
      return
    }

    try {
      await notificationService.deleteGlobalNotification(id)
      setNotifications(notifications.filter(n => n.id !== id))
      showSuccessToast('Notification deleted successfully')
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to delete notification'
      showErrorToast(errorMessage)
    }
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    })
  }

  if (!isAdmin) {
    return (
      <Box sx={{ p: 3 }}>
        <Alert severity="error">You don't have permission to access this page</Alert>
      </Box>
    )
  }

  return (
    <Box sx={{ p: 3 }}>
      <Box sx={{ mb: 3, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <Typography variant="h4" sx={{ fontWeight: 600 }}>
          Global Notifications Management
        </Typography>
        <Button
          variant="contained"
          color="primary"
          onClick={() => setShowCreateModal(true)}
        >
          Create Notification
        </Button>
      </Box>

      {error && (
        <Alert severity="error" sx={{ mb: 3 }}>
          {error}
        </Alert>
      )}

      <Card>
        <CardContent>
          {loading ? (
            <Box sx={{ display: 'flex', justifyContent: 'center', p: 3 }}>
              <CircularProgress />
            </Box>
          ) : notifications.length === 0 ? (
            <Typography color="textSecondary" sx={{ textAlign: 'center', p: 3 }}>
              No notifications yet
            </Typography>
          ) : (
            <TableContainer>
              <Table>
                <TableHead>
                  <TableRow sx={{ backgroundColor: theme.palette.mode === 'dark' ? 'rgba(255, 255, 255, 0.05)' : 'rgba(0, 0, 0, 0.02)' }}>
                    <TableCell>Content</TableCell>
                    <TableCell>Type</TableCell>
                    <TableCell>Status</TableCell>
                    <TableCell>Created</TableCell>
                    <TableCell align="right">Actions</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {notifications.map(notification => (
                    <TableRow key={notification.id}>
                      <TableCell>
                        <Typography variant="body2" sx={{ maxWidth: 300, wordBreak: 'break-word' }}>
                          {notification.content}
                        </Typography>
                      </TableCell>
                      <TableCell>
                        <Chip
                          label={notification.type as string}
                          size="small"
                          color={notification.type === NotificationType.SYSTEM ? 'primary' : 'default'}
                          variant="outlined"
                        />
                      </TableCell>
                      <TableCell>
                        <Chip
                          label={notification.isRead ? 'Inactive' : 'Active'}
                          size="small"
                          color={notification.isRead ? 'default' : 'success'}
                          variant={notification.isRead ? 'outlined' : 'filled'}
                          onClick={() => handleToggleActive(notification.id, notification.isRead)}
                          sx={{ cursor: 'pointer' }}
                        />
                      </TableCell>
                      <TableCell>
                        <Typography variant="caption">
                          {formatDate(notification.createdAt)}
                        </Typography>
                      </TableCell>
                      <TableCell align="right">
                        <IconButton
                          size="small"
                          color="error"
                          onClick={() => handleDeleteNotification(notification.id)}
                          title="Delete notification"
                        >
                          <i className='tabler-trash' style={{ fontSize: '18px' }} />
                        </IconButton>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          )}
        </CardContent>
      </Card>

      {/* Create Notification Dialog */}
      <Dialog open={showCreateModal} onClose={() => setShowCreateModal(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Create Global Notification</DialogTitle>
        <DialogContent sx={{ pt: 2 }}>
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
            <TextField
              label="Content"
              multiline
              rows={4}
              fullWidth
              value={formData.content}
              onChange={e => setFormData({ ...formData, content: e.target.value })}
              placeholder="Enter notification content..."
              variant="outlined"
            />
            <FormControl fullWidth>
              <InputLabel>Type</InputLabel>
              <Select
                value={formData.type || NotificationType.SYSTEM}
                onChange={e => setFormData({ ...formData, type: e.target.value as NotificationType })}
                label="Type"
              >
                {Object.keys(NotificationType)
                  .filter(key => isNaN(Number(key)))
                  .map((key, index) => (
                    <MenuItem key={`${key}-${index}`} value={NotificationType[key as keyof typeof NotificationType]}>
                      {key}
                    </MenuItem>
                  ))}
              </Select>
            </FormControl>
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setShowCreateModal(false)}>Cancel</Button>
          <Button
            onClick={handleCreateNotification}
            variant="contained"
            disabled={createLoading || !formData.content.trim()}
          >
            {createLoading ? <CircularProgress size={24} /> : 'Create'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  )
}

export default GlobalNotificationView
