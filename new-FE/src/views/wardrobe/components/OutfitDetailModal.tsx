'use client'

import React, { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import Dialog from '@mui/material/Dialog'
import DialogTitle from '@mui/material/DialogTitle'
import DialogContent from '@mui/material/DialogContent'
import DialogActions from '@mui/material/DialogActions'
import Button from '@mui/material/Button'
import Box from '@mui/material/Box'
import Typography from '@mui/material/Typography'
import Grid from '@mui/material/Grid'
import Chip from '@mui/material/Chip'
import IconButton from '@mui/material/IconButton'
import CircularProgress from '@mui/material/CircularProgress'
import { useTheme } from '@mui/material/styles'
import type { Outfit, WardrobeItem } from '@/types/wardrobe.type'
import { useTranslation } from '@/@core/hooks/useTranslation'
import { loadItemData, getCategoryVietnameseName } from '@/utils/itemData'
import { wardrobeService } from '@/services/wardrobe.service'
import { showErrorToast } from '@/services/toast.service'

interface OutfitDetailModalProps {
  open: boolean
  onClose: () => void
  outfit: Outfit | null
  items: WardrobeItem[]
  loading?: boolean
  onDeleteSuccess?: (outfitId: number) => void
}

const OutfitDetailModal: React.FC<OutfitDetailModalProps> = ({
  open,
  onClose,
  outfit,
  items,
  loading = false,
  onDeleteSuccess
}) => {
  const router = useRouter()
  const theme = useTheme()
  const { t } = useTranslation()
  const [itemMetadata, setItemMetadata] = useState<any | null>(null)
  const [isDeleting, setIsDeleting] = useState(false)

  useEffect(() => {
    loadItemData()
      .then(setItemMetadata)
      .catch(error => {
        console.error('Failed to load item metadata:', error)
      })
  }, [])

  const resolveCategoryName = (category: string) => {
    if (!itemMetadata) return category

    return getCategoryVietnameseName(itemMetadata, category)
  }

  if (!outfit) return null

  const handleEdit = () => {
    onClose()
    router.push(`/wardrobe/outfit?outfitId=${outfit.id}`)
  }

  const handleDelete = async () => {
    if (!outfit || isDeleting) return

    const confirmed = window.confirm(t('tryOn.wardrobe.modals.outfitDetail.deleteConfirm') || 'Delete this outfit?')
    if (!confirmed) return

    try {
      setIsDeleting(true)
      await wardrobeService.deleteOutfit(outfit.id)
      onDeleteSuccess?.(outfit.id)
      onClose()
    } catch (error) {
      console.error('Error deleting outfit:', error)
      showErrorToast(t('tryOn.wardrobe.errors.deleteOutfit') || 'Failed to delete outfit')
    } finally {
      setIsDeleting(false)
    }
  }

  return (
    <Dialog open={open} onClose={onClose} maxWidth='md' fullWidth>
      <DialogTitle>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <Typography variant='h5'>{outfit.name || `Outfit #${outfit.id}`}</Typography>
          <IconButton onClick={onClose} size='small'>
            <i className='tabler-x' />
          </IconButton>
        </Box>
      </DialogTitle>

      <DialogContent>
        {/* Preview Image */}
        <Box sx={{ mb: 3 }}>
          <Box
            sx={{
              position: 'relative',
              borderRadius: 3,
              overflow: 'hidden',
              border: theme => `1px solid ${theme.palette.divider}`,
              bgcolor: theme.palette.mode === 'dark' ? 'rgba(255,255,255,0.04)' : 'rgba(15,23,42,0.04)',
              minHeight: 320
            }}
          >
            {outfit.imageUrl ? (
              <Box
                component='img'
                src={outfit.imageUrl}
                alt={outfit.name || 'Outfit'}
                sx={{
                  width: '100%',
                  display: 'block',
                  objectFit: 'contain',
                  maxHeight: 480,
                  transition: 'opacity 0.3s ease',
                  opacity: loading ? 0.35 : 1
                }}
              />
            ) : (
              <Box
                sx={{
                  width: '100%',
                  aspectRatio: '1/1',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}
              >
                <Typography variant='body2' color='text.secondary'>
                  {t('tryOn.wardrobe.noItems')}
                </Typography>
              </Box>
            )}

            {loading && (
              <Box
                sx={{
                  position: 'absolute',
                  inset: 0,
                  zIndex: 2,
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 1,
                  backdropFilter: 'blur(4px)',
                  bgcolor: theme.palette.mode === 'dark' ? 'rgba(10,10,15,0.65)' : 'rgba(255,255,255,0.7)',
                  color: theme.palette.mode === 'dark' ? '#fff' : theme.palette.text.primary
                }}
              >
                <CircularProgress color='inherit' />
                <Typography variant='body2' fontWeight={600} textAlign='center'>
                  {t('tryOn.wardrobe.modals.outfitDetail.loading')}
                </Typography>
              </Box>
            )}

            {/* Edit Button */}
            <Button
              variant='contained'
              startIcon={<i className='tabler-pencil' />}
              onClick={handleEdit}
              sx={{
                position: 'absolute',
                top: 16,
                right: 16,
                display: { xs: 'flex', md: 'none' }
              }}
            >
              {t('tryOn.wardrobe.modals.outfitDetail.edit')}
            </Button>
          </Box>

          {/* Outfit Details */}
          <Box sx={{ mb: 3 }}>
            {outfit.comment && (
              <Box sx={{ mb: 2 }}>
                <Typography variant='subtitle2' gutterBottom>
                  {t('tryOn.wardrobe.modals.outfitDetail.comment')}
                </Typography>
                <Typography variant='body2' color='text.secondary'>
                  {outfit.comment}
                </Typography>
              </Box>
            )}

            <Box sx={{ display: 'flex', gap: 2, mb: 2, flexWrap: 'wrap' }}>
              {outfit.isFavorite && (
                <Chip
                  icon={<i className='tabler-heart-filled' />}
                  label={t('tryOn.wardrobe.modals.outfitDetail.favorite')}
                  color='error'
                  size='small'
                />
              )}
              {outfit.isPublic && (
                <Chip
                  icon={<i className='tabler-world' />}
                  label={t('tryOn.wardrobe.modals.outfitDetail.public')}
                  color='primary'
                  size='small'
                />
              )}
            </Box>

            <Typography variant='caption' color='text.secondary'>
              {t('tryOn.wardrobe.modals.outfitDetail.created')}: {new Date(outfit.createdAt).toLocaleDateString()}
            </Typography>
          </Box>

          {/* Items in Outfit */}
          {outfit.itemIds && outfit.itemIds.length > 0 && (
            <Box sx={{ mt: 3, pt: 3, borderTop: 1, borderColor: 'divider' }}>
              <Typography variant='subtitle2' gutterBottom sx={{ mb: 2 }}>
                {t('tryOn.wardrobe.modals.outfitDetail.itemsInOutfit')} ({outfit.itemIds.length})
              </Typography>
              <Grid container spacing={2}>
                {outfit.itemIds.map((itemId: string | number) => {
                  const matchedItem = items.find(item => item.id === parseInt(itemId.toString()))

                  if (!matchedItem) return null

                  return (
                    <Grid item xs={6} sm={4} md={3} key={itemId}>
                      <Box
                        sx={{
                          cursor: 'pointer',
                          '&:hover': { opacity: 0.92 }
                        }}
                      >
                        <Box
                          sx={{
                            aspectRatio: '1/1',
                            borderRadius: 2,
                            overflow: 'hidden',
                            mb: 1,
                            border: `1px solid ${theme.palette.divider}`,
                            bgcolor: theme.palette.mode === 'dark' ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.03)',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            boxShadow: theme.palette.mode === 'dark' ? 6 : 2
                          }}
                        >
                          {matchedItem.imageUrl ? (
                            <Box
                              component='img'
                              src={matchedItem.imageUrl}
                              alt={matchedItem.categoryName}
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
                                justifyContent: 'center'
                              }}
                            >
                              <Typography variant='caption' color='text.secondary'>
                                No Image
                              </Typography>
                            </Box>
                          )}
                        </Box>
                        <Typography variant='body2' noWrap sx={{ fontWeight: 600, color: 'text.primary' }}>
                          {matchedItem.comment || resolveCategoryName(matchedItem.categoryName)}
                        </Typography>
                        <Typography variant='caption' color='text.secondary' noWrap>
                          {resolveCategoryName(matchedItem.categoryName)}
                        </Typography>
                      </Box>
                    </Grid>
                  )
                })}
              </Grid>
            </Box>
          )}
        </Box>
      </DialogContent>

      <DialogActions>
        <Button
          onClick={handleDelete}
          variant='outlined'
          color='error'
          startIcon={<i className='tabler-trash' />}
          disabled={isDeleting}
        >
          {isDeleting ? t('tryOn.wardrobe.modals.outfitDetail.deleting') : t('tryOn.wardrobe.modals.outfitDetail.delete')}
        </Button>
        <Button onClick={onClose} variant='contained'>
          {t('tryOn.wardrobe.modals.outfitDetail.close')}
        </Button>
        <Button
          onClick={handleEdit}
          variant='outlined'
          startIcon={<i className='tabler-pencil' />}
          sx={{ display: { xs: 'none', md: 'flex' } }}
        >
          {t('tryOn.wardrobe.modals.outfitDetail.edit')}
        </Button>
      </DialogActions>
    </Dialog>
  )
}

export default OutfitDetailModal
