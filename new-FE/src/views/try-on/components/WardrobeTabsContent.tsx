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
import { Item, Outfit } from '@/types/wardrobe.type'
import { ClientApi } from '@/services/client-api.service'
import { useTranslation } from '@/@core/hooks/useTranslation'

interface WardrobeTabsContentProps {
  userId?: number | string
  onItemSelect?: (item: Item) => void
  onOutfitSelect?: (outfit: Outfit) => void
  showUploadButton?: boolean
  compactMode?: boolean
  selectedItems?: Item[]
  selectedOutfit?: Outfit | null
}

export default function WardrobeTabsContent({
  userId,
  onItemSelect,
  onOutfitSelect,
  showUploadButton = false,
  compactMode = false,
  selectedItems = [],
  selectedOutfit = null
}: WardrobeTabsContentProps) {
  const { t } = useTranslation()
  const [activeTab, setActiveTab] = useState<0 | 1>(0)
  const [searchQuery, setSearchQuery] = useState('')
  const [items, setItems] = useState<Item[]>([])
  const [outfits, setOutfits] = useState<Outfit[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (userId) {
      fetchItems()
      fetchOutfits()
    } else {
      setLoading(false)
    }
  }, [userId])

  const extractList = <T,>(payload: unknown): T[] => {
    if (Array.isArray(payload)) return payload
    if (payload && typeof payload === 'object') {
      const nested = (payload as { data?: unknown }).data
      if (Array.isArray(nested)) return nested as T[]
    }
    return []
  }

  const fetchItems = async () => {
    if (!userId) return
    try {
      setLoading(true)
      const response = await ClientApi.get<{ data?: Item[] } | Item[]>(`/Item/${userId}/items`)
      const data = response.getRaw().data
      setItems(extractList<Item>(data))
    } catch (err) {
      console.error('Error fetching items:', err)
      setItems([])
    } finally {
      setLoading(false)
    }
  }

  const fetchOutfits = async () => {
    if (!userId) return
    try {
      const response = await ClientApi.get<{ data?: Outfit[] } | Outfit[]>(`/Outfit/${userId}/outfits`)
      const data = response.getRaw().data
      setOutfits(extractList<Outfit>(data))
    } catch (err) {
      console.error('Error fetching outfits:', err)
      setOutfits([])
    }
  }

  const filteredItems = items.filter((item) => {
    if (!searchQuery) return true
    return (
      item.categoryName?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.comment?.toLowerCase().includes(searchQuery.toLowerCase())
    )
  })

  const filteredOutfits = outfits.filter((outfit) => {
    if (!searchQuery.trim()) return true
    return outfit.name?.toLowerCase().includes(searchQuery.toLowerCase())
  })

  return (
    <Box sx={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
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
        onChange={(e) => setSearchQuery(e.target.value)}
        InputProps={{
          startAdornment: (
            <InputAdornment position='start'>
              <i className='tabler-search' style={{ fontSize: '1.25rem', color: 'var(--mui-palette-text-secondary)' }}></i>
            </InputAdornment>
          )
        }}
        sx={{ mb: 2, flexShrink: 0 }}
      />

      {/* Content */}
      <Box sx={{ flex: 1, overflow: 'auto' }}>
        {loading ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', py: 8 }}>
            <CircularProgress />
          </Box>
        ) : (
          <>
            {activeTab === 0 && (
              <>
                {filteredItems.length > 0 ? (
                  <Stack spacing={1.5}>
                    {filteredItems.map((item) => {
                      const isSelected = selectedItems.some((s) => s.id === item.id)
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
                  <Stack spacing={1.5}>
                    {filteredOutfits.map((outfit) => {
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

