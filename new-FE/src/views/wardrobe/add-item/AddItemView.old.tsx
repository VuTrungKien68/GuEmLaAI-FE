'use client'

import React, { useRef, useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Box from '@mui/material/Box'
import Typography from '@mui/material/Typography'
import Button from '@mui/material/Button'
import Paper from '@mui/material/Paper'
import Alert from '@mui/material/Alert'
import CircularProgress from '@mui/material/CircularProgress'
import { useTheme } from '@mui/material/styles'
import { useAuth } from '@/@core/contexts/AuthContext'
import { useTranslation } from '@/@core/hooks/useTranslation'
import { wardrobeService } from '@/services/wardrobe.service'
import { showSuccessToast, showErrorToast } from '@/services/toast.service'
import ImageCropperModal from './components/ImageCropperModal'
import SaveItemModal from './components/SaveItemModal'
import PhotoGuideModal from './components/PhotoGuideModal'
import {
  loadItemData,
  flattenCategoryData,
  getColorHex,
  getColorDisplayName,
  getCategoryVietnameseName
} from '@/utils/itemData'

const AddItemView: React.FC = () => {
  const theme = useTheme()
  const { t, lang } = useTranslation()
  const { user } = useAuth()
  const router = useRouter()

  // Item data state
  const [itemData, setItemData] = useState<any>(null)
  const [categoryData, setCategoryData] = useState<any[]>([])
  const [colorData, setColorData] = useState<string[]>([])
  const [sizeData, setSizeData] = useState<string[]>([])
  const [seasonData, setSeasonData] = useState<string[]>([])

  // Refs
  const videoRef = useRef<HTMLVideoElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const deviceCameraInputRef = useRef<HTMLInputElement>(null)

  // Webcam states
  const [mediaStream, setMediaStream] = useState<MediaStream | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string>('')
  const [isStreamActive, setIsStreamActive] = useState(false)
  const [capturedImage, setCapturedImage] = useState<string | null>(null)
  const [showFlash, setShowFlash] = useState(false)
  const [cameraFacing, setCameraFacing] = useState<'user' | 'environment'>('user')
  const [isMobile, setIsMobile] = useState(false)

  // AI Processing states
  const [segmentedOutput, setSegmentedOutput] = useState<string | null>(null)
  const [isAIProcessing, setIsAIProcessing] = useState(false)
  const [aiProcessingType, setAiProcessingType] = useState<'clean' | 'background' | null>(null)

  // Modal states
  const [showCropper, setShowCropper] = useState(false)
  const [showSaveModal, setShowSaveModal] = useState(false)
  const [showPhotoGuide, setShowPhotoGuide] = useState(false)

  // Load item data on mount
  useEffect(() => {
    const loadData = async () => {
      try {
        const data = await loadItemData()
        setItemData(data)
        setCategoryData(flattenCategoryData(data))
        setColorData(data.colors.map((c: any) => c.name))
        setSizeData(data.sizes.women) // Default to women
        setSeasonData(data.seasons)
      } catch (error) {
        console.error('Failed to load item data:', error)
        showErrorToast(t('tryOn.wardrobe.addItem.errors.loadDataFailed') || 'Failed to load item data')
      }
    }
    loadData()
  }, [t])

  // Detect mobile
  useEffect(() => {
    const checkMobile = () => {
      const userAgent = navigator.userAgent.toLowerCase()
      const mobileKeywords = ['android', 'webos', 'iphone', 'ipad', 'ipod', 'blackberry', 'windows phone']
      return mobileKeywords.some((keyword) => userAgent.includes(keyword)) || window.innerWidth < 768
    }
    setIsMobile(checkMobile())
  }, [])

  // Enable video stream
  const enableVideoStream = async (facingMode: 'user' | 'environment' = cameraFacing) => {
    setIsLoading(true)
    setError('')

    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        throw new Error(
          t('tryOn.wardrobe.addItem.errors.cameraNotSupported') ||
            'Camera API is not supported. Please use HTTPS or try a different browser.'
        )
      }

      if (mediaStream) {
        mediaStream.getTracks().forEach((track) => track.stop())
      }

      const constraints = {
        video: {
          facingMode: { ideal: facingMode },
          width: isMobile ? { ideal: 1920, max: 1920 } : { ideal: 1280 },
          height: isMobile ? { ideal: 1080, max: 1080 } : { ideal: 720 }
        },
        audio: false
      }

      const stream = await navigator.mediaDevices.getUserMedia(constraints)
      setMediaStream(stream)
      setIsStreamActive(true)
      setCameraFacing(facingMode)
    } catch (err: any) {
      console.error('Error accessing camera:', err)
      let errorMessage = err.message || t('tryOn.wardrobe.addItem.errors.unknownError')

      if (err.name === 'NotAllowedError') {
        errorMessage = t('tryOn.wardrobe.addItem.errors.cameraDenied')
      } else if (err.name === 'NotFoundError') {
        errorMessage = t('tryOn.wardrobe.addItem.errors.noCamera')
      } else if (err.name === 'NotReadableError') {
        errorMessage = t('tryOn.wardrobe.addItem.errors.cameraInUse')
      } else if (err.name === 'OverconstrainedError') {
        errorMessage = t('tryOn.wardrobe.addItem.errors.cameraNotSupported')
      }

      setError(errorMessage)
      showErrorToast(errorMessage)
    } finally {
      setIsLoading(false)
    }
  }

  // Switch camera
  const switchCamera = async () => {
    const newFacing = cameraFacing === 'user' ? 'environment' : 'user'
    await enableVideoStream(newFacing)
  }

  // Stop video stream
  const stopVideoStream = () => {
    if (mediaStream) {
      mediaStream.getTracks().forEach((track) => {
        track.stop()
      })
      setMediaStream(null)
      setIsStreamActive(false)
    }
  }

  // Capture photo from webcam
  const capturePhoto = () => {
    if (videoRef.current && canvasRef.current) {
      const video = videoRef.current
      const canvas = canvasRef.current

      canvas.width = video.videoWidth
      canvas.height = video.videoHeight

      const context = canvas.getContext('2d')
      if (context) {
        context.drawImage(video, 0, 0, canvas.width, canvas.height)
        const imageDataUrl = canvas.toDataURL('image/png')
        setCapturedImage(imageDataUrl)
        setShowFlash(true)
        setTimeout(() => setShowFlash(false), 200)
      }
    }
  }

  // Handle image upload
  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    if (!file.type.startsWith('image/')) {
      setError(t('tryOn.wardrobe.addItem.errors.invalidFile') || 'Please select a valid image file')
      return
    }

    if (file.size > 10 * 1024 * 1024) {
      setError(t('tryOn.wardrobe.addItem.errors.fileTooLarge') || 'Image file is too large. Please select an image under 10MB')
      return
    }

    const reader = new FileReader()
    reader.onload = (event) => {
      const imageUrl = event.target?.result as string
      setCapturedImage(imageUrl)
      setSegmentedOutput(null)
    }
    reader.readAsDataURL(file)

    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }
  }

  // Trigger file upload
  const triggerFileUpload = () => {
    fileInputRef.current?.click()
  }

  // Clear photo
  const clearPhoto = () => {
    setCapturedImage(null)
    setSegmentedOutput(null)
    setError('')
  }

  // AI Generate Clean Garment
  const handleAIGenerateCleanGarment = async () => {
    if (!capturedImage) {
      showErrorToast(t('tryOn.wardrobe.addItem.errors.noImage') || 'Please capture or upload an image first')
      return
    }

    if (!user?.id) {
      showErrorToast(t('tryOn.wardrobe.addItem.errors.loginRequired') || 'Please login to use this feature')
      return
    }

    setIsAIProcessing(true)
    setAiProcessingType('clean')
    setError('')

    try {
      const result = await wardrobeService.generateCleanGarment(capturedImage)
      
      if (result.imageBase64) {
        setSegmentedOutput(`data:image/png;base64,${result.imageBase64}`)
        
        // Auto-select colors if detected
        if (result.colors && result.colors.length > 0 && itemData) {
          const validColors = result.colors.filter((apiColor) => {
            return itemData.colors.some(
              (jsonColor: any) => jsonColor.name.toLowerCase() === apiColor.toLowerCase()
            )
          })
          // Colors will be set in SaveItemModal
          console.log('Detected colors:', validColors)
        }
      }
    } catch (err) {
      console.error('Error generating clean garment:', err)
      const errorMessage =
        err instanceof Error
          ? err.message
          : t('tryOn.wardrobe.addItem.errors.aiProcessingFailed') || 'AI processing failed'
      setError(errorMessage)
      showErrorToast(errorMessage)
    } finally {
      setIsAIProcessing(false)
      setAiProcessingType(null)
    }
  }

  // AI Remove Background
  const handleAIRemoveBackground = async () => {
    if (!capturedImage) {
      showErrorToast(t('tryOn.wardrobe.addItem.errors.noImage') || 'Please capture or upload an image first')
      return
    }

    if (!user?.id) {
      showErrorToast(t('tryOn.wardrobe.addItem.errors.loginRequired') || 'Please login to use this feature')
      return
    }

    setIsAIProcessing(true)
    setAiProcessingType('background')
    setError('')

    try {
      // Convert data URL to File
      const response = await fetch(capturedImage)
      const blob = await response.blob()
      const file = new File([blob], 'captured-image.png', { type: 'image/png' })

      const userId = typeof user.id === 'string' ? parseInt(user.id, 10) : user.id
      const result = await wardrobeService.removeBackground(userId, file)

      if (result.imageBase64) {
        // Ensure base64 string doesn't already have data URI prefix
        let base64String = result.imageBase64.trim()

        // Remove existing data URI prefix if present
        if (base64String.startsWith('data:')) {
          const commaIndex = base64String.indexOf(',')
          if (commaIndex !== -1) {
            base64String = base64String.substring(commaIndex + 1)
          }
        }

        // Create proper data URI with PNG format
        const processedImage = `data:image/png;base64,${base64String}`

        // Update capturedImage (main image) and clear segmentedOutput to show main image
        setCapturedImage(processedImage)
        setSegmentedOutput(null)
        showSuccessToast(t('tryOn.wardrobe.addItem.success.backgroundRemoved') || 'Background removed successfully!')
      }
    } catch (err) {
      console.error('Error removing background:', err)
      const errorMessage =
        err instanceof Error
          ? err.message
          : t('tryOn.wardrobe.addItem.errors.aiProcessingFailed') || 'AI processing failed'
      setError(errorMessage)
      showErrorToast(errorMessage)
    } finally {
      setIsAIProcessing(false)
      setAiProcessingType(null)
    }
  }

  // Handle crop
  const handleCrop = (croppedImageUrl: string) => {
    if (segmentedOutput) {
      setSegmentedOutput(croppedImageUrl)
    } else {
      setCapturedImage(croppedImageUrl)
    }
    setShowCropper(false)
  }

  // Handle save item
  const handleSaveItem = async (itemData: {
    categoryCode: string
    size: string
    itemName: string
    description: string
    colors: string[]
    seasons: string[]
  }) => {
    if (!user?.id) {
      showErrorToast(t('tryOn.wardrobe.addItem.errors.loginRequired') || 'Please login to save items')
      return
    }

    // Use segmentedOutput if available, otherwise use capturedImage
    const imageToSave = segmentedOutput || capturedImage
    if (!imageToSave) {
      showErrorToast(t('tryOn.wardrobe.addItem.errors.noImage') || 'No image to save')
      return
    }

    try {
      // Convert base64 to File
      const response = await fetch(imageToSave)
      const blob = await response.blob()
      const file = new File([blob], `item-${Date.now()}.png`, { type: 'image/png' })

      if (!user?.id) {
        throw new Error(t('tryOn.wardrobe.addItem.errors.userNotFound') || 'User not found. Please log in again.')
      }

      await wardrobeService.createItem({
        userId: typeof user.id === 'string' ? parseInt(user.id, 10) : user.id,
        categoryName: itemData.categoryCode,
        imageFile: file,
        isPublic: false,
        isFavorite: false,
        comment: itemData.description || itemData.itemName,
        size: itemData.size,
        colors: itemData.colors.length > 0 ? itemData.colors : undefined,
        seasons: itemData.seasons.length > 0 ? itemData.seasons : undefined
      })

      showSuccessToast(t('tryOn.wardrobe.addItem.success.itemSaved') || 'Item saved successfully!')
      setShowSaveModal(false)
      setCapturedImage(null)
      setSegmentedOutput(null)

      // Navigate back to wardrobe
      router.push(`/${lang}/wardrobe?tab=items`)
    } catch (err) {
      console.error('Error saving item:', err)
      const errorMessage =
        err instanceof Error
          ? err.message
          : t('tryOn.wardrobe.addItem.errors.saveFailed') || 'Failed to save item'
      showErrorToast(errorMessage)
    }
  }

  // Set video source when mediaStream changes
  useEffect(() => {
    if (videoRef.current && mediaStream) {
      videoRef.current.srcObject = mediaStream
    }
  }, [mediaStream])

  // Cleanup effect
  useEffect(() => {
    return () => {
      if (mediaStream) {
        mediaStream.getTracks().forEach((track) => {
          track.stop()
        })
      }
    }
  }, [mediaStream])

  return (
    <Box sx={{ p: { xs: 2, md: 4 } }}>
      <Typography variant="h4" component="h1" gutterBottom sx={{ mb: 4 }}>
        {t('tryOn.wardrobe.addItem.title') || 'Add New Item'}
      </Typography>

      <Paper sx={{ p: { xs: 2, md: 4 }, borderRadius: 2 }}>
        {/* Header */}
        <Box
          sx={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            mb: 3,
            pb: 2,
            borderBottom: 1,
            borderColor: 'divider'
          }}
        >
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
            <Box
              sx={{
                width: 48,
                height: 48,
                borderRadius: 2,
                bgcolor: 'primary.main',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: 'primary.contrastText'
              }}
            >
              <i className="tabler-camera" style={{ fontSize: 24 }} />
            </Box>
            <Box>
              <Typography variant="h6">
                {t('tryOn.wardrobe.addItem.webcamCapture') || 'Webcam Capture'}
              </Typography>
              <Typography variant="body2" color="text.secondary">
                {t('tryOn.wardrobe.addItem.subtitle') || 'Take a photo or upload an image'}
              </Typography>
            </Box>
          </Box>
          <Button
            variant="outlined"
            startIcon={<i className="tabler-help" />}
            onClick={() => setShowPhotoGuide(true)}
          >
            {t('tryOn.wardrobe.addItem.photoGuide.title') || 'Guide'}
          </Button>
        </Box>

        {/* Error message */}
        {error && (
          <Alert severity="error" sx={{ mb: 3 }} onClose={() => setError('')}>
            {error}
          </Alert>
        )}

        {/* Video display */}
        {!capturedImage && (
          <Box sx={{ mb: 3 }}>
            <Box
              sx={{
                position: 'relative',
                bgcolor: 'grey.900',
                borderRadius: 2,
                overflow: 'hidden',
                maxWidth: '100%',
                mx: 'auto'
              }}
            >
              {isStreamActive ? (
                <>
                  <video
                    ref={videoRef}
                    autoPlay
                    playsInline
                    muted
                    style={{
                      width: '100%',
                      maxHeight: '600px',
                      minHeight: '400px',
                      display: 'block'
                    }}
                  />
                  {showFlash && (
                    <Box
                      sx={{
                        position: 'absolute',
                        inset: 0,
                        bgcolor: 'white',
                        zIndex: 10,
                        animation: 'flash 0.2s'
                      }}
                    />
                  )}

                  {/* Control buttons overlay */}
                  <Box
                    sx={{
                      position: 'absolute',
                      bottom: 16,
                      left: 0,
                      right: 0,
                      display: 'flex',
                      justifyContent: 'center',
                      gap: 2,
                      px: 2
                    }}
                  >
                    {isMobile && (
                      <Button
                        variant="contained"
                        onClick={switchCamera}
                        disabled={isLoading}
                        sx={{
                          minWidth: 48,
                          width: 48,
                          height: 48,
                          borderRadius: '50%',
                          bgcolor: 'rgba(0, 0, 0, 0.5)',
                          '&:hover': { bgcolor: 'rgba(0, 0, 0, 0.7)' }
                        }}
                      >
                        <i className="tabler-refresh" />
                      </Button>
                    )}

                    <Button
                      variant="contained"
                      onClick={capturePhoto}
                      disabled={isLoading}
                      sx={{
                        minWidth: 64,
                        width: 64,
                        height: 64,
                        borderRadius: '50%',
                        bgcolor: 'primary.main'
                      }}
                    >
                      <i className="tabler-camera" style={{ fontSize: 32 }} />
                    </Button>

                    <Button
                      variant="contained"
                      onClick={stopVideoStream}
                      sx={{
                        minWidth: 48,
                        width: 48,
                        height: 48,
                        borderRadius: '50%',
                        bgcolor: 'rgba(0, 0, 0, 0.5)',
                        '&:hover': { bgcolor: 'rgba(0, 0, 0, 0.7)' }
                      }}
                    >
                      <i className="tabler-x" />
                    </Button>
                  </Box>
                </>
              ) : (
                <Box
                  sx={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    minHeight: 400,
                    color: 'text.secondary'
                  }}
                >
                  <Typography>{t('tryOn.wardrobe.addItem.cameraNotActive') || 'Camera not active'}</Typography>
                </Box>
              )}
            </Box>

            {/* Control buttons */}
            {!isStreamActive && (
              <Box sx={{ display: 'flex', gap: 2, justifyContent: 'center', mt: 3 }}>
                <Button
                  variant="contained"
                  onClick={() => enableVideoStream()}
                  disabled={isLoading}
                  startIcon={isLoading ? <CircularProgress size={20} /> : <i className="tabler-video" />}
                >
                  {t('tryOn.wardrobe.addItem.startWebcam') || 'Start Webcam'}
                </Button>
                <Button
                  variant="contained"
                  onClick={triggerFileUpload}
                  startIcon={<i className="tabler-upload" />}
                >
                  {t('tryOn.wardrobe.addItem.uploadImage') || 'Upload Image'}
                </Button>
              </Box>
            )}
          </Box>
        )}

        {/* Captured image display */}
        {capturedImage && !segmentedOutput && (
          <Box sx={{ mb: 3 }}>
            <Paper sx={{ p: 2, borderRadius: 2 }}>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
                <Typography variant="h6">
                  {t('tryOn.wardrobe.addItem.photoCaptured') || 'Photo Captured'}
                </Typography>
                <Button size="small" onClick={clearPhoto} startIcon={<i className="tabler-x" />}>
                  {t('common.close') || 'Clear'}
                </Button>
              </Box>

              <Box
                sx={{
                  position: 'relative',
                  borderRadius: 2,
                  overflow: 'hidden',
                  mb: 2
                }}
              >
                <Box
                  component="img"
                  src={capturedImage}
                  alt="Captured"
                  key={capturedImage}
                  sx={{
                    width: '100%',
                    maxHeight: 600,
                    objectFit: 'contain',
                    display: 'block'
                  }}
                />

                {/* AI Processing Overlay */}
                {isAIProcessing && (
                  <Box
                    sx={{
                      position: 'absolute',
                      inset: 0,
                      bgcolor: 'rgba(0, 0, 0, 0.8)',
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: 2
                    }}
                  >
                    <CircularProgress size={60} />
                    <Typography variant="h6" color="white">
                      {aiProcessingType === 'clean'
                        ? t('tryOn.wardrobe.addItem.aiProcessing.clean') || 'AI Processing Garment...'
                        : t('tryOn.wardrobe.addItem.aiProcessing.background') || 'Removing Background...'}
                    </Typography>
                  </Box>
                )}
              </Box>

              {/* Action buttons */}
              <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap', justifyContent: 'center' }}>
                <Button
                  variant="contained"
                  color="success"
                  onClick={() => setShowCropper(true)}
                  startIcon={<i className="tabler-crop" />}
                >
                  {t('tryOn.wardrobe.addItem.cropImage') || 'Crop Image'}
                </Button>
                <Button
                  variant="contained"
                  onClick={() => setShowSaveModal(true)}
                  startIcon={<i className="tabler-device-floppy" />}
                >
                  {t('tryOn.wardrobe.addItem.saveToWardrobe') || 'Save to Wardrobe'}
                </Button>
                <Button
                  variant="contained"
                  color="error"
                  onClick={handleAIGenerateCleanGarment}
                  disabled={isAIProcessing}
                  startIcon={<i className="tabler-sparkles" />}
                >
                  {t('tryOn.wardrobe.addItem.aiGenerate') || 'AI Generate'}
                </Button>
                <Button
                  variant="contained"
                  onClick={handleAIRemoveBackground}
                  disabled={isAIProcessing}
                  startIcon={<i className="tabler-photo-off" />}
                >
                  {t('tryOn.wardrobe.addItem.aiRemoveBackground') || 'AI Remove Background'}
                </Button>
                <Button variant="outlined" onClick={clearPhoto} startIcon={<i className="tabler-trash" />}>
                  {t('tryOn.wardrobe.addItem.clearImage') || 'Clear Image'}
                </Button>
              </Box>
            </Paper>
          </Box>
        )}

        {/* Segmented output display */}
        {segmentedOutput && (
          <Box sx={{ mb: 3 }}>
            <Paper sx={{ p: 2, borderRadius: 2, border: 2, borderColor: 'primary.main' }}>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
                <Typography variant="h6" color="primary">
                  {t('tryOn.wardrobe.addItem.segmentedOutput') || 'Processed Image'}
                </Typography>
                <Button
                  size="small"
                  onClick={() => setSegmentedOutput(null)}
                  startIcon={<i className="tabler-x" />}
                >
                  {t('common.close') || 'Close'}
                </Button>
              </Box>

              <Box
                sx={{
                  borderRadius: 2,
                  overflow: 'hidden',
                  mb: 2,
                  bgcolor: 'grey.100'
                }}
              >
                <Box
                  component="img"
                  src={segmentedOutput}
                  alt="Segmented"
                  sx={{
                    width: '100%',
                    maxHeight: 600,
                    objectFit: 'contain',
                    display: 'block'
                  }}
                />
              </Box>

              <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap', justifyContent: 'center' }}>
                <Button
                  variant="contained"
                  color="success"
                  onClick={() => setShowCropper(true)}
                  startIcon={<i className="tabler-crop" />}
                >
                  {t('tryOn.wardrobe.addItem.cropImage') || 'Crop Image'}
                </Button>
                <Button
                  variant="contained"
                  onClick={() => setShowSaveModal(true)}
                  startIcon={<i className="tabler-device-floppy" />}
                >
                  {t('tryOn.wardrobe.addItem.saveToWardrobe') || 'Save to Wardrobe'}
                </Button>
                <Button
                  variant="outlined"
                  onClick={() => setSegmentedOutput(null)}
                  startIcon={<i className="tabler-arrow-left" />}
                >
                  {t('tryOn.wardrobe.addItem.backToPhoto') || 'Back to Photo'}
                </Button>
              </Box>
            </Paper>
          </Box>
        )}

        {/* Hidden inputs */}
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          onChange={handleImageUpload}
          style={{ display: 'none' }}
        />
        <input
          ref={deviceCameraInputRef}
          type="file"
          accept="image/*"
          capture="environment"
          onChange={handleImageUpload}
          style={{ display: 'none' }}
        />
        <canvas ref={canvasRef} style={{ display: 'none' }} />
      </Paper>

      {/* Modals */}
      {showCropper && (segmentedOutput || capturedImage) && (
        <ImageCropperModal
          open={showCropper}
          onClose={() => setShowCropper(false)}
          imageUrl={segmentedOutput || capturedImage || ''}
          onCrop={handleCrop}
        />
      )}

      {showSaveModal && (segmentedOutput || capturedImage) && itemData && (
        <SaveItemModal
          open={showSaveModal}
          onClose={() => setShowSaveModal(false)}
          onSave={handleSaveItem}
          imageUrl={segmentedOutput || capturedImage || ''}
          categoryData={categoryData}
          sizeData={sizeData}
          colorData={colorData}
          seasonData={seasonData}
          getColorHex={(colorName: string) => getColorHex(itemData, colorName)}
          getColorDisplayName={(colorName: string) => getColorDisplayName(itemData, colorName)}
          getCategoryVietnameseName={(categoryCode: string) => getCategoryVietnameseName(itemData, categoryCode)}
        />
      )}

      {showPhotoGuide && (
        <PhotoGuideModal open={showPhotoGuide} onClose={() => setShowPhotoGuide(false)} />
      )}
    </Box>
  )
}

export default AddItemView

