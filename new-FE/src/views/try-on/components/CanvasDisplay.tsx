'use client'

import { useTranslation } from '@/@core/hooks/useTranslation'
import { useTheme } from '@mui/material/styles'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import CircularProgress from '@mui/material/CircularProgress'
import Grid from '@mui/material/Grid'
import IconButton from '@mui/material/IconButton'
import Paper from '@mui/material/Paper'
import Typography from '@mui/material/Typography'
import { AnimatePresence, motion } from 'framer-motion'
import React, { useState, useCallback } from 'react'
import type { ItemTemplate } from '../types'
import { POSE_LABEL_KEY_MAP } from '../constants'
import { ChevronLeftIcon, ChevronRightIcon, RotateCcwIcon } from './icons'
import Spinner from './Spinner'

interface CanvasDisplayProps {
  displayImageUrl: string | null
  onStartOver: () => void
  isLoading: boolean
  loadingMessage: string
  onSelectPose: (index: number) => void
  poseInstructions: string[]
  currentPoseIndex: number
  availablePoseKeys: string[]
  showPoseMenu?: boolean
  onOpenHistory?: () => void
  onShare?: () => void
  associatedItems?: ItemTemplate[]
  isLoadingItems?: boolean
}

const CanvasDisplay: React.FC<CanvasDisplayProps> = ({
  displayImageUrl,
  onStartOver,
  isLoading,
  loadingMessage,
  onSelectPose,
  poseInstructions,
  currentPoseIndex,
  availablePoseKeys,
  showPoseMenu = false,
  onOpenHistory,
  onShare,
  associatedItems = [],
  isLoadingItems = false
}) => {
  const { t } = useTranslation()
  const theme = useTheme()
  const isDark = theme.palette.mode === 'dark'
  const [isPoseMenuOpen, setIsPoseMenuOpen] = useState(false)

  const getPoseLabel = useCallback(
    (pose: string) => {
      const key = POSE_LABEL_KEY_MAP[pose]
      return key ? t(key) : pose
    },
    [t]
  )

  const handlePreviousPose = () => {
    if (isLoading || availablePoseKeys.length <= 1) return
    const currentPoseInstruction = poseInstructions[currentPoseIndex]
    const currentIndex = availablePoseKeys.indexOf(currentPoseInstruction) ?? -1

    if (currentIndex === -1) {
      onSelectPose((currentPoseIndex - 1 + poseInstructions.length) % poseInstructions.length)
      return
    }

    const prevIndex = (currentIndex - 1 + availablePoseKeys.length) % availablePoseKeys.length
    const prevPoseInstruction = availablePoseKeys[prevIndex]
    const newGlobalIndex = poseInstructions.indexOf(prevPoseInstruction)

    if (newGlobalIndex !== -1) {
      onSelectPose(newGlobalIndex)
    }
  }

  const handleNextPose = () => {
    if (isLoading) return

    const currentPoseInstruction = poseInstructions[currentPoseIndex]
    const currentIndex = availablePoseKeys.indexOf(currentPoseInstruction)

    if (currentIndex === -1 || availablePoseKeys.length === 0) {
      onSelectPose((currentPoseIndex + 1) % poseInstructions.length)
      return
    }

    const nextIndex = currentIndex + 1

    if (nextIndex < availablePoseKeys.length) {
      const nextPoseInstruction = availablePoseKeys[nextIndex]
      const newGlobalIndex = poseInstructions.indexOf(nextPoseInstruction)

      if (newGlobalIndex !== -1) {
        onSelectPose(newGlobalIndex)
      }
    } else {
      const newGlobalIndex = (currentPoseIndex + 1) % poseInstructions.length

      onSelectPose(newGlobalIndex)
    }
  }

  return (
    <Box
      sx={{
        position: 'relative',
        display: 'flex',
        height: '100%',
        width: '100%',
        alignItems: 'center',
        justifyContent: 'center',
        p: { xs: 1, sm: 2 },
        '&:hover .pose-menu': {
          opacity: 1
        }
      }}
    >
      <Box
        sx={{
          position: 'absolute',
          left: 16,
          top: 16,
          zIndex: 30,
          display: 'flex',
          gap: 1
        }}
      >
        <Button
          onClick={onStartOver}
          variant='outlined'
          startIcon={<RotateCcwIcon style={{ width: 16, height: 16 }} />}
          sx={{
            borderRadius: 2,
            borderColor: 'divider',
            bgcolor: 'rgba(255,255,255,0.6)',
            backdropFilter: 'blur(10px)',
            color: 'text.primary',
            fontWeight: 600,
            fontSize: '0.875rem',
            '&:hover': {
              bgcolor: 'rgba(255,255,255,0.9)',
              borderColor: 'text.secondary'
            }
          }}
        >
          {t('tryOn.canvas.startOver')}
        </Button>
        {onOpenHistory && (
          <Button
            onClick={onOpenHistory}
            variant='outlined'
            sx={{
              borderRadius: 2,
              borderColor: 'divider',
              bgcolor: 'rgba(255,255,255,0.6)',
              backdropFilter: 'blur(10px)',
              fontWeight: 600
            }}
          >
            {t('tryOn.canvas.history') || 'History'}
          </Button>
        )}
        {onShare && (
          <Button
            onClick={onShare}
            variant='outlined'
            sx={{
              borderRadius: 2,
              borderColor: 'divider',
              bgcolor: 'rgba(255,255,255,0.6)',
              backdropFilter: 'blur(10px)',
              fontWeight: 600
            }}
          >
            {t('tryOn.canvas.share') || 'Share'}
          </Button>
        )}
      </Box>

      <Box sx={{ position: 'relative', display: 'flex', height: '100%', width: '100%', alignItems: 'center', justifyContent: 'center' }}>
        {displayImageUrl ? (
          <Box
            component='img'
            key={displayImageUrl}
            src={displayImageUrl}
            alt={t('tryOn.canvas.result')}
            sx={{
              maxHeight: { xs: '60vh', sm: '70vh', md: '75vh' },
              maxWidth: { xs: '75vw', sm: '65vw', md: 620 },
              borderRadius: 2,
              objectFit: 'contain',
              transition: 'opacity 0.5s ease'
            }}
          />
        ) : (
          <Box
            sx={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              height: { xs: 300, sm: 340, md: 380 },
              width: { xs: 220, sm: 260, md: 300 },
              borderRadius: 2,
              border: '1px solid',
              borderColor: 'divider',
              bgcolor: 'action.hover'
            }}
          >
            <Spinner />
            <Typography variant='body1' sx={{ mt: 2, color: 'text.secondary', fontFamily: 'serif' }}>
              {t('tryOn.canvas.loadingModel')}
            </Typography>
          </Box>
        )}
        <AnimatePresence>
          {isLoading && (
            <motion.div
              style={{
                position: 'absolute',
                inset: 0,
                zIndex: 20,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                borderRadius: 8,
                background: isDark ? 'rgba(15,23,42,0.88)' : 'rgba(255,255,255,0.88)',
                backdropFilter: 'blur(10px)'
              }}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
            >
              <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2 }}>
                <Spinner />
                {loadingMessage && (
                  <Typography
                    variant='h6'
                    sx={{
                      px: 2,
                      textAlign: 'center',
                      color: isDark ? 'grey.100' : 'text.primary',
                      fontWeight: 600,
                      fontFamily: 'serif'
                    }}
                  >
                    {loadingMessage}
                  </Typography>
                )}
              </Box>

      {associatedItems.length > 0 && (
        <Paper
          elevation={3}
          sx={{
            position: 'absolute',
            right: 16,
            top: 16,
            zIndex: 30,
            maxHeight: 320,
            overflowY: 'auto',
            p: 2,
            borderRadius: 2,
            minWidth: 200
          }}
        >
          <Typography variant='subtitle2' sx={{ mb: 1 }}>
            {t('tryOn.canvas.itemsUsed') || 'Items used'}
          </Typography>
          {isLoadingItems ? (
            <Box sx={{ py: 2, display: 'flex', justifyContent: 'center' }}>
              <CircularProgress size={20} />
            </Box>
          ) : (
            <Grid container spacing={1}>
              {associatedItems.map(item => (
                <Grid item xs={6} key={item.id}>
                  <Box
                    sx={{
                      borderRadius: 1,
                      border: '1px solid',
                      borderColor: 'divider',
                      overflow: 'hidden',
                      bgcolor: 'background.paper'
                    }}
                  >
                    <Box component='img' src={item.imageUrl || item.imagePreview} alt={item.name} sx={{ width: '100%', display: 'block' }} />
                    <Typography variant='caption' sx={{ display: 'block', textAlign: 'center', px: 0.5, py: 0.5 }} noWrap>
                      {item.name}
                    </Typography>
                  </Box>
                </Grid>
              ))}
            </Grid>
          )}
        </Paper>
      )}
            </motion.div>
          )}
        </AnimatePresence>
      </Box>

      {displayImageUrl && !isLoading && showPoseMenu && (
        <Box
          className='pose-menu'
          sx={{
            position: 'absolute',
            bottom: 24,
            left: '50%',
            transform: 'translateX(-50%)',
            zIndex: 30,
            opacity: 0,
            transition: 'opacity 0.3s ease',
            '&:hover': {
              opacity: 1
            }
          }}
          onMouseEnter={() => setIsPoseMenuOpen(true)}
          onMouseLeave={() => setIsPoseMenuOpen(false)}
        >
          <AnimatePresence>
            {isPoseMenuOpen && (
              <motion.div
                initial={{ opacity: 0, y: 10, scale: 0.95 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 10, scale: 0.95 }}
                transition={{ duration: 0.2, ease: 'easeOut' }}
                style={{
                  position: 'absolute',
                  bottom: '100%',
                  marginBottom: 12,
                  width: 256,
                  borderRadius: 8,
                  border: isDark ? '1px solid rgba(148,163,184,0.5)' : '1px solid rgba(0,0,0,0.12)',
                  background: isDark ? 'rgba(15,23,42,0.96)' : 'rgba(255,255,255,0.92)',
                  backdropFilter: 'blur(16px)',
                  padding: 8
                }}
              >
                <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 1 }}>
                   {poseInstructions.map((pose, index) => (
                    <Button
                      key={pose}
                      onClick={() => onSelectPose(index)}
                      disabled={isLoading || index === currentPoseIndex}
                      variant={index === currentPoseIndex ? 'contained' : 'text'}
                      size='small'
                      sx={{
                        width: '100%',
                        borderRadius: 1,
                        textAlign: 'left',
                        justifyContent: 'flex-start',
                        fontSize: '0.875rem',
                        fontWeight: index === currentPoseIndex ? 700 : 500,
                        color: index === currentPoseIndex ? 'white' : 'text.primary',
                        bgcolor: index === currentPoseIndex ? 'primary.main' : 'transparent',
                        '&:hover': {
                          bgcolor: index === currentPoseIndex ? 'primary.dark' : 'action.hover'
                        },
                        '&.Mui-disabled': {
                          opacity: 0.5,
                          cursor: 'not-allowed'
                        }
                      }}
                       >
                       {getPoseLabel(pose)}
                    </Button>
                  ))}
                </Box>
              </motion.div>
            )}
          </AnimatePresence>
          <Box
            sx={{
              display: 'flex',
              alignItems: 'center',
              gap: 1,
              borderRadius: 2,
              border: '1px solid',
              borderColor: isDark ? 'rgba(148,163,184,0.6)' : 'divider',
              bgcolor: isDark ? 'rgba(15,23,42,0.9)' : 'rgba(255,255,255,0.85)',
              backdropFilter: 'blur(10px)',
              p: 1
            }}
          >
            <IconButton
              onClick={handlePreviousPose}
              disabled={isLoading}
              size='small'
              sx={{
                borderRadius: 2,
                '&:hover': {
                  bgcolor: 'rgba(255,255,255,0.8)'
                },
                '&:active': {
                  transform: 'scale(0.9)'
                },
                '&.Mui-disabled': {
                  opacity: 0.5
                }
              }}
              aria-label={t('tryOn.canvas.previousPose')}
            >
              <ChevronLeftIcon style={{ width: 20, height: 20, color: 'var(--mui-palette-text-primary)' }} />
            </IconButton>
             <Typography
               variant='body2'
               sx={{
                 width: 192,
                 textAlign: 'center',
                 fontWeight: 600,
                 color: 'text.primary',
                 overflow: 'hidden',
                 textOverflow: 'ellipsis',
                 whiteSpace: 'nowrap'
               }}
               title={getPoseLabel(poseInstructions[currentPoseIndex])}
             >
               {getPoseLabel(poseInstructions[currentPoseIndex])}
             </Typography>
            <IconButton
              onClick={handleNextPose}
              disabled={isLoading}
              size='small'
              sx={{
                borderRadius: 2,
                '&:hover': {
                  bgcolor: 'rgba(255,255,255,0.8)'
                },
                '&:active': {
                  transform: 'scale(0.9)'
                },
                '&.Mui-disabled': {
                  opacity: 0.5
                }
              }}
              aria-label={t('tryOn.canvas.nextPose')}
            >
              <ChevronRightIcon style={{ width: 20, height: 20, color: 'var(--mui-palette-text-primary)' }} />
            </IconButton>
          </Box>
        </Box>
      )}
    </Box>
  )
}

export default CanvasDisplay

