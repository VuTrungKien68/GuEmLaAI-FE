'use client'

import itemData from '@/../public/item.json'
import { useAuth } from '@/@core/contexts/AuthContext'
import { useTranslation } from '@/@core/hooks/useTranslation'
import { historyService } from '@/services/history.service'
import { userService } from '@/services/user.service'
import type { ModelUserResponse } from '@/services/user.types'
import { workshopService } from '@/services/workshop.service'
import { Outfit, WardrobeItem as WardrobeCatalogItem } from '@/types/wardrobe.type'
import Alert from '@mui/material/Alert'
import Badge from '@mui/material/Badge'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Checkbox from '@mui/material/Checkbox'
import Chip from '@mui/material/Chip'
import CircularProgress from '@mui/material/CircularProgress'
import Dialog from '@mui/material/Dialog'
import DialogActions from '@mui/material/DialogActions'
import DialogContent from '@mui/material/DialogContent'
import DialogTitle from '@mui/material/DialogTitle'
import FormControlLabel from '@mui/material/FormControlLabel'
import Stack from '@mui/material/Stack'
import TextField from '@mui/material/TextField'
import Typography from '@mui/material/Typography'
import { AnimatePresence, motion } from 'framer-motion'
import React, { useCallback, useEffect, useMemo, useState } from 'react'
import { POSE_INSTRUCTIONS } from '../constants'
import type { HistoryBoardImage, ItemTemplate, OutfitLayer, TryOnWardrobeItem, PoseImage } from '../types'
import { extractFileNameFromUrl } from '../types'
import { getFriendlyErrorMessage } from '../utils/errorUtils'
import { fileToDataUrl } from '../utils/imageUtils'
import { useMediaQuery } from '../utils/useMediaQuery'
import CanvasDisplay from './CanvasDisplay'
import EnlargedImageModal from './EnlargedImageModal'
import HistoryModal from './HistoryModal'
import OutfitStack from './OutfitStack'
import ShareDialog from './ShareDialog'
import Spinner from './Spinner'
import StartScreen from './StartScreen'
import WardrobeTabsContent from './WardrobeTabsContent'
import { ChevronDownIcon, ChevronUpIcon } from './icons'

const DAILY_LIMITS = {
  TRY_ON_IMAGES: 40,
  MODEL_PICTURES: 40
}

const MIN_LAYERS_TO_SAVE = 2
const MAX_PENDING_GARMENTS = 4
const SEASON_DATA: string[] = (itemData as { seasons?: string[] })?.seasons ?? ['Spring', 'Summer', 'Autumn', 'Winter']

const getAccessToken = (): string | null => {
  if (typeof window === 'undefined') return null
  return localStorage.getItem('accessToken')
}

const canGenerateTryOn = (modelUserData: ModelUserResponse | null) => {
  const used = modelUserData?.todayImageGeneratedCount || 0
  const remaining = Math.max(0, DAILY_LIMITS.TRY_ON_IMAGES - used)

  if (remaining <= 0) {
    return {
      canGenerate: false,
      message: `Daily try-on limit reached (${DAILY_LIMITS.TRY_ON_IMAGES}/${DAILY_LIMITS.TRY_ON_IMAGES}).`
    }
  }

  return { canGenerate: true, remaining }
}

const canGenerateModel = (modelUserData: ModelUserResponse | null) => {
  const used = modelUserData?.todayModelPictureCreatedCount || 0
  const remaining = Math.max(0, DAILY_LIMITS.MODEL_PICTURES - used)

  if (remaining <= 0) {
    return {
      canGenerate: false,
      message: `Daily model limit reached (${DAILY_LIMITS.MODEL_PICTURES}/${DAILY_LIMITS.MODEL_PICTURES}).`
    }
  }

  return { canGenerate: true, remaining }
}

