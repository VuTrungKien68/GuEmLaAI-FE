'use client'

import React, { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import TextField from '@mui/material/TextField'
import InputAdornment from '@mui/material/InputAdornment'
import Skeleton from '@mui/material/Skeleton'
import Box from '@mui/material/Box'
import { ClientApi } from '@/services/client-api.service'
import PublicCollectionPreviewModal from './PublicCollectionPreviewModal'

interface Outfit {
  id: number
  name?: string
  imageUrl?: string
}

interface Collection {
  id: number
  userId: number
  name: string
  description?: string | null
  imageCover?: string | null
  imageCoverUrl?: string | null
  isPublic: boolean
  createdAt: string
  updatedAt: string
  outfitCount: number
}

interface CollectionWithOutfits extends Collection {
  currentImageIndex: number
  outfits: Outfit[]
}

const PublicCollectionsSection: React.FC = () => {
  const router = useRouter()
  const [collections, setCollections] = useState<CollectionWithOutfits[]>([])
  const [loading, setLoading] = useState(true)
  const [selectedCollectionId, setSelectedCollectionId] = useState<number | null>(null)
  const [showPreviewModal, setShowPreviewModal] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')

  // Fetch public collections list only (no details)
  useEffect(() => {
    const fetchPublicCollections = async () => {
      try {
        setLoading(true)

        // Get the list of public collections
        ;(await ClientApi.get<Collection[]>('/Collection/public?pageNumber=1&pageSize=50')).onSuccess(
          publicCollections => {
            // API returns array directly
            if (!publicCollections || publicCollections.length === 0) {
              setCollections([])
              setLoading(false)
              return
            }

            // Filter collections with outfits and use cover image for display
            const collectionsWithOutfits = publicCollections
              .filter(c => c.outfitCount > 0)
              .map(collection => ({
                ...collection,
                currentImageIndex: 0,
                outfits: [] as Outfit[] // Empty array, will be loaded in modal
              }))

            setCollections(collectionsWithOutfits)
            setLoading(false)
          }
        ).onError(() => {
          setCollections([])
          setLoading(false)
        })
      } catch {
        setCollections([])
        setLoading(false)
      }
    }

    fetchPublicCollections()
  }, [])

  // Note: Slideshow removed since we're not loading outfit details upfront
  // Slideshow will be handled in the preview modal if needed

  const handleCollectionClick = (collectionId: number) => {
    setSelectedCollectionId(collectionId)
    setShowPreviewModal(true)
  }

  const handleClosePreviewModal = () => {
    setShowPreviewModal(false)
    setSelectedCollectionId(null)
  }

  // Filter collections by search query
  const filteredCollections = collections.filter(collection =>
    collection.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    collection.description?.toLowerCase().includes(searchQuery.toLowerCase())
  )

  if (loading) {
    return (
      <div id='public-collections' className='w-full border-b border-primary'>
        <div className='w-full px-4 sm:px-6 lg:px-8 py-12 sm:py-16 lg:py-20'>
          <div className='mb-8'>
            <h2 className='text-2xl font-bold mb-1 text-primary'>Public Collections</h2>
            <p className='text-sm mb-6' style={{ color: 'var(--mui-palette-text-secondary)' }}>
              Explore curated outfit collections from our community
            </p>
            <TextField
              fullWidth
              placeholder='Search collections...'
              disabled
              size='small'
              sx={{ maxWidth: '28rem' }}
              InputProps={{
                startAdornment: (
                  <InputAdornment position='start'>
                    <i className='tabler-search' style={{ color: 'var(--mui-palette-text-disabled)' }}></i>
                  </InputAdornment>
                )
              }}
            />
          </div>

          <div className='grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-6'>
            {[1, 2, 3, 4, 5].map(i => (
              <Box
                key={i}
                className='rounded-2xl shadow-sm overflow-hidden'
                sx={{ backgroundColor: 'var(--mui-palette-background-paper)' }}
              >
                <Skeleton variant='rectangular' width='100%' height={200} />
                <Box className='p-4 space-y-2'>
                  <Skeleton variant='text' width='75%' />
                  <Skeleton variant='text' width='50%' />
                </Box>
              </Box>
            ))}
          </div>
        </div>
      </div>
    )
  }

  return (
    <div
      id='public-collections'
      className='w-full border-b border-primary'
    >
      <div className='w-full px-4 sm:px-6 lg:px-8 py-12 sm:py-16 lg:py-20'>
        {/* Header Section */}
        <div className='mb-8'>
          <div className='flex items-center justify-between mb-6'>
            <div>
              <h2 className='text-2xl font-bold mb-1 text-primary'>Public Collections</h2>
              <p className='text-sm' style={{ color: 'var(--mui-palette-text-secondary)' }}>
                Explore curated outfit collections from our community
              </p>
            </div>
          </div>

          {/* Search Bar */}
          <TextField
            fullWidth
            placeholder='Search collections...'
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            size='small'
            sx={{ maxWidth: '28rem' }}
              InputProps={{
                startAdornment: (
                  <InputAdornment position='start'>
                    <i className='tabler-search' style={{ color: 'var(--mui-palette-text-disabled)' }}></i>
                  </InputAdornment>
                )
              }}
          />

          {/* Collection Count */}
          {filteredCollections.length > 0 && (
            <p className='text-sm mt-4' style={{ color: 'var(--mui-palette-text-secondary)' }}>
              <span className='font-semibold' style={{ color: 'var(--mui-palette-text-primary)' }}>
                {filteredCollections.length}
              </span>{' '}
              collections found
            </p>
          )}
        </div>

        {/* Collections Grid */}
        {filteredCollections.length > 0 ? (
          <div className='grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-6'>
            {filteredCollections.map(collection => (
              <div
                key={collection.id}
                onClick={() => handleCollectionClick(collection.id)}
                className='rounded-2xl shadow-lg hover:shadow-2xl transition-all cursor-pointer group overflow-hidden transform hover:scale-105 duration-300'
                style={{ backgroundColor: 'var(--mui-palette-background-paper)' }}
              >
                {/* Collection Cover Image */}
                <div
                  className='relative aspect-square overflow-hidden'
                  style={{
                    background:
                      'linear-gradient(to bottom right, var(--mui-palette-primary-lighterOpacity), var(--mui-palette-error-lighterOpacity))'
                  }}
                >
                  {collection.imageCoverUrl ? (
                    <img
                      src={collection.imageCoverUrl}
                      alt={collection.name}
                      className='w-full h-full object-cover group-hover:scale-105 transition-transform duration-300'
                    />
                  ) : (
                    <div className='w-full h-full flex items-center justify-center'>
                      <i className='tabler-layers text-primary text-6xl opacity-30'></i>
                    </div>
                  )}

                  {/* Outfit Count Badge */}
                  <div
                    className='absolute top-3 left-3 backdrop-blur-sm text-primary px-2.5 py-1 rounded-full shadow-md flex items-center gap-1'
                    style={{ backgroundColor: 'var(--mui-palette-background-paper)' }}
                  >
                    <i className='tabler-layers text-xs'></i>
                    <span className='text-xs font-bold'>{collection.outfitCount}</span>
                  </div>

                  {/* Overlay on hover */}
                  <div className='absolute inset-0 bg-gradient-to-t from-black/30 to-transparent opacity-0 group-hover:opacity-100 transition-opacity'></div>
                </div>

                {/* Collection Info */}
                <div className='p-4'>
                  <h3
                    className='font-bold truncate mb-1 group-hover:text-primary transition-colors'
                    style={{ color: 'var(--mui-palette-text-primary)' }}
                  >
                    {collection.name}
                  </h3>
                  {collection.description && (
                    <p className='text-xs line-clamp-2 mb-2' style={{ color: 'var(--mui-palette-text-secondary)' }}>
                      {collection.description}
                    </p>
                  )}
                  <div className='flex items-center gap-2'>
                    <span
                      className='inline-flex items-center px-2 py-1 rounded-full text-xs font-semibold'
                      style={{
                        backgroundColor: 'var(--mui-palette-primary-lighterOpacity)',
                        color: 'var(--mui-palette-primary-main)'
                      }}
                    >
                      Public
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className='text-center py-12'>
            <i
              className='tabler-layers text-6xl mx-auto mb-4 block'
              style={{ color: 'var(--mui-palette-action-disabled)' }}
            ></i>
            <p className='text-lg' style={{ color: 'var(--mui-palette-text-secondary)' }}>
              {searchQuery ? 'No collections found matching your search' : 'No public collections available yet'}
            </p>
          </div>
        )}

        {/* Public Collection Preview Modal */}
        <PublicCollectionPreviewModal
          open={showPreviewModal}
          onClose={handleClosePreviewModal}
          collectionId={selectedCollectionId}
        />
      </div>
    </div>
  )
}

export default PublicCollectionsSection
