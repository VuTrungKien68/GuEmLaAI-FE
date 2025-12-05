'use client'

import React, { useState, useEffect } from 'react'
import Dialog from '@mui/material/Dialog'
import DialogContent from '@mui/material/DialogContent'
import IconButton from '@mui/material/IconButton'
import Typography from '@mui/material/Typography'
import Box from '@mui/material/Box'
import CircularProgress from '@mui/material/CircularProgress'
import CardMedia from '@mui/material/CardMedia'
import Skeleton from '@mui/material/Skeleton'
import Alert from '@mui/material/Alert'
import Button from '@mui/material/Button'
import Card from '@mui/material/Card'
import CardContent from '@mui/material/CardContent'
import Chip from '@mui/material/Chip'
import Divider from '@mui/material/Divider'
import { ClientApi } from '@/services/client-api.service'

interface Outfit {
  id: number
  name?: string
  imageUrl?: string
}

interface CollectionDetail {
  id: number
  userId: number
  name: string
  description?: string | null
  imageCover?: string | null
  imageCoverUrl?: string | null
  isPublic: boolean
  createdAt: string
  updatedAt: string
  outfits: Outfit[]
}

interface PublicCollectionPreviewModalProps {
  open: boolean
  onClose: () => void
  collectionId: number | null
}

