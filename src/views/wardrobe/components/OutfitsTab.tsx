'use client'

import React from 'react'
import Box from '@mui/material/Box'
import Grid from '@mui/material/Grid'
import Typography from '@mui/material/Typography'
import Button from '@mui/material/Button'
import CircularProgress from '@mui/material/CircularProgress'
import Pagination from '@mui/material/Pagination'
import Card from '@mui/material/Card'
import CardContent from '@mui/material/CardContent'
import CardMedia from '@mui/material/CardMedia'
import Chip from '@mui/material/Chip'
import { useTheme } from '@mui/material/styles'
import { useTranslation } from '@/@core/hooks/useTranslation'
import type { Outfit } from '@/types/wardrobe.type'

interface OutfitsTabProps {
  outfits: Outfit[]
  loading: boolean
  page: number
  totalPages: number
  onPageChange: (page: number) => void
  onOutfitClick: (outfit: Outfit) => void
  onCreateOutfit: () => void
}

const PLACEHOLDER_IMAGE = '/placeholder.png'

const OutfitsTab: React.FC<OutfitsTabProps> = ({
  outfits,
  loading,
  page,
  totalPages,
  onPageChange,
  onOutfitClick,
  onCreateOutfit
}) => {
  const theme = useTheme()
  const { t } = useTranslation()

  const formatDate = (dateString?: string | null) => {
    if (!dateString) return ''
    const date = new Date(dateString)
    if (Number.isNaN(date.getTime())) return ''
    return date.toLocaleDateString(undefined, {
      day: 'numeric',
      month: 'short',
      year: 'numeric'
    })
  }

  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', p: 4 }}>
        <CircularProgress />
      </Box>
    )
  }

  if (outfits.length === 0) {
    return (
      <Box sx={{ textAlign: 'center', p: 4 }}>
        <Box
          sx={{
            width: 96,
            height: 96,
            bgcolor: theme => (theme.palette.mode === 'dark' ? 'rgba(255, 255, 255, 0.05)' : 'rgba(0, 0, 0, 0.04)'),
            borderRadius: '50%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            mx: 'auto',
            mb: 2,
            border: theme =>
              `1px solid ${theme.palette.mode === 'dark' ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.08)'}`
          }}
        >
          <i
            className='tabler-plus'
            style={{
              fontSize: 48,
              color: theme.palette.primary.main
            }}
          />
        </Box>
        <Typography variant='h6' gutterBottom>
          {t('tryOn.wardrobe.empty.outfits.title')}
        </Typography>
        <Typography variant='body2' color='text.secondary' sx={{ mb: 3 }}>
          {t('tryOn.wardrobe.empty.outfits.description')}
        </Typography>
        {/* <Button variant='contained' startIcon={<i className='tabler-plus' />} onClick={onCreateOutfit}>
          {t('tryOn.wardrobe.empty.outfits.action')}
        </Button> */}
      </Box>
    )
  }

  return (
    <Box>
      <Grid container spacing={3}>
        {outfits.map(outfit => (
          <Grid item xs={6} sm={4} md={3} lg={2} key={outfit.id}>
            <Card
              sx={{
                height: '100%',
                display: 'flex',
                flexDirection: 'column',
                cursor: 'pointer',
                transition: 'all 0.3s ease',
                '&:hover': {
                  transform: 'translateY(-4px)',
                  boxShadow: 6
                }
              }}
              onClick={() => onOutfitClick(outfit)}
            >
              <Box sx={{ position: 'relative', borderTopLeftRadius: 8, borderTopRightRadius: 8, overflow: 'hidden' }}>
                <CardMedia
                  component='img'
                  src={outfit.imageUrl || PLACEHOLDER_IMAGE}
                  alt={outfit.name || `Outfit #${outfit.id}`}
                  sx={{
                    width: '100%',
                    aspectRatio: '1/1',
                    objectFit: 'cover'
                  }}
                  onError={event => {
                    if (!event.currentTarget.src.includes(PLACEHOLDER_IMAGE)) {
                      event.currentTarget.src = PLACEHOLDER_IMAGE
                    }
                  }}
                />
              </Box>
              <CardContent sx={{ flexGrow: 1, display: 'flex', flexDirection: 'column', gap: 0.5 }}>
                <Typography variant='subtitle1' noWrap>
                  {outfit.name || `Outfit #${outfit.id}`}
                </Typography>
                {/* {outfit.comment && (
                  <Typography variant='body2' color='text.secondary' noWrap>
                    {outfit.comment}
                  </Typography>
                )} */}
                <Typography variant='caption' color='text.secondary'>
                  {formatDate(outfit.createdAt) || t('common.today')}
                </Typography>
                {outfit.outfitSeasons && outfit.outfitSeasons.length > 0 && (
                  <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5, mt: 1 }}>
                    {outfit.outfitSeasons.map(season => (
                      <Chip key={`${outfit.id}-${season}`} label={season} size='small' variant='outlined' />
                    ))}
                  </Box>
                )}
              </CardContent>
            </Card>
          </Grid>
        ))}
      </Grid>
      {totalPages > 1 && (
        <Box sx={{ display: 'flex', justifyContent: 'center', mt: 4 }}>
          <Pagination count={totalPages} page={page} onChange={(_e, page) => onPageChange(page)} />
        </Box>
      )}
    </Box>
  )
}

export default OutfitsTab
