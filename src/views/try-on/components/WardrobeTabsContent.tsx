'use client'

import React, { useState, useEffect } from 'react'
import Box from '@mui/material/Box'
import Typography from '@mui/material/Typography'
import Button from '@mui/material/Button'
import TextField from '@mui/material/TextField'
import InputAdornment from '@mui/material/InputAdornment'
import Tabs from '@mui/material/Tabs'
import Tab from '@mui/material/Tab'
import Stack from '@mui/material/Stack'
import CircularProgress from '@mui/material/CircularProgress'
import Pagination from '@mui/material/Pagination'
import type { WardrobeItem, Outfit } from '@/types/wardrobe.type'
import { wardrobeService } from '@/services/wardrobe.service'
import { useTranslation } from '@/@core/hooks/useTranslation'

interface WardrobeTabsContentProps {
  userId?: number | string
  onItemSelect?: (item: WardrobeItem) => void
  onOutfitSelect?: (outfit: Outfit) => void
  showUploadButton?: boolean
  compactMode?: boolean
  selectedItems?: WardrobeItem[]
  selectedOutfit?: Outfit | null
  defaultTab?: 0 | 1
}

export default function WardrobeTabsContent({
  userId,
  onItemSelect,
  onOutfitSelect,
  showUploadButton = false,
  compactMode = false,
  selectedItems = [],
  selectedOutfit = null,
  defaultTab = 0
}: WardrobeTabsContentProps) {
  const { t } = useTranslation()
  const [activeTab, setActiveTab] = useState<0 | 1>(defaultTab)
  const [searchQuery, setSearchQuery] = useState('')
  const [items, setItems] = useState<WardrobeItem[]>([])
  const [outfits, setOutfits] = useState<Outfit[]>([])
  const [loading, setLoading] = useState(true)

  // Pagination states
  const [itemsPage, setItemsPage] = useState(1)
  const [itemsTotalPages, setItemsTotalPages] = useState(1)
  const [outfitsPage, setOutfitsPage] = useState(1)
  const [outfitsTotalPages, setOutfitsTotalPages] = useState(1)
  const pageSize = 12

  useEffect(() => {
    if (userId) {
      fetchItems(1)
      fetchOutfits(1)
    } else {
      setLoading(false)
    }
  }, [userId])

  const fetchItems = async (page: number = 1) => {
    if (!userId) return

    try {
      setLoading(true)
      const response = await wardrobeService.getUserItems(Number(userId), page, pageSize)

      if (response?.data) {
        setItems(response.data)
        setItemsPage(response.pagination?.currentPage || 1)
        setItemsTotalPages(response.pagination?.totalPages || 1)
      } else {
        setItems([])
      }
    } catch (err) {
      console.error('Error fetching items:', err)
      setItems([])
    } finally {
      setLoading(false)
    }
  }

  const fetchOutfits = async (page: number = 1) => {
    if (!userId) return

    try {
      const response = await wardrobeService.getUserOutfits(Number(userId), page, pageSize)

      if (response?.data) {
        setOutfits(response.data)
        setOutfitsPage(response.pagination?.currentPage || 1)
        setOutfitsTotalPages(response.pagination?.totalPages || 1)
      } else {
        setOutfits([])
      }
    } catch (err) {
      console.error('Error fetching outfits:', err)
      setOutfits([])
    }
  }

  const filteredItems = items.filter(item => {
    if (!searchQuery) return true
    return (
      item.categoryName?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.comment?.toLowerCase().includes(searchQuery.toLowerCase())
    )
  })

  const filteredOutfits = outfits.filter(outfit => {
    if (!searchQuery.trim()) return true
    return outfit.name?.toLowerCase().includes(searchQuery.toLowerCase())
  })

  return (
    <Box
      id='intro-wardrobe-container'
      sx={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}
    >
      {/* Tabs */}
      <Box sx={{ borderBottom: 1, borderColor: 'divider', mb: 2, flexShrink: 0 }}>
        <Tabs value={activeTab} onChange={(_, newValue) => setActiveTab(newValue)}>
          <Tab label={t('tryOn.wardrobe.items')} />
          <Tab label={t('tryOn.wardrobe.outfits')} />
        </Tabs>
      </Box>

      {/* Search */}
      <TextField
        fullWidth
        size='small'
        placeholder={t('tryOn.wardrobe.search')}
        value={searchQuery}
        onChange={e => setSearchQuery(e.target.value)}
        InputProps={{
          startAdornment: (
            <InputAdornment position='start'>
              <i
                className='tabler-search'
                style={{ fontSize: '1.25rem', color: 'var(--mui-palette-text-secondary)' }}
              ></i>
            </InputAdornment>
          )
        }}
        sx={{ mb: 2, flexShrink: 0 }}
      />

      {/* Content */}
      <Box sx={{ flex: 1, overflow: 'auto', display: 'flex', flexDirection: 'column' }}>
        {loading ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', py: 8 }}>
            <CircularProgress />
          </Box>
        ) : (
          <>
            {activeTab === 0 && (
              <>
                {filteredItems.length > 0 ? (
                  <>
                    <Box id='intro-wardrobe-items' sx={{ flex: 1, overflow: 'auto', minHeight: 200 }}>
                      <Stack spacing={1.5}>
                        {filteredItems.map(item => {
                          const isSelected = selectedItems.some(s => s.id === item.id)

                          return (
                            <Box
                              key={item.id}
                              onClick={() => onItemSelect?.(item)}
                              sx={{
                                display: 'flex',
                                gap: 2,
                                alignItems: 'center',
                                cursor: 'pointer',
                                border: '1px solid',
                                borderColor: isSelected ? 'primary.main' : 'divider',
                                bgcolor: isSelected ? 'primary.lighterOpacity' : 'background.paper',
                                borderRadius: 2,
                                p: 1.5,
                                '&:hover': {
                                  boxShadow: 3,
                                  borderColor: 'primary.main'
                                }
                              }}
                            >
                              <Box
                                component='img'
                                src={item.imageUrl || item.imagePreview}
                                alt={item.categoryName}
                                sx={{ width: 72, height: 72, borderRadius: 1.5, objectFit: 'cover', flexShrink: 0 }}
                              />
                              <Box sx={{ flex: 1, minWidth: 0 }}>
                                <Typography variant='subtitle2' noWrap>
                                  {item.comment || item.categoryName || `Item #${item.id}`}
                                </Typography>
                                <Typography variant='body2' color='text.secondary' noWrap>
                                  {item.categoryName}
                                </Typography>
                                <Typography variant='caption' color='text.disabled'>
                                  {item.size || ''}
                                </Typography>
                              </Box>
                            </Box>
                          )
                        })}
                      </Stack>
                    </Box>
                    {/* Items Pagination */}
                    {itemsTotalPages > 1 && (
                      <Box
                        sx={{
                          display: 'flex',
                          justifyContent: 'center',
                          mt: 2,
                          pt: 2,
                          borderTop: 1,
                          borderColor: 'divider',
                          flexShrink: 0
                        }}
                      >
                        <Pagination
                          count={itemsTotalPages}
                          page={itemsPage}
                          onChange={(_, page) => fetchItems(page)}
                          size='small'
                        />
                      </Box>
                    )}
                  </>
                ) : (
                  <Box sx={{ textAlign: 'center', py: 8 }}>
                    <Typography variant='h6' color='text.secondary'>
                      {t('tryOn.wardrobe.noItems')}
                    </Typography>
                  </Box>
                )}
              </>
            )}

            {activeTab === 1 && (
              <>
                {filteredOutfits.length > 0 ? (
                  <>
                    <Box sx={{ flex: 1, overflow: 'auto' }}>
                      <Stack spacing={1.5}>
                        {filteredOutfits.map(outfit => {
                          const isSelected = selectedOutfit?.id === outfit.id

                          return (
                            <Box
                              key={outfit.id}
                              onClick={() => onOutfitSelect?.(outfit)}
                              sx={{
                                display: 'flex',
                                gap: 2,
                                alignItems: 'center',
                                cursor: 'pointer',
                                border: '1px solid',
                                borderColor: isSelected ? 'primary.main' : 'divider',
                                bgcolor: isSelected ? 'primary.lighterOpacity' : 'background.paper',
                                borderRadius: 2,
                                p: 1.5,
                                '&:hover': {
                                  boxShadow: 3,
                                  borderColor: 'primary.main'
                                }
                              }}
                            >
                              <Box
                                component='img'
                                src={outfit.imageUrl || outfit.imagePreview}
                                alt={outfit.name || 'Outfit'}
                                sx={{ width: 72, height: 72, borderRadius: 1.5, objectFit: 'cover', flexShrink: 0 }}
                              />
                              <Box sx={{ flex: 1, minWidth: 0 }}>
                                <Typography variant='subtitle2' noWrap>
                                  {outfit.name || t('tryOn.outfitStack.outfit')}
                                </Typography>
                                <Typography variant='body2' color='text.secondary' noWrap>
                                  {t('tryOn.wardrobe.items')}:{' '}
                                  {(outfit.itemIds && outfit.itemIds.length) || outfit.outfitSeasons?.length || '—'}
                                </Typography>
                              </Box>
                            </Box>
                          )
                        })}
                      </Stack>
                    </Box>
                    {/* Outfits Pagination */}
                    {outfitsTotalPages > 1 && (
                      <Box
                        sx={{
                          display: 'flex',
                          justifyContent: 'center',
                          mt: 2,
                          pt: 2,
                          borderTop: 1,
                          borderColor: 'divider',
                          flexShrink: 0
                        }}
                      >
                        <Pagination
                          count={outfitsTotalPages}
                          page={outfitsPage}
                          onChange={(_, page) => fetchOutfits(page)}
                          size='small'
                        />
                      </Box>
                    )}
                  </>
                ) : (
                  <Box sx={{ textAlign: 'center', py: 8 }}>
                    <Typography variant='h6' color='text.secondary'>
                      {t('tryOn.wardrobe.noOutfits')}
                    </Typography>
                  </Box>
                )}
              </>
            )}
          </>
        )}
      </Box>
    </Box>
  )
}