const PublicCollectionPreviewModal: React.FC<PublicCollectionPreviewModalProps> = ({
  open,
  onClose,
  collectionId
}) => {
  const [collection, setCollection] = useState<CollectionDetail | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Fetch collection details when modal opens and collectionId changes
  useEffect(() => {
    if (open && collectionId) {
      setLoading(true)
      setError(null)
      setCollection(null)

      const fetchCollectionDetails = async () => {
        try {
          const detailResponse = await ClientApi.get<CollectionDetail>(`/Collection/${collectionId}/details`)
          const rawResponse = detailResponse.getRaw()

          if (rawResponse.success && rawResponse.data) {
            setCollection(rawResponse.data)
          } else {
            setError('Failed to load collection details')
          }
        } catch (err) {
          setError('Failed to load collection')
        } finally {
          setLoading(false)
        }
      }

      fetchCollectionDetails()
    } else if (!open) {
      // Reset when modal closes
      setCollection(null)
      setLoading(false)
      setError(null)
    }
  }, [open, collectionId])

  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth='lg'
      fullWidth
      PaperProps={{
        sx: {
          borderRadius: 4,
          overflow: 'hidden',
          maxHeight: '90vh',
          boxShadow: '0 20px 60px rgba(0,0,0,0.3)'
        }
      }}
    >
      {/* Header */}
      <Box
        sx={{
          p: 3,
          borderBottom: '1px solid',
          borderColor: 'divider',
          background:
            'linear-gradient(to right, var(--mui-palette-primary-lighterOpacity), var(--mui-palette-error-lighterOpacity))',
          display: 'flex',
          alignItems: 'flex-start',
          justifyContent: 'space-between',
          gap: 2
        }}
      >
        <Box sx={{ flex: 1 }}>
          {loading ? (
            <>
              <Skeleton variant='text' width={200} height={32} sx={{ mb: 1 }} />
              <Skeleton variant='text' width={300} height={20} />
            </>
          ) : (
            <>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 1 }}>
                <Box
                  sx={{
                    width: 48,
                    height: 48,
                    borderRadius: 2,
                    bgcolor: 'primary.lighterOpacity',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0
                  }}
                >
                  <i className='tabler-layers text-primary' style={{ fontSize: '1.5rem' }}></i>
                </Box>
                <Box sx={{ flex: 1 }}>
                  <Typography variant='h5' fontWeight={700} color='text.primary' gutterBottom>
                    {collection?.name || 'Collection'}
                  </Typography>
                  {collection?.description && (
                    <Typography variant='body2' color='text.secondary'>
                      {collection.description}
                    </Typography>
                  )}
                </Box>
              </Box>
              {collection && (
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mt: 2 }}>
                  <Chip
                    icon={<i className='tabler-layers' style={{ fontSize: '1rem' }}></i>}
                    label={`${collection.outfits.length} ${collection.outfits.length === 1 ? 'Outfit' : 'Outfits'}`}
                    sx={{
                      bgcolor: 'primary.lighterOpacity',
                      color: 'primary.main',
                      fontWeight: 600,
                      border: '1px solid',
                      borderColor: 'primary.lightOpacity'
                    }}
                  />
                  <Chip
                    label='Public'
                    sx={{
                      bgcolor: 'primary.lighterOpacity',
                      color: 'primary.main',
                      fontWeight: 600,
                      border: '1px solid',
                      borderColor: 'primary.lightOpacity'
                    }}
                  />
                </Box>
              )}
            </>
          )}
        </Box>
        <IconButton
          onClick={onClose}
          sx={{
            bgcolor: 'background.paper',
            '&:hover': {
              bgcolor: 'action.hover'
            },
            flexShrink: 0
          }}
        >
          <i className='tabler-x'></i>
        </IconButton>
      </Box>

      {/* Content */}
      <DialogContent sx={{ p: 4, overflowY: 'auto', bgcolor: 'background.default' }}>
        {loading ? (
          <Box>
            <Box
              sx={{
                display: 'grid',
                gridTemplateColumns: {
                  xs: 'repeat(2, 1fr)',
                  sm: 'repeat(3, 1fr)',
                  md: 'repeat(4, 1fr)',
                  lg: 'repeat(5, 1fr)'
                },
                gap: 3
              }}
            >
              {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(i => (
                <Card key={i} sx={{ borderRadius: 3, overflow: 'hidden' }}>
                  <Skeleton variant='rectangular' width='100%' sx={{ aspectRatio: '1' }} />
                  <CardContent sx={{ p: 2 }}>
                    <Skeleton variant='text' width='80%' height={20} />
                  </CardContent>
                </Card>
              ))}
            </Box>
          </Box>
        ) : error ? (
          <Box sx={{ textAlign: 'center', py: 12 }}>
            <Box
              sx={{
                width: 80,
                height: 80,
                borderRadius: '50%',
                bgcolor: 'error.lighterOpacity',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                mx: 'auto',
                mb: 3
              }}
            >
              <i className='tabler-alert-circle' style={{ fontSize: '2.5rem', color: 'var(--mui-palette-error-main)' }}></i>
            </Box>
            <Alert severity='error' sx={{ mb: 3, borderRadius: 2, maxWidth: 400, mx: 'auto' }}>
              {error}
            </Alert>
            <Button
              variant='contained'
              color='primary'
              onClick={() => collectionId && window.location.reload()}
              startIcon={<i className='tabler-refresh'></i>}
            >
              Try Again
            </Button>
          </Box>
        ) : collection && collection.outfits.length > 0 ? (
          <>
            {/* Section Header */}
            <Box sx={{ mb: 4 }}>
              <Divider sx={{ mb: 3 }}>
                <Chip
                  icon={<i className='tabler-layers'></i>}
                  label={`${collection.outfits.length} ${collection.outfits.length === 1 ? 'Outfit' : 'Outfits'}`}
                  sx={{
                    bgcolor: 'primary.lighterOpacity',
                    color: 'primary.main',
                    fontWeight: 700,
                    fontSize: '0.875rem',
                    px: 2
                  }}
                />
              </Divider>
            </Box>

            {/* Outfits Grid */}
            <Box
              sx={{
                display: 'grid',
                gridTemplateColumns: {
                  xs: 'repeat(2, 1fr)',
                  sm: 'repeat(3, 1fr)',
                  md: 'repeat(4, 1fr)',
                  lg: 'repeat(5, 1fr)'
                },
                gap: 3
              }}
            >
              {collection.outfits.map(outfit => (
                <Card
                  key={outfit.id}
                  sx={{
                    borderRadius: 3,
                    overflow: 'hidden',
                    border: '1px solid',
                    borderColor: 'divider',
                    cursor: 'pointer',
                    transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                    '&:hover': {
                      transform: 'translateY(-8px)',
                      boxShadow: '0 12px 24px rgba(0,0,0,0.15)',
                      borderColor: 'primary.main',
                      '& .outfit-image': {
                        transform: 'scale(1.08)'
                      }
                    }
                  }}
                >
                  {/* Outfit Image */}
                  <Box
                    sx={{
                      position: 'relative',
                      aspectRatio: '1',
                      overflow: 'hidden',
                      bgcolor: 'action.hover'
                    }}
                  >
                    {outfit.imageUrl ? (
                      <CardMedia
                        component='img'
                        image={outfit.imageUrl}
                        alt={outfit.name || 'Outfit'}
                        className='outfit-image'
                        sx={{
                          width: '100%',
                          height: '100%',
                          objectFit: 'cover',
                          transition: 'transform 0.5s cubic-bezier(0.4, 0, 0.2, 1)'
                        }}
                      />
                    ) : (
                      <Box
                        sx={{
                          width: '100%',
                          height: '100%',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          background:
                            'linear-gradient(135deg, var(--mui-palette-primary-lighterOpacity) 0%, var(--mui-palette-error-lighterOpacity) 100%)'
                        }}
                      >
                        <i className='tabler-layers' style={{ fontSize: '3rem', color: 'var(--mui-palette-text-disabled)' }}></i>
                      </Box>
                    )}
                    {/* Gradient Overlay */}
                    <Box
                      sx={{
                        position: 'absolute',
                        bottom: 0,
                        left: 0,
                        right: 0,
                        height: '50%',
                        background: 'linear-gradient(to top, rgba(0,0,0,0.4), transparent)',
                        pointerEvents: 'none',
                        opacity: 0,
                        transition: 'opacity 0.3s',
                        '&:hover': {
                          opacity: 1
                        }
                      }}
                    />
                  </Box>

                  {/* Outfit Info */}
                  {outfit.name && (
                    <CardContent sx={{ p: 2, pt: 1.5 }}>
                      <Typography
                        variant='body2'
                        fontWeight={600}
                        color='text.primary'
                        noWrap
                        sx={{
                          transition: 'color 0.2s',
                          '&:hover': {
                            color: 'primary.main'
                          }
                        }}
                      >
                        {outfit.name}
                      </Typography>
                    </CardContent>
                  )}
                </Card>
              ))}
            </Box>
          </>
        ) : (
          <Box sx={{ textAlign: 'center', py: 12 }}>
            <Box
              sx={{
                width: 100,
                height: 100,
                borderRadius: '50%',
                bgcolor: 'action.hover',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                mx: 'auto',
                mb: 3
              }}
            >
              <i className='tabler-layers' style={{ fontSize: '3.5rem', color: 'var(--mui-palette-action-disabled)' }}></i>
            </Box>
            <Typography variant='h6' fontWeight={600} color='text.secondary' gutterBottom>
              No outfits in this collection
            </Typography>
            <Typography variant='body2' color='text.disabled'>
              This collection doesn't have any outfits yet
            </Typography>
          </Box>
        )}
      </DialogContent>
    </Dialog>
  )
}

export default PublicCollectionPreviewModal

