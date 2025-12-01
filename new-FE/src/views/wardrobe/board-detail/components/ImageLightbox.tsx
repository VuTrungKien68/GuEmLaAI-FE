'use client'

import React, { useState, useEffect } from 'react'
import Dialog from '@mui/material/Dialog'
import IconButton from '@mui/material/IconButton'
import Box from '@mui/material/Box'
import Typography from '@mui/material/Typography'
import { alpha } from '@mui/material/styles'
import type { BoardImageResponse } from '@/types/wardrobe.type'

interface ImageLightboxProps {
  images: BoardImageResponse[]
  currentIndex: number
  open: boolean
  onClose: () => void
  onIndexChange: (index: number) => void
}

const ImageLightbox: React.FC<ImageLightboxProps> = ({
  images,
  currentIndex,
  open,
  onClose,
  onIndexChange
}) => {
  const [zoom, setZoom] = useState(1)
  const [isDragging, setIsDragging] = useState(false)
  const [position, setPosition] = useState({ x: 0, y: 0 })
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 })

  const currentImage = images[currentIndex]

  const handlePrevious = () => {
    const newIndex = currentIndex > 0 ? currentIndex - 1 : images.length - 1

    onIndexChange(newIndex)
  }

  const handleNext = () => {
    const newIndex = currentIndex < images.length - 1 ? currentIndex + 1 : 0

    onIndexChange(newIndex)
  }

  // Reset zoom and position when image changes
  useEffect(() => {
    if (open) {
      setZoom(1)
      setPosition({ x: 0, y: 0 })
    }
  }, [currentIndex, open])

  // Close on Escape key
  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }

    if (open) {
      document.addEventListener('keydown', handleEscape)
      document.body.style.overflow = 'hidden'
    }

    return () => {
      document.removeEventListener('keydown', handleEscape)
      document.body.style.overflow = 'unset'
    }
  }, [open, onClose])

  // Arrow key navigation
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft') handlePrevious()
      if (e.key === 'ArrowRight') handleNext()
    }

    if (open) {
      document.addEventListener('keydown', handleKeyDown)
    }

    return () => {
      document.removeEventListener('keydown', handleKeyDown)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, currentIndex, images.length])

  if (!open || !currentImage) return null

  const handleZoomIn = () => {
    setZoom((prev) => Math.min(prev + 0.5, 3))
  }

  const handleZoomOut = () => {
    setZoom((prev) => Math.max(prev - 0.5, 0.5))
  }

  const handleMouseDown = (e: React.MouseEvent) => {
    if (zoom > 1) {
      setIsDragging(true)
      setDragStart({
        x: e.clientX - position.x,
        y: e.clientY - position.y
      })
    }
  }

  const handleMouseMove = (e: React.MouseEvent) => {
    if (isDragging && zoom > 1) {
      setPosition({
        x: e.clientX - dragStart.x,
        y: e.clientY - dragStart.y
      })
    }
  }

  const handleMouseUp = () => {
    setIsDragging(false)
  }

  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth={false}
      PaperProps={{
        sx: {
          bgcolor: alpha('#000', 0.95),
          backdropFilter: 'blur(10px)',
          width: '100%',
          height: '100%',
          maxWidth: '100vw',
          maxHeight: '100vh',
          m: 0,
          borderRadius: 0
        }
      }}
    >
      <Box
        sx={{
          position: 'relative',
          width: '100%',
          height: '100%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          overflow: 'hidden'
        }}
      >
        {/* Header Controls */}
        <Box
          sx={{
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            zIndex: 10,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            p: 2,
            background: `linear-gradient(to bottom, ${alpha('#000', 0.5)}, transparent)`
          }}
        >
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, color: 'white' }}>
            <Typography variant='body2' sx={{ fontWeight: 600 }}>
              {currentIndex + 1} / {images.length}
            </Typography>
            <Typography variant='body2' sx={{ opacity: 0.7 }}>
              {currentImage?.fileName || 'Image'}
            </Typography>
          </Box>
          <IconButton
            onClick={onClose}
            sx={{
              color: 'white',
              bgcolor: alpha('#fff', 0.1),
              '&:hover': {
                bgcolor: alpha('#fff', 0.2)
              }
            }}
          >
            <i className='tabler-x' style={{ fontSize: '24px' }} />
          </IconButton>
        </Box>

        {/* Bottom Controls */}
        <Box
          sx={{
            position: 'absolute',
            bottom: 0,
            left: 0,
            right: 0,
            zIndex: 10,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            p: 2,
            background: `linear-gradient(to top, ${alpha('#000', 0.5)}, transparent)`
          }}
        >
          <Box
            sx={{
              display: 'flex',
              alignItems: 'center',
              gap: 1,
              bgcolor: alpha('#000', 0.3),
              backdropFilter: 'blur(10px)',
              borderRadius: 4,
              p: 1
            }}
          >
            <IconButton
              onClick={handleZoomOut}
              disabled={zoom <= 0.5}
              sx={{
                color: 'white',
                '&:hover': {
                  bgcolor: alpha('#fff', 0.1)
                },
                '&:disabled': {
                  opacity: 0.5
                }
              }}
            >
              <i className='tabler-zoom-out' style={{ fontSize: '20px' }} />
            </IconButton>
            <Typography variant='body2' sx={{ color: 'white', minWidth: 50, textAlign: 'center' }}>
              {Math.round(zoom * 100)}%
            </Typography>
            <IconButton
              onClick={handleZoomIn}
              disabled={zoom >= 3}
              sx={{
                color: 'white',
                '&:hover': {
                  bgcolor: alpha('#fff', 0.1)
                },
                '&:disabled': {
                  opacity: 0.5
                }
              }}
            >
              <i className='tabler-zoom-in' style={{ fontSize: '20px' }} />
            </IconButton>
          </Box>
        </Box>

        {/* Navigation Arrows */}
        {images.length > 1 && (
          <>
            <IconButton
              onClick={handlePrevious}
              sx={{
                position: 'absolute',
                left: 16,
                top: '50%',
                transform: 'translateY(-50%)',
                zIndex: 10,
                color: 'white',
                bgcolor: alpha('#000', 0.3),
                backdropFilter: 'blur(10px)',
                '&:hover': {
                  bgcolor: alpha('#000', 0.5)
                }
              }}
            >
              <i className='tabler-chevron-left' style={{ fontSize: '32px' }} />
            </IconButton>
            <IconButton
              onClick={handleNext}
              sx={{
                position: 'absolute',
                right: 16,
                top: '50%',
                transform: 'translateY(-50%)',
                zIndex: 10,
                color: 'white',
                bgcolor: alpha('#000', 0.3),
                backdropFilter: 'blur(10px)',
                '&:hover': {
                  bgcolor: alpha('#000', 0.5)
                }
              }}
            >
              <i className='tabler-chevron-right' style={{ fontSize: '32px' }} />
            </IconButton>
          </>
        )}

        {/* Main Image */}
        <Box
          sx={{
            position: 'relative',
            width: '100%',
            height: '100%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            overflow: 'hidden',
            cursor: zoom > 1 ? (isDragging ? 'grabbing' : 'grab') : 'default'
          }}
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
          onMouseLeave={handleMouseUp}
        >
          <Box
            component='img'
            src={currentImage?.url || '/placeholder.png'}
            alt={currentImage?.fileName || 'Image'}
            onError={(e) => {
              const target = e.target as HTMLImageElement

              if (target.src && !target.src.includes('/placeholder.png')) {
                target.src = '/placeholder.png'
              }
            }}
            sx={{
              maxWidth: '100%',
              maxHeight: '100%',
              objectFit: 'contain',
              transition: 'transform 0.2s ease',
              transform: `scale(${zoom}) translate(${position.x / zoom}px, ${position.y / zoom}px)`,
              userSelect: 'none'
            }}
            draggable={false}
          />
        </Box>

        {/* Background Click to Close */}
        <Box
          onClick={onClose}
          sx={{
            position: 'absolute',
            inset: 0,
            zIndex: -1
          }}
        />
      </Box>
    </Dialog>
  )
}

export default ImageLightbox