const TryOnComponent: React.FC = () => {
  const { user, setUser, isAuthenticated } = useAuth()
  const { t } = useTranslation()
  const isMobile = useMediaQuery('(max-width: 767px)')

  const [modelImageUrl, setModelImageUrl] = useState<string | null>(null)
  const [modelFileName, setModelFileName] = useState<string | null>(null)
  const [poseImageFileNames, setPoseImageFileNames] = useState<string[]>([])
  const [outfitHistory, setOutfitHistory] = useState<OutfitLayer[]>([])
  const [currentOutfitIndex, setCurrentOutfitIndex] = useState(0)
  const [isLoading, setIsLoading] = useState(false)
  const [loadingMessage, setLoadingMessage] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [currentPoseIndex, setCurrentPoseIndex] = useState(0)
  const [isSheetCollapsed, setIsSheetCollapsed] = useState(false)
  const [allowAutoLoad, setAllowAutoLoad] = useState(true)
  const [pendingGarments, setPendingGarments] = useState<WardrobeCatalogItem[]>([])
  const [selectedOutfit, setSelectedOutfit] = useState<Outfit | null>(null)
  const [sidebarTab, setSidebarTab] = useState<'stack' | 'wardrobe'>('wardrobe')
  const [modelUserData, setModelUserData] = useState<ModelUserResponse | null>(null)
  const [isLoadingModelUser, setIsLoadingModelUser] = useState(true)
  const [isRestarting, setIsRestarting] = useState(false)
  const [historyImages, setHistoryImages] = useState<HistoryBoardImage[]>([])
  const [isHistoryModalOpen, setIsHistoryModalOpen] = useState(false)
  const [isLoadingHistory, setIsLoadingHistory] = useState(false)
  const [associatedItems, setAssociatedItems] = useState<ItemTemplate[]>([])
  const [isLoadingItems, setIsLoadingItems] = useState(false)
  const [currentHistoryBoardId, setCurrentHistoryBoardId] = useState<number | null>(null)
  const [shareImageUrl, setShareImageUrl] = useState<string | null>(null)
  const [isShareOpen, setIsShareOpen] = useState(false)
  const [enlargedImage, setEnlargedImage] = useState<string | null>(null)
  const [showSaveModal, setShowSaveModal] = useState(false)
  const [outfitName, setOutfitName] = useState('')
  const [outfitComment, setOutfitComment] = useState('')
  const [outfitIsFavorite, setOutfitIsFavorite] = useState(false)
  const [selectedSeasons, setSelectedSeasons] = useState<string[]>([])
  const [isSavingOutfit, setIsSavingOutfit] = useState(false)
  const [generatedPoseImages, setGeneratedPoseImages] = useState<Array<{ poseInstruction: string; imageUrl: string }>>([])

  const activeOutfitLayers = useMemo(
    () => outfitHistory.slice(0, currentOutfitIndex + 1),
    [outfitHistory, currentOutfitIndex]
  )

  const displayImageUrl = useMemo(() => {
    if (outfitHistory.length === 0) return modelImageUrl
    const currentLayer = outfitHistory[currentOutfitIndex]
    if (!currentLayer) return modelImageUrl
    const poseInstruction = POSE_INSTRUCTIONS[currentPoseIndex]
    const poseImage = currentLayer.poseImages[poseInstruction] || Object.values(currentLayer.poseImages)[0]
    return poseImage?.url || modelImageUrl
  }, [outfitHistory, currentOutfitIndex, currentPoseIndex, modelImageUrl])

  const availablePoseKeys = useMemo(() => {
    if (outfitHistory.length === 0) return []
    const currentLayer = outfitHistory[currentOutfitIndex]
    return currentLayer ? Object.keys(currentLayer.poseImages) : []
  }, [outfitHistory, currentOutfitIndex])

  const ensureToken = useCallback(() => {
    const token = getAccessToken()
    if (!token) {
      throw new Error(t('tryOn.errors.loginRequired'))
    }
    return token
  }, [t])

  const persistModelPicture = useCallback(
    async (base64Data: string | undefined) => {
      try {
        setError(t('tryOn.savingModel'))
        
        if (!base64Data) {
          throw new Error('No image data available to save')
        }
        
        const response = await workshopService.saveModelPicture({ 
          ImageBase64: base64Data
        })

        if (user) {
          const updatedUser = {
            ...user,
            modelPicture: response.fileName,
            modelPictureUrl: response.imageUrl
          }
          setUser(updatedUser)
          if (typeof window !== 'undefined') {
            localStorage.setItem('user', JSON.stringify(updatedUser))
          }
        }

        setModelFileName(response.fileName)
        setError(null)
      } catch (err) {
        const errorMessage = err instanceof Error ? err.message : t('tryOn.errors.saveModelFailed')
        setError(getFriendlyErrorMessage(err, errorMessage))
      }
    },
    [user, setUser, t]
  )

  const handleModelFinalized = useCallback(
    async (
      modelUrl: string,
      options?: {
        base64Data?: string
        originalFile?: File
        persist?: boolean
        fileName?: string
      }
    ) => {
      const { base64Data, persist = false, fileName } = options || {}
      setModelImageUrl(modelUrl)
      if (fileName) {
        setModelFileName(fileName)
      }
      const poseImage: PoseImage = {
        url: modelUrl,
        fileName: fileName || extractFileNameFromUrl(modelUrl)
      }
      setOutfitHistory([{ garment: null, poseImages: { [POSE_INSTRUCTIONS[0]]: poseImage } }])
      setCurrentOutfitIndex(0)
      setCurrentPoseIndex(0)
      setError(null)
      setIsSheetCollapsed(false)
      setAllowAutoLoad(true)

      if (persist) {
        void persistModelPicture(base64Data ?? modelUrl)
      }
    },
    [persistModelPicture]
  )

  const fetchModelUserData = useCallback(async () => {
    try {
      const data = await userService.getModelUser()
      setModelUserData(data)
    } catch (err) {
      console.error('Failed to load model user data', err)
    } finally {
      setIsLoadingModelUser(false)
    }
  }, [])

  useEffect(() => {
    if (allowAutoLoad && !modelImageUrl && modelUserData?.modelPictureUrl) {
      void handleModelFinalized(modelUserData.modelPictureUrl, {
        fileName: modelUserData.modelPicture,
        persist: false
      })
    }
  }, [allowAutoLoad, modelImageUrl, modelUserData?.modelPictureUrl, modelUserData?.modelPicture, handleModelFinalized])

  useEffect(() => {
    if (isAuthenticated && isLoadingModelUser) {
      void fetchModelUserData()
    }
  }, [isAuthenticated, isLoadingModelUser, fetchModelUserData])

  const fetchHistory = useCallback(async () => {
    const numericUserId = typeof user?.id === 'string' ? Number(user.id) : user?.id
    if (!numericUserId || Number.isNaN(numericUserId)) return
    setIsLoadingHistory(true)
    try {
      const images = await historyService.getHistoryBoardImages(numericUserId)
      setHistoryImages(images)
    } catch (err) {
      console.error('Failed to fetch history', err)
    } finally {
      setIsLoadingHistory(false)
    }
  }, [user?.id])

  useEffect(() => {
    if (user?.id) {
      void fetchHistory()
    }
  }, [user?.id, fetchHistory])

  const fetchAssociatedItems = useCallback(async (historyId: number, previewUrl: string) => {
    setIsLoadingItems(true)
    try {
      const info = await historyService.getHistoryBoardImageInfo(historyId)
      setAssociatedItems(info.itemsTemplate ?? [])
      setCurrentHistoryBoardId(historyId)
      setModelImageUrl(previewUrl)
      
      // Extract filename from selected history image URL and update modelFileName
      const extractedFileName = extractFileNameFromUrl(previewUrl)
      console.log('📸 fetchAssociatedItems - History Image Selected:')
      console.log('  previewUrl:', previewUrl.substring(0, 100) + '...')
      console.log('  extractedFileName:', extractedFileName)
      
      setModelFileName(extractedFileName)
      
      const poseImage: PoseImage = {
        url: previewUrl,
        fileName: extractedFileName
      }
      
      // Create outfit layers from associated items
      const itemLayers: OutfitLayer[] = (info.itemsTemplate ?? []).map((item, index) => {
        const garmentInfo: TryOnWardrobeItem = {
          id: `item-${item.id}`,
          name: item.name || item.categoryCode,
          url: item.imageUrl || item.imagePreview
        }
        
        return {
          garment: garmentInfo,
          poseImages: index === (info.itemsTemplate?.length ?? 1) - 1 
            ? { [POSE_INSTRUCTIONS[0]]: poseImage }
            : {}
        }
      })
      
      // Set outfit history with model as base + item layers
      setOutfitHistory([
        {
          garment: null,
          poseImages: { [POSE_INSTRUCTIONS[0]]: poseImage }
        },
        ...itemLayers
      ])
      
      setCurrentOutfitIndex(itemLayers.length)
      setCurrentPoseIndex(0)
      
      console.log('✅ modelFileName updated in state:', extractedFileName)
    } catch (err) {
      console.error('Failed to load associated items', err)
      setAssociatedItems([])
      // Fallback: just show the model without items
      const extractedFileName = extractFileNameFromUrl(previewUrl)
      console.log('⚠️ Error loading history items, setting modelFileName to:', extractedFileName)
      
      setModelFileName(extractedFileName)
      
      const poseImage: PoseImage = {
        url: previewUrl,
        fileName: extractedFileName
      }
      setOutfitHistory([
        {
          garment: null,
          poseImages: { [POSE_INSTRUCTIONS[0]]: poseImage }
        }
      ])
      setCurrentOutfitIndex(0)
      setCurrentPoseIndex(0)
    } finally {
      setIsLoadingItems(false)
    }
  }, [])

  const handleStartOver = () => {
    setAllowAutoLoad(false)
    setIsRestarting(true)
    setModelImageUrl(null)
    setModelFileName(null)
    setOutfitHistory([])
    setCurrentOutfitIndex(0)
    setIsLoading(false)
    setLoadingMessage('')
    setError(null)
    setCurrentPoseIndex(0)
    setIsSheetCollapsed(false)
    setPendingGarments([])
    setSelectedOutfit(null)
    setGeneratedPoseImages([])
  }

  const handleGenerateModel = useCallback(
    async (file: File) => {
      const token = ensureToken()
      const limitCheck = canGenerateModel(modelUserData)
      if (!limitCheck.canGenerate) {
        throw new Error(limitCheck.message)
      }

      if (modelUserData) {
        setModelUserData({
          ...modelUserData,
          todayModelPictureCreatedCount: (modelUserData.todayModelPictureCreatedCount || 0) + 1
        })
      }

      const imageDataUrl = await fileToDataUrl(file)

      try {
        const response = await workshopService.generateModelEnhancement({
          Images: [imageDataUrl]
        })

        // Extract filename from presigned URL for use in subsequent API calls
        const fileName = response.imageUrl?.split('/').pop()?.split('?')[0] || response.fileName || ''

        return {
          displayUrl: response.imageUrl,
          base64Data: response.ImageBase64,
          fileName
        }
      } catch (err) {
        if (modelUserData) {
          setModelUserData({
            ...modelUserData,
            todayModelPictureCreatedCount: Math.max(0, modelUserData.todayModelPictureCreatedCount - 1)
          })
        }
        throw err
      }
    },
    [ensureToken, modelUserData]
  )

  const handleItemSelect = useCallback(
    (item: WardrobeCatalogItem) => {
      if (!item.imageUrl) {
        setError(t('tryOn.errors.noImage'))
        return
      }
      setSelectedOutfit(null)
      setPendingGarments(prev => {
        if (prev.some(g => g.id === item.id)) {
          return prev.filter(g => g.id !== item.id)
        }
        if (prev.length >= MAX_PENDING_GARMENTS) {
          return prev
        }
        return [...prev, item]
      })
    },
    [t]
  )

  const handleRemovePendingGarment = useCallback((itemId: number) => {
    setPendingGarments(prev => prev.filter(g => g.id !== itemId))
  }, [])

  const handleOutfitSelect = useCallback((outfit: Outfit) => {
    setPendingGarments([])
    setSelectedOutfit(outfit)
  }, [])

  const handleGenerate = useCallback(async () => {
    if (!displayImageUrl || isLoading || (pendingGarments.length === 0 && !selectedOutfit)) return

    const limitCheck = canGenerateTryOn(modelUserData)
    if (!limitCheck.canGenerate) {
      setError(limitCheck.message ?? t('tryOn.generating.limitReached') ?? 'Generation limit reached for today.')
      return
    }

    setError(null)
    setIsLoading(true)

    setLoadingMessage(
      selectedOutfit
        ? t('tryOn.generating.outfit').replace('{name}', selectedOutfit.name || t('tryOn.outfit'))
        : t('tryOn.generating.items').replace('{count}', pendingGarments.length.toString())
    )

    try {
      const token = ensureToken()
      const currentPoseInstruction = POSE_INSTRUCTIONS[currentPoseIndex]

      if (!modelFileName) {
        throw new Error(t('tryOn.errors.modelNotLoaded'))
      }

      if (modelUserData) {
        setModelUserData({
          ...modelUserData,
          todayImageGeneratedCount: (modelUserData.todayImageGeneratedCount || 0) + 1
        })
      }

      const garmentFileNames = selectedOutfit
        ? [selectedOutfit.imageUrl?.split('/').pop()?.split('?')[0] || '']
        : pendingGarments.map(item => item.imageUrl?.split('/').pop()?.split('?')[0] || '')

      if (garmentFileNames.some(name => !name)) {
        throw new Error(t('tryOn.errors.extractFilenamesFailed'))
      }

      const allFileNames = [modelFileName, ...garmentFileNames]

      const clothingItemIdsPayload =
        !selectedOutfit && pendingGarments.length ? pendingGarments.map(item => item.id) : undefined

      // Debug: Log clothing item IDs
      console.log('🔍 DEBUG geminiTryOn - ClothingItemIds Info:')
      console.log('  selectedOutfit:', selectedOutfit ? `${selectedOutfit.name} (ID: ${selectedOutfit.id})` : 'None')
      console.log('  pendingGarments.length:', pendingGarments.length)
      console.log('  clothingItemIdsPayload:', clothingItemIdsPayload)
      console.log('  clothingItemIdsPayload type:', typeof clothingItemIdsPayload)
      if (clothingItemIdsPayload) {
        console.log('  clothingItemIdsPayload.length:', clothingItemIdsPayload.length)
        console.log('  clothingItemIdsPayload values:', clothingItemIdsPayload.map((id, idx) => `  [${idx}]: ${id} (type: ${typeof id})`).join('\n'))
        console.log('  pendingGarments details:', pendingGarments.map((g, idx) => `  [${idx}]: id=${g.id}, category=${g.categoryName}`).join('\n'))
      }

      const response = await workshopService.geminiTryOn(
        {
          Images: allFileNames,
          ...(clothingItemIdsPayload && clothingItemIdsPayload.length
            ? { clothingItemIds: clothingItemIdsPayload }
            : {})
        },
        '/Workshop/multiTryOn'
      )

      if (response.historyBoardId) {
        setCurrentHistoryBoardId(response.historyBoardId)
      }

      if (response.fileName) {
        setModelFileName(response.fileName)
      }

      // Use presigned URL directly for display and filename extraction
      const renderedImage = response.imageUrl || ''
      const renderedFileName = extractFileNameFromUrl(renderedImage) || response.fileName || ''
      const poseImage: PoseImage = {
        url: renderedImage,
        fileName: renderedFileName
      }

      const newLayers: OutfitLayer[] = selectedOutfit
        ? [
            {
              garment: {
                id: `outfit-${selectedOutfit.id}`,
                name: selectedOutfit.name || t('tryOn.outfit'),
                url: selectedOutfit.imageUrl!
              },
              poseImages: { [currentPoseInstruction]: poseImage }
            }
          ]
        : pendingGarments.map((item, index) => {
            const garmentInfo: TryOnWardrobeItem = {
              id: `item-${item.id}`,
              name: item.categoryName || `Item #${item.id}`,
              url: item.imageUrl!
            }

            return {
              garment: garmentInfo,
              poseImages: index === pendingGarments.length - 1 ? { [currentPoseInstruction]: poseImage } : {}
            }
          })

      // Clear pose image filenames array on new try-on attempt
      setPoseImageFileNames([])

      setOutfitHistory(prev => {
        const trimmed = prev.slice(0, currentOutfitIndex + 1)
        return [...trimmed, ...newLayers]
      })

      setCurrentOutfitIndex(prev => prev + (selectedOutfit ? 1 : pendingGarments.length))
      setPendingGarments([])
    } catch (err) {
      if (modelUserData) {
        setModelUserData({
          ...modelUserData,
          todayImageGeneratedCount: Math.max(0, (modelUserData.todayImageGeneratedCount || 1) - 1)
        })
      }
      const errorMessage = err instanceof Error ? err.message : t('tryOn.errors.applyGarmentsFailed')
      setError(getFriendlyErrorMessage(err, errorMessage))
    } finally {
      setIsLoading(false)
      setLoadingMessage('')
    }
  }, [
    displayImageUrl,
    isLoading,
    pendingGarments,
    selectedOutfit,
    currentOutfitIndex,
    currentPoseIndex,
    modelFileName,
    modelUserData,
    t,
    ensureToken
  ])

  const handleRemoveGarment = (index: number) => {
    setOutfitHistory(prev => prev.filter((_, i) => i !== index))
    if (currentOutfitIndex >= index && currentOutfitIndex > 0) {
      setCurrentOutfitIndex(prev => prev - 1)
    }
  }

  const handleResetOutfit = () => {
    setOutfitHistory(prev => [prev[0]])
    setCurrentOutfitIndex(0)
    setPendingGarments([])
    setSelectedOutfit(null)
    setError(null)
  }

  const handlePoseSelect = useCallback(
    async (newIndex: number) => {
      if (isLoading || outfitHistory.length === 0 || newIndex === currentPoseIndex) return

      const poseInstruction = POSE_INSTRUCTIONS[newIndex]
      const currentLayer = outfitHistory[currentOutfitIndex]
      if (!currentLayer) return

      if (currentLayer.poseImages[poseInstruction]) {
        setCurrentPoseIndex(newIndex)
        return
      }

      const baseImage = Object.values(currentLayer.poseImages)[0]
      if (!baseImage) return

      setError(null)
      setIsLoading(true)
      setLoadingMessage(t('tryOn.changingPose'))
      const previousPoseIndex = currentPoseIndex
      setCurrentPoseIndex(newIndex)

      try {
        // Extract filename from presigned URL - now stored as PoseImage object
        const imageFileName = baseImage.fileName || extractFileNameFromUrl(baseImage.url)

        console.log('🎬 handlePoseSelect: Starting pose variation')
        console.log('  Current modelFileName:', modelFileName)
        console.log('  Requesting new pose:', poseInstruction)
        console.log('  Using image filename for API:', imageFileName)

        const response = await workshopService.requestPoseVariation({
          Images: [imageFileName],
          PoseInstruction: poseInstruction
        })

        console.log('📸 Pose variation API response:', {
          imageUrl: response.imageUrl,
          fileName: response.fileName
        })

        // Store both URL and extracted filename in PoseImage object
        const newPoseImage: PoseImage = {
          url: response.imageUrl || '',
          fileName: extractFileNameFromUrl(response.imageUrl || '') || response.fileName || ''
        }

        console.log('💾 New PoseImage object:', {
          fileName: newPoseImage.fileName,
          url: newPoseImage.url?.substring(0, 100) + '...' // Truncate long URL for readability
        })

        setOutfitHistory(prev => {
          const updated = [...prev]
          const layer = { ...updated[currentOutfitIndex] }
          layer.poseImages = {
            ...layer.poseImages,
            [poseInstruction]: newPoseImage
          }
          updated[currentOutfitIndex] = layer
          return updated
        })
        
        console.log('📝 Updating modelFileName from:', modelFileName, 'to:', newPoseImage.fileName)
        console.log('📋 Adding to poseImageFileNames:', newPoseImage.fileName)
        
        // Update modelFileName to current displayed pose image's filename
        setModelFileName(newPoseImage.fileName)
        
        // Add new pose image filename to tracking array
        setPoseImageFileNames(prev => {
          const updated = [...prev, newPoseImage.fileName]
          console.log('📊 Updated poseImageFileNames array:', updated)
          return updated
        })

        // Add generated pose image to the gallery
        setGeneratedPoseImages(prev => {
          const exists = prev.some(img => img.poseInstruction === poseInstruction)
          if (exists) {
            return prev.map(img =>
              img.poseInstruction === poseInstruction
                ? { ...img, imageUrl: newPoseImage.url }
                : img
            )
          }
          return [...prev, { poseInstruction, imageUrl: newPoseImage.url }]
        })
        
        console.log('✅ Pose variation complete for:', poseInstruction)
      } catch (err) {
        setError(getFriendlyErrorMessage(err, t('tryOn.errors.changePoseFailed')))
        setCurrentPoseIndex(previousPoseIndex)
      } finally {
        setIsLoading(false)
        setLoadingMessage('')
      }
    },
    [currentPoseIndex, outfitHistory, currentOutfitIndex, isLoading, t]
  )

  const outfitStackCount = outfitHistory.length - 1 + pendingGarments.length + (selectedOutfit ? 1 : 0)

  const toggleSeason = (season: string) => {
    setSelectedSeasons(prev => (prev.includes(season) ? prev.filter(s => s !== season) : [...prev, season]))
  }

  const handleSaveOutfit = async () => {
    if (activeOutfitLayers.length < MIN_LAYERS_TO_SAVE || !currentHistoryBoardId) {
      setError('No try-on result to save. Please generate an outfit first.')
      return
    }

    setIsSavingOutfit(true)
    try {
      const clothingItemIds = activeOutfitLayers
        .slice(1)
        .map(layer => {
          if (!layer.garment) return null
          const numericId = parseInt(layer.garment.id.split('-').pop() || '', 10)
          return Number.isNaN(numericId) ? null : numericId
        })
        .filter((id): id is number => id !== null)

      // Collect all filenames from poseImages in the current outfit layer
      const currentLayer = outfitHistory[currentOutfitIndex]
      const allModelFileNames: string[] = []
      if (currentLayer && Object.keys(currentLayer.poseImages).length > 0) {
        Object.values(currentLayer.poseImages).forEach(poseImage => {
          if (poseImage.fileName && !allModelFileNames.includes(poseImage.fileName)) {
            allModelFileNames.push(poseImage.fileName)
          }
        })
      }

      console.log('💾 Saving outfit with modelFileName array:', allModelFileNames)

      await workshopService.saveTryOnOutfit({
        HistoryBoardId: currentHistoryBoardId,
        Name: outfitName || undefined,
        Comment: outfitComment || undefined,
        Seasons: selectedSeasons.length ? selectedSeasons : undefined,
        IsFavorite: outfitIsFavorite,
        modelFileName: allModelFileNames.length ? allModelFileNames : undefined,
        ClothingItemIds: clothingItemIds.length ? clothingItemIds : undefined
      })

      setShowSaveModal(false)
      setOutfitName('')
      setOutfitComment('')
      setSelectedSeasons([])
      setOutfitIsFavorite(false)
      setError(null)
    } catch (err) {
      setError(getFriendlyErrorMessage(err, 'Failed to save outfit'))
    } finally {
      setIsSavingOutfit(false)
    }
  }

  return (
    <Box component='main' sx={{ bgcolor: 'background.default', color: 'text.primary', height: '100%' }}>
      {!modelImageUrl ? (
        <Box
          sx={{
            display: 'flex',
            height: '100%',
            alignItems: 'center',
            justifyContent: 'center',
            bgcolor: 'background.default',
            p: 2
          }}
        >
          <StartScreen
            onModelFinalized={(modelUrl, options) => {
              setIsRestarting(false)
              void handleModelFinalized(modelUrl, options)
            }}
            onGenerateModel={handleGenerateModel}
            isAuthenticated={!!isAuthenticated}
            modelUserData={modelUserData}
            isRestarting={isRestarting}
          />
        </Box>
      ) : (
        <Box
          sx={{
            position: 'relative',
            display: 'flex',
            height: '100%',
            flexDirection: 'column',
            bgcolor: 'background.default'
          }}
        >
          <Box
            sx={{
              position: 'relative',
              display: 'flex',
              flex: 1,
              flexDirection: { xs: 'column', md: 'row' },
              overflow: 'hidden'
            }}
          >
            <Box
              sx={{
                position: 'relative',
                display: 'flex',
                flex: 1,
                alignItems: 'center',
                justifyContent: 'center',
                bgcolor: 'background.default'
              }}
            >
              <CanvasDisplay
                displayImageUrl={displayImageUrl}
                onStartOver={handleStartOver}
                isLoading={isLoading}
                loadingMessage={loadingMessage}
                onSelectPose={handlePoseSelect}
                poseInstructions={POSE_INSTRUCTIONS}
                currentPoseIndex={currentPoseIndex}
                availablePoseKeys={availablePoseKeys}
                showPoseMenu={outfitHistory.length > 0}
                onOpenHistory={() => setIsHistoryModalOpen(true)}
                onShare={() => {
                  setShareImageUrl(displayImageUrl)
                  setIsShareOpen(true)
                }}
                associatedItems={associatedItems}
                isLoadingItems={isLoadingItems}
              />
            </Box>
            <Box
              component='aside'
              sx={{
                position: { xs: 'absolute', md: 'relative' },
                bottom: 0,
                right: 0,
                height: { xs: 'auto', md: '100%' },
                width: { xs: '100%', md: '40%' },
                maxWidth: { md: 768 },
                overflow: 'hidden',
                borderTop: { xs: '1px solid', md: 'none' },
                borderLeft: { md: '1px solid' },
                borderColor: 'divider',
                bgcolor: 'background.paper',
                backdropFilter: 'blur(10px)',
                transform: isSheetCollapsed
                  ? { xs: `translateY(calc(100% - 2rem))`, md: 'translateY(0)' }
                  : 'translateY(0)',
                transition: 'transform 0.5s ease-in-out',
                zIndex: { xs: 10, md: 'auto' }
              }}
            >
              <Button
                onClick={() => setIsSheetCollapsed(prev => !prev)}
                sx={{
                  display: { xs: 'flex', md: 'none' },
                  height: 32,
                  width: '100%',
                  alignItems: 'center',
                  justifyContent: 'center',
                  bgcolor: 'action.hover',
                  borderRadius: 0,
                  minHeight: 32,
                  '&:hover': {
                    bgcolor: 'action.selected'
                  }
                }}
                aria-label={isSheetCollapsed ? t('tryOn.expandPanel') : t('tryOn.collapsePanel')}
              >
                {isSheetCollapsed ? (
                  <ChevronUpIcon style={{ width: 24, height: 24, color: 'var(--mui-palette-text-secondary)' }} />
                ) : (
                  <ChevronDownIcon style={{ width: 24, height: 24, color: 'var(--mui-palette-text-secondary)' }} />
                )}
              </Button>
              <Box
                sx={{
                  display: 'flex',
                  height: '100%',
                  flexDirection: 'column',
                  p: { xs: 2, md: 2.5 },
                  pb: { xs: 12, md: 2.5 }
                }}
              >
                {error && (
                  <Alert severity='error' sx={{ mb: 2, borderRadius: 2 }}>
                    <Typography variant='subtitle2' sx={{ fontWeight: 600, mb: 0.5 }}>
                      {t('tryOn.errors.somethingWentWrong')}
                    </Typography>
                    <Typography variant='body2'>{error}</Typography>
                  </Alert>
                )}

                <Box sx={{ mb: 2, flexShrink: 0, display: 'flex', gap: 1 }}>
                  <Button
                    variant='outlined'
                    fullWidth
                    onClick={() => setShowSaveModal(true)}
                    disabled={!currentHistoryBoardId}
                  >
                    {t('tryOn.saveOutfit') || 'Save this outfit'}
                  </Button>
                  <Button
                    variant='contained'
                    onClick={handleGenerate}
                    disabled={isLoading || (pendingGarments.length === 0 && !selectedOutfit)}
                    sx={{
                      py: 1.5,
                      borderRadius: 2,
                      fontWeight: 600,
                      background:
                        pendingGarments.length === 0 && !selectedOutfit
                          ? 'action.disabledBackground'
                          : 'linear-gradient(135deg, var(--mui-palette-primary-main) 0%, var(--mui-palette-error-main) 100%)',
                      color: 'white',
                      boxShadow: 2
                    }}
                  >
                    {isLoading ? (
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                        <CircularProgress size={20} sx={{ color: 'white' }} />
                        {t('tryOn.generating.label')}
                      </Box>
                    ) : selectedOutfit ? (
                      t('tryOn.generateOutfit')
                    ) : (
                      `${t('tryOn.generate')}${pendingGarments.length > 0 ? ` (${pendingGarments.length} ${t('tryOn.items')})` : ''}`
                    )}
                  </Button>
                </Box>

                <Box
                  sx={{
                    display: { xs: 'flex', md: 'none' },
                    gap: 1,
                    mb: 2,
                    borderBottom: '1px solid',
                    borderColor: 'divider',
                    flexShrink: 0,
                    position: 'relative',
                    zIndex: 20
                  }}
                >
                  <Button
                    onClick={() => setSidebarTab('stack')}
                    sx={{
                      px: 2,
                      py: 1,
                      fontWeight: 500,
                      borderRadius: 0,
                      borderBottom: sidebarTab === 'stack' ? '2px solid' : 'none',
                      borderColor: sidebarTab === 'stack' ? 'primary.main' : 'transparent',
                      color: sidebarTab === 'stack' ? 'primary.main' : 'text.secondary'
                    }}
                  >
                    {t('tryOn.outfitStack')}
                    {outfitStackCount > 0 && (
                      <Badge badgeContent={outfitStackCount} color='primary' sx={{ ml: 1 }}>
                        <Box />
                      </Badge>
                    )}
                  </Button>
                  <Button
                    onClick={() => setSidebarTab('wardrobe')}
                    sx={{
                      px: 2,
                      py: 1,
                      fontWeight: 500,
                      borderRadius: 0,
                      borderBottom: sidebarTab === 'wardrobe' ? '2px solid' : 'none',
                      borderColor: sidebarTab === 'wardrobe' ? 'primary.main' : 'transparent',
                      color: sidebarTab === 'wardrobe' ? 'primary.main' : 'text.secondary'
                    }}
                  >
                    {t('tryOn.wardrobe.title')}
                  </Button>
                </Box>

                <Box sx={{ display: { xs: 'flex', md: 'none' }, flex: 1, overflow: 'hidden', flexDirection: 'column' }}>
                  {sidebarTab === 'stack' ? (
                    <Box sx={{ overflowY: 'auto', flex: 1 }}>
                      <OutfitStack
                        outfitHistory={activeOutfitLayers}
                        onRemoveGarment={handleRemoveGarment}
                        onResetOutfit={handleResetOutfit}
                        pendingGarments={pendingGarments}
                        selectedOutfit={selectedOutfit}
                        onRemovePendingGarment={handleRemovePendingGarment}
                        onRemoveOutfit={() => setSelectedOutfit(null)}
                      />
                    </Box>
                  ) : (
                    <WardrobeTabsContent
                      userId={user?.id}
                      onItemSelect={handleItemSelect}
                      onOutfitSelect={handleOutfitSelect}
                      showUploadButton={true}
                      compactMode={true}
                      selectedItems={pendingGarments}
                      selectedOutfit={selectedOutfit}
                    />
                  )}
                </Box>

                <Box sx={{ display: { xs: 'none', md: 'flex' }, flex: 1, overflow: 'hidden', gap: 2 }}>
                  <Box
                    sx={{
                      flex: 1,
                      display: 'flex',
                      flexDirection: 'column',
                      overflow: 'hidden',
                      borderRight: '1px solid',
                      borderColor: 'divider',
                      pr: 2,
                      gap: 2
                    }}
                  >
                    {/* Outfit Stack Section - Top Half */}
                    <Box sx={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden', minHeight: 0 }}>
                      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 2 }}>
                        <Typography variant='h6' fontWeight={600}>
                          {t('tryOn.outfitStack')}
                        </Typography>
                        {outfitStackCount > 0 && (
                          <Badge badgeContent={outfitStackCount} color='primary'>
                            <Box />
                          </Badge>
                        )}
                      </Box>
                      <Box sx={{ overflowY: 'auto', flex: 1 }}>
                        <OutfitStack
                          outfitHistory={activeOutfitLayers}
                          onRemoveGarment={handleRemoveGarment}
                          onResetOutfit={handleResetOutfit}
                          pendingGarments={pendingGarments}
                          selectedOutfit={selectedOutfit}
                          onRemovePendingGarment={handleRemovePendingGarment}
                          onRemoveOutfit={() => setSelectedOutfit(null)}
                        />
                      </Box>
                    </Box>

                    {/* Pose Images Section - Bottom Half */}
                    {generatedPoseImages.length > 0 && (
                      <Box
                        sx={{
                          flex: 1,
                          flexDirection: 'column',
                          overflow: 'hidden',
                          minHeight: 0,
                          borderTop: '1px solid',
                          borderColor: 'divider',
                          pt: 2,
                          width: '100%',
                          maxWidth: '100%'
                        }}
                      >
                        <Typography variant='h6' fontWeight={600} sx={{ mb: 2, flexShrink: 0 }}>
                          {t('tryOn.poseGallery.title') || 'Generated Poses'}
                        </Typography>
                        <Box
                          sx={{
                            display: 'grid',
                            gridTemplateColumns: 'repeat(2, 1fr)',
                            gap: 1.5,
                            flex: 1,
                            minHeight: 0,
                            overflow: 'auto',
                            maxWidth: '100%'
                          }}
                        >
                          {generatedPoseImages.map((poseImg, index) => {
                            const poseLabel = POSE_INSTRUCTIONS[POSE_INSTRUCTIONS.indexOf(poseImg.poseInstruction)]
                            const key = POSE_INSTRUCTIONS.indexOf(poseImg.poseInstruction)
                            const t_key = key >= 0 ? `tryOn.poses.${poseLabel?.toLowerCase()}` : poseImg.poseInstruction

                            return (
                              <Box
                                key={`pose-${index}`}
                                onClick={() => setEnlargedImage(poseImg.imageUrl)}
                                sx={{
                                  cursor: 'pointer',
                                  borderRadius: 1,
                                  overflow: 'hidden',
                                  border: '1px solid',
                                  borderColor: 'divider',
                                  bgcolor: 'action.hover',
                                  transition: 'all 0.3s ease',
                                  aspectRatio: '1/1',
                                  minWidth: 0,
                                  minHeight: 0,
                                  '&:hover': {
                                    transform: 'scale(1.05)',
                                    boxShadow: 2,
                                    borderColor: 'primary.main'
                                  }
                                }}
                              >
                                <Box
                                  component='img'
                                  src={poseImg.imageUrl}
                                  alt={poseImg.poseInstruction}
                                  sx={{
                                    width: '100%',
                                    height: '100%',
                                    objectFit: 'cover'
                                  }}
                                  onError={(e) => {
                                    const img = e.target as HTMLImageElement
                                    if (!img.src.includes('/placeholder.png')) {
                                      img.src = '/placeholder.png'
                                    }
                                  }}
                                />
                              </Box>
                            )
                          })}
                        </Box>
                      </Box>
                    )}
                  </Box>
                  <Box sx={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
                    <Typography variant='h6' fontWeight={600} sx={{ mb: 2 }}>
                      {t('tryOn.wardrobe.title')}
                    </Typography>
                    <Box sx={{ flex: 1, overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
                      <WardrobeTabsContent
                        userId={user?.id}
                        onItemSelect={handleItemSelect}
                        onOutfitSelect={handleOutfitSelect}
                        showUploadButton={true}
                        compactMode={true}
                        selectedItems={pendingGarments}
                        selectedOutfit={selectedOutfit}
                      />
                    </Box>
                  </Box>
                </Box>
              </Box>
            </Box>
          </Box>
          <AnimatePresence>
            {isLoading && isMobile && (
              <motion.div
                style={{
                  position: 'fixed',
                  inset: 0,
                  zIndex: 50,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  background: 'rgba(0,0,0,0.8)',
                  backdropFilter: 'blur(10px)'
                }}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
              >
                <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                  <Spinner />
                  {loadingMessage && (
                    <Typography
                      variant='h6'
                      sx={{ mt: 2, px: 2, textAlign: 'center', fontWeight: 500, color: 'white' }}
                    >
                      {loadingMessage}
                    </Typography>
                  )}
                </Box>
              </motion.div>
            )}
          </AnimatePresence>
        </Box>
      )}

      <HistoryModal
        open={isHistoryModalOpen}
        onClose={() => setIsHistoryModalOpen(false)}
        historyImages={historyImages}
        isLoading={isLoadingHistory}
        onRefresh={fetchHistory}
        onImageClick={image => {
          setIsHistoryModalOpen(false)
          void fetchAssociatedItems(image.id, image.url)
        }}
      />

      <ShareDialog open={isShareOpen} onClose={() => setIsShareOpen(false)} imageId={shareImageUrl} />

      <EnlargedImageModal
        open={Boolean(enlargedImage)}
        imageUrl={enlargedImage}
        onClose={() => setEnlargedImage(null)}
      />

      <Dialog open={showSaveModal} onClose={() => setShowSaveModal(false)} maxWidth='sm' fullWidth>
        <DialogTitle component='div'>{t('tryOn.saveOutfitTitle') || 'Save outfit'}</DialogTitle>
        <DialogContent dividers>
          <Stack spacing={2}>
            <TextField
              label={t('tryOn.outfitName') || 'Outfit name'}
              value={outfitName}
              onChange={e => setOutfitName(e.target.value)}
              fullWidth
            />
            <TextField
              label={t('tryOn.outfitComment') || 'Comment'}
              value={outfitComment}
              onChange={e => setOutfitComment(e.target.value)}
              fullWidth
              multiline
              minRows={3}
            />
            <FormControlLabel
              control={<Checkbox checked={outfitIsFavorite} onChange={e => setOutfitIsFavorite(e.target.checked)} />}
              label={t('tryOn.addToFavorites') || 'Add to favorites'}
            />
            <Box>
              <Typography variant='subtitle2' sx={{ mb: 1 }}>
                {t('tryOn.seasons') || 'Seasons'}
              </Typography>
              <Stack direction='row' spacing={1} flexWrap='wrap' useFlexGap>
                {SEASON_DATA.map(season => (
                  <Chip
                    key={season}
                    label={season}
                    color={selectedSeasons.includes(season) ? 'primary' : 'default'}
                    onClick={() => toggleSeason(season)}
                    sx={{ mb: 1 }}
                  />
                ))}
              </Stack>
            </Box>
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setShowSaveModal(false)}>{t('common.cancel') || 'Cancel'}</Button>
          <Button onClick={handleSaveOutfit} disabled={isSavingOutfit} variant='contained'>
            {isSavingOutfit ? <CircularProgress size={20} sx={{ color: 'white' }} /> : t('common.save') || 'Save'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  )
}

export default TryOnComponent
