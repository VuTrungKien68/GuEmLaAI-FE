'use client'

import React from 'react'
import Dialog from '@mui/material/Dialog'
import DialogContent from '@mui/material/DialogContent'
import IconButton from '@mui/material/IconButton'
import Typography from '@mui/material/Typography'
import Box from '@mui/material/Box'
import CardMedia from '@mui/material/CardMedia'
import Card from '@mui/material/Card'
import CardContent from '@mui/material/CardContent'
import Chip from '@mui/material/Chip'
import Divider from '@mui/material/Divider'
import Skeleton from '@mui/material/Skeleton'

interface PublicOutfitCard {
  id: number
  name: string
  description?: string | null
  imageUrl?: string | null
  isActive?: boolean
  displayOrder?: number
  seasons?: string[]
  createdAt?: string
  updatedAt?: string | null
}

interface PublicCollectionPreviewModalProps {
  open: boolean
  onClose: () => void
  outfit: PublicOutfitCard | null
}

const PublicCollectionPreviewModal: React.FC<PublicCollectionPreviewModalProps> = ({ open, onClose, outfit }) => {
  const isLoading = open && !outfit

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
          {isLoading ? (
            <Skeleton variant='text' width={200} height={32} />
          ) : (
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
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
                <i className='tabler-sparkles text-primary' style={{ fontSize: '1.5rem' }}></i>
              </Box>
              <Box sx={{ flex: 1 }}>
                <Typography variant='h5' fontWeight={700} color='text.primary' gutterBottom>
                  {outfit?.name || 'Outfit'}
                </Typography>
                {outfit?.description && (
                  <Typography variant='body2' color='text.secondary'>
                    {outfit.description}
                  </Typography>
                )}
              </Box>
            </Box>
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
        {isLoading ? (
          <Card sx={{ borderRadius: 3, overflow: 'hidden', border: '1px solid', borderColor: 'divider' }}>
            <Skeleton variant='rectangular' width='100%' sx={{ aspectRatio: '1' }} />
            <CardContent sx={{ p: 2 }}>
              <Skeleton variant='text' width='60%' />
              <Skeleton variant='text' width='40%' />
            </CardContent>
          </Card>
        ) : outfit ? (
          <>
            <Box sx={{ mb: 3 }}>
              <Divider sx={{ mb: 2 }}>
                <Chip
                  icon={<i className='tabler-sparkles'></i>}
                  label='Outfit Preview'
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

            <Box sx={{ maxWidth: 420, mx: 'auto' }}>
              <Card
                sx={{
                  borderRadius: 3,
                  overflow: 'hidden',
                  border: '1px solid',
                  borderColor: 'divider'
                }}
              >
                <Box
                  sx={{
                    position: 'relative',
                    width: '100%',
                    aspectRatio: '3 / 4',
                    maxHeight: 560,
                    overflow: 'hidden',
                    bgcolor: 'background.default'
                  }}
                >
                  {outfit.imageUrl ? (
                    <CardMedia
                      component='img'
                      image={outfit.imageUrl}
                      alt={outfit.name || 'Outfit'}
                      sx={{
                        width: '100%',
                        height: '100%',
                        objectFit: 'cover'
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
                </Box>

                <CardContent sx={{ p: 3 }}>
                  <Typography variant='h6' fontWeight={700} color='text.primary' gutterBottom>
                    {outfit.name}
                  </Typography>
                  {outfit.description && (
                    <Typography variant='body2' color='text.secondary' sx={{ mb: 2 }}>
                      {outfit.description}
                    </Typography>
                  )}
                  <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
                    <Chip
                      label='Public'
                      size='small'
                      sx={{
                        bgcolor: 'primary.lighterOpacity',
                        color: 'primary.main',
                        fontWeight: 600,
                        border: '1px solid',
                        borderColor: 'primary.lightOpacity'
                      }}
                    />
                    {outfit.seasons?.slice(0, 3).map(season => (
                      <Chip key={season} label={season} size='small' variant='outlined' />
                    ))}
                    {outfit.seasons && outfit.seasons.length > 3 && (
                      <Chip label={`+${outfit.seasons.length - 3}`} size='small' variant='outlined' />
                    )}
                  </Box>
                </CardContent>
              </Card>
            </Box>
          </>
        ) : (
          <Card sx={{ borderRadius: 3, overflow: 'hidden', border: '1px dashed', borderColor: 'divider' }}>
            <CardContent sx={{ textAlign: 'center', py: 6 }}>
              <Typography variant='body1' fontWeight={600} color='text.secondary'>
                Không có outfit để hiển thị
              </Typography>
            </CardContent>
          </Card>
        )}
      </DialogContent>
    </Dialog>
  )
}

export default PublicCollectionPreviewModal

