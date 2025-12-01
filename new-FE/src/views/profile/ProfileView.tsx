'use client'

import React, { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Box from '@mui/material/Box'
import Typography from '@mui/material/Typography'
import Card from '@mui/material/Card'
import CardContent from '@mui/material/CardContent'
import Button from '@mui/material/Button'
import TextField from '@mui/material/TextField'
import Dialog from '@mui/material/Dialog'
import DialogTitle from '@mui/material/DialogTitle'
import DialogContent from '@mui/material/DialogContent'
import DialogActions from '@mui/material/DialogActions'
import IconButton from '@mui/material/IconButton'
import CircularProgress from '@mui/material/CircularProgress'
import InputAdornment from '@mui/material/InputAdornment'
import Alert from '@mui/material/Alert'
import Avatar from '@mui/material/Avatar'
import { useTheme } from '@mui/material/styles'
import { useAuth } from '@/@core/contexts/AuthContext'
import { useTranslation } from '@/@core/hooks/useTranslation'
import { userService } from '@/services/user.service'
import { creditService } from '@/services/credit.service'
import { showErrorToast, showSuccessToast } from '@/services/toast.service'
import type { UserProfile } from '@/services/user.types'

const ProfileView: React.FC = () => {
  const theme = useTheme()
  const router = useRouter()
  const { user, setUser } = useAuth()
  const { t, lang } = useTranslation()

  const [loading, setLoading] = useState(true)
  const [profile, setProfile] = useState<UserProfile | null>(null)
  const [creditBalance, setCreditBalance] = useState<number>(0)
  const [loadingCredits, setLoadingCredits] = useState(false)

  // Edit modal states
  const [showEditModal, setShowEditModal] = useState(false)
  const [editDisplayName, setEditDisplayName] = useState('')
  const [editBio, setEditBio] = useState('')
  const [editHeight, setEditHeight] = useState('')
  const [editWeight, setEditWeight] = useState('')
  const [editProfileImage, setEditProfileImage] = useState<string | null>(null)
  const [profileImageFile, setProfileImageFile] = useState<File | null>(null)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [bmi, setBmi] = useState<number | null>(null)

  // Check authentication and fetch data
  useEffect(() => {
    const fetchData = async () => {
      const accessToken = localStorage.getItem('accessToken')

      if (!accessToken) {
        router.push(`/${lang}/login`)
        return
      }

      try {
        setLoading(true)
        await Promise.all([fetchUserProfile(), fetchCreditBalance()])
      } catch (err) {
        console.error('Error fetching profile data:', err)
      } finally {
        setLoading(false)
      }
    }

    fetchData()
  }, [router, lang])

  // Calculate BMI whenever height or weight changes
  useEffect(() => {
    if (editHeight && editWeight) {
      const heightInMeters = parseFloat(editHeight) / 100 // Convert cm to meters
      const weightInKg = parseFloat(editWeight)
      if (heightInMeters > 0 && weightInKg > 0) {
        const calculatedBmi = weightInKg / (heightInMeters * heightInMeters)
        setBmi(parseFloat(calculatedBmi.toFixed(1)))
      }
    } else {
      setBmi(null)
    }
  }, [editHeight, editWeight])

  const fetchUserProfile = async () => {
    try {
      // Try to get from backend API first
      const profileData = await userService.getUserProfileFromBackend()
      setProfile(profileData)
      
      // Update user context with fetched profile data
      if (user && setUser) {
        const updatedUser = {
          ...user,
          displayName: profileData.displayName || user.displayName,
          avatar: profileData.profilePictureUrl || user.avatar
        }
        setUser(updatedUser)
        localStorage.setItem('user', JSON.stringify(updatedUser))
      }
    } catch (err) {
      console.error('Failed to fetch user profile from backend, trying alternative:', err)
      
      // Fallback to /users/me endpoint
      try {
        const profileData = await userService.getUserProfile()
        setProfile(profileData)
      } catch (fallbackErr) {
        console.error('Failed to fetch user profile:', fallbackErr)
      }
    }
  }

  const fetchCreditBalance = async () => {
    setLoadingCredits(true)
    try {
      const data = await creditService.getCreditBalance()
      setCreditBalance(data.balance || 0)
    } catch (err) {
      console.error('Failed to fetch credit balance:', err)
    } finally {
      setLoadingCredits(false)
    }
  }

  const handleEditProfile = () => {
    if (!profile) return
    
    setEditDisplayName(profile.displayName || user?.displayName || '')
    setEditBio(profile.bio || '')
    setEditHeight(profile.height?.toString() || '')
    setEditWeight(profile.weight?.toString() || '')
    setEditProfileImage(profile.profilePictureUrl || user?.avatar || null)
    setProfileImageFile(null)
    setError(null)
    setShowEditModal(true)
  }

  const handleProfileImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      setProfileImageFile(file)
      const reader = new FileReader()
      reader.onload = (e) => {
        setEditProfileImage(e.target?.result as string)
      }
      reader.readAsDataURL(file)
    }
  }

  const handleSaveProfile = async () => {
    setSaving(true)
    setError(null)

    try {
      const profileData: {
        displayName?: string
        bio?: string
        height?: number
        weight?: number
        profileImage?: File
      } = {}

      if (editDisplayName) profileData.displayName = editDisplayName
      if (editBio !== undefined) profileData.bio = editBio

      // Validate height
      if (editHeight) {
        const heightNum = parseFloat(editHeight)
        if (isNaN(heightNum) || heightNum <= 0) {
          setError(t('profile.errors.invalidHeight') || 'Chiều cao phải là số hợp lệ lớn hơn 0')
          setSaving(false)
          return
        }
        profileData.height = heightNum
      }

      // Validate weight
      if (editWeight) {
        const weightNum = parseFloat(editWeight)
        if (isNaN(weightNum) || weightNum <= 0) {
          setError(t('profile.errors.invalidWeight') || 'Cân nặng phải là số hợp lệ lớn hơn 0')
          setSaving(false)
          return
        }
        profileData.weight = weightNum
      }

      if (profileImageFile) profileData.profileImage = profileImageFile

      // Update profile
      const updatedProfile = await userService.updateUserProfile(profileData)

      // Update local profile state immediately
      setProfile(updatedProfile)

      // Update user context - always update if user exists
      if (user && setUser) {
        const updatedUser = {
          ...user,
          displayName: updatedProfile.displayName || user.displayName,
          // Use profilePictureUrl from response, with fallback to preview or current avatar
          avatar: updatedProfile.profilePictureUrl || user.avatar
        }
        setUser(updatedUser)
        localStorage.setItem('user', JSON.stringify(updatedUser))
      }

      // Reload profile after a short delay to get the latest data including new avatar URL
      setTimeout(async () => {
        try {
          const latestProfile = await userService.getUserProfileFromBackend()
          setProfile(latestProfile)
          
          // Update user context again with latest data
          if (user && setUser && latestProfile.profilePictureUrl) {
            const refreshedUser = {
              ...user,
              avatar: latestProfile.profilePictureUrl
            }
            setUser(refreshedUser)
            localStorage.setItem('user', JSON.stringify(refreshedUser))
            
            // Clear preview image now that we have the real URL
            setProfileImageFile(null)
            setEditProfileImage(null)
          }
        } catch (err) {
          console.error('Failed to reload profile:', err)
          // Still clear preview even if reload fails
          setProfileImageFile(null)
          setEditProfileImage(null)
        }
      }, 500)

      // Close modal
      setShowEditModal(false)
      showSuccessToast(t('profile.success.update') || 'Cập nhật profile thành công!')
    } catch (err) {
      console.error('Failed to save profile:', err)
      
      let errorMessage = t('profile.errors.updateFailed') || 'Không thể cập nhật profile. Vui lòng thử lại.'
      
      if (err && typeof err === 'object' && 'response' in err) {
        const errorWithResponse = err as { response: Response }
        try {
          const errorData = await errorWithResponse.response.json()
          if (errorData.errors) {
            const errorMessages = Object.entries(errorData.errors)
              .map(([field, messages]) => {
                if (Array.isArray(messages)) {
                  return `${field}: ${messages.join(', ')}`
                }
                return `${field}: ${messages}`
              })
              .join('\n')
            errorMessage = errorMessages
          } else if (errorData.message) {
            errorMessage = errorData.message
          }
        } catch {
          // Ignore JSON parse errors
        }
      } else if (err instanceof Error) {
        errorMessage = err.message
      }
      
      setError(errorMessage)
    } finally {
      setSaving(false)
    }
  }

  const handleCancelEdit = () => {
    setShowEditModal(false)
    setEditDisplayName('')
    setEditBio('')
    setEditHeight('')
    setEditWeight('')
    setEditProfileImage(null)
    setProfileImageFile(null)
    setError(null)
    setBmi(null)
  }

  const displayName = profile?.displayName || user?.displayName || user?.email || 'User'
  const bio = profile?.bio || ''
  const height = profile?.height
  const weight = profile?.weight
  // Use preview image if available, otherwise use profile or user avatar
  const profileImageUrl = editProfileImage || profile?.profilePictureUrl || user?.avatar

  // Calculate BMI for display - MUST be before early return to follow Rules of Hooks
  const displayBmi = React.useMemo(() => {
    if (height && weight) {
      const heightInMeters = height / 100
      const weightInKg = weight
      if (heightInMeters > 0 && weightInKg > 0) {
        return parseFloat((weightInKg / (heightInMeters * heightInMeters)).toFixed(1))
      }
    }
    return null
  }, [height, weight])

  // Show loading state
  if (loading) {
    return (
      <Box
        sx={{
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          minHeight: '50vh'
        }}
      >
        <CircularProgress />
      </Box>
    )
  }

  return (
    <Box sx={{ p: { xs: 2, md: 4 } }}>
      {/* Cover Photo Section */}
      <Box
        sx={{
          position: 'relative',
          mb: { xs: 10, sm: 12, md: 14 },
          borderRadius: { xs: 1, sm: 2 },
          overflow: 'visible'
        }}
      >
        <Box
          sx={{
            height: { xs: 128, sm: 160, md: 192 },
            width: '100%',
            borderRadius: { xs: 1, sm: 2 },
            overflow: 'hidden',
            background: `linear-gradient(135deg, ${theme.palette.primary.main} 0%, ${theme.palette.secondary.main} 100%)`
          }}
        />

        {/* Profile Picture */}
        <Box
          sx={{
            position: 'absolute',
            bottom: { xs: -40, sm: -48, md: -56 },
            left: { xs: 3, sm: 4, md: 6 },
            zIndex: 2
          }}
        >
          <Avatar
            src={profileImageUrl || undefined}
            alt={displayName}
            sx={{
              width: { xs: 80, sm: 96, md: 112 },
              height: { xs: 80, sm: 96, md: 112 },
              border: `4px solid ${theme.palette.background.paper}`,
              bgcolor: theme.palette.primary.main,
              fontSize: { xs: '2rem', sm: '2.5rem', md: '3rem' },
              fontWeight: 'bold',
              boxShadow: theme.shadows[8]
            }}
          >
            {displayName.charAt(0).toUpperCase()}
          </Avatar>
        </Box>
      </Box>

      {/* Profile Info Section */}
      <Card sx={{ mb: 3, mt: { xs: 5, sm: 6, md: 7 } }}>
        <CardContent>
          <Box
            sx={{
              display: 'flex',
              flexDirection: { xs: 'column', sm: 'row' },
              alignItems: { xs: 'flex-start', sm: 'flex-start' },
              justifyContent: 'space-between',
              gap: 2
            }}
          >
            <Box sx={{ flex: 1, minWidth: 0 }}>
              <Typography variant="h4" component="h1" gutterBottom sx={{ fontWeight: 'bold' }}>
                {displayName}
              </Typography>
              <Typography variant="body2" color="text.secondary" sx={{ wordBreak: 'break-word' }}>
                {bio || (t('profile.noBio') || 'Chưa có tiểu sử. Nhấp vào Chỉnh sửa profile để thêm.')}
              </Typography>
            </Box>

            <Button
              variant="contained"
              startIcon={<i className="tabler-edit" />}
              onClick={handleEditProfile}
              sx={{ minWidth: { xs: '100%', sm: 'auto' } }}
            >
              {t('profile.edit') || 'Chỉnh sửa profile'}
            </Button>
          </Box>
        </CardContent>
      </Card>

      {/* User Info Cards */}
      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', lg: 'repeat(2, 1fr)' }, gap: 3 }}>
        {/* Credit Balance Card */}
        <Card
          sx={{
            background: `linear-gradient(135deg, ${theme.palette.primary.main} 0%, ${theme.palette.secondary.main} 100%)`,
            color: 'white'
          }}
        >
          <CardContent>
            <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 2 }}>
              <Typography variant="h6" sx={{ fontWeight: 600 }}>
                {t('profile.creditBalance') || 'Số dư Credit'}
              </Typography>
              <Box
                sx={{
                  animation: loadingCredits ? 'spin 1s linear infinite' : 'none',
                  '@keyframes spin': {
                    from: { transform: 'rotate(0deg)' },
                    to: { transform: 'rotate(360deg)' }
                  }
                }}
              >
                <i className="tabler-bolt" style={{ fontSize: '32px' }} />
              </Box>
            </Box>
            <Box sx={{ display: 'flex', alignItems: 'baseline', gap: 1, mb: 2 }}>
              <Typography variant="h3" sx={{ fontWeight: 'bold' }}>
                {creditBalance}
              </Typography>
              <Typography variant="h6" sx={{ opacity: 0.9 }}>
                {t('profile.credits') || 'credits'}
              </Typography>
            </Box>
            <Typography variant="body2" sx={{ opacity: 0.9, mb: 2 }}>
              ≈ {creditBalance} {t('profile.aiGenerationsRemaining') || 'lần tạo AI còn lại'}
            </Typography>
            <Button
              variant="contained"
              fullWidth
              onClick={() => router.push(`/${lang}/credits`)}
              sx={{
                bgcolor: 'white',
                color: theme.palette.primary.main,
                '&:hover': {
                  bgcolor: 'rgba(255, 255, 255, 0.9)'
                }
              }}
            >
              {t('profile.buyMoreCredits') || 'Mua thêm Credits'}
            </Button>
          </CardContent>
        </Card>

        {/* Account Info Card */}
        <Card>
          <CardContent>
            <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 3 }}>
              <Typography variant="h6" sx={{ fontWeight: 600 }}>
                {t('profile.accountInfo') || 'Thông tin tài khoản'}
              </Typography>
              <i className="tabler-activity" style={{ fontSize: '24px', color: theme.palette.text.secondary }} />
            </Box>
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', pb: 2, borderBottom: 1, borderColor: 'divider' }}>
                <Typography variant="body2" color="text.secondary">
                  {t('profile.email') || 'Email'}
                </Typography>
                <Typography variant="body2" sx={{ fontWeight: 500, maxWidth: '60%', textAlign: 'right', wordBreak: 'break-word' }}>
                  {user?.email || '-'}
                </Typography>
              </Box>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', pb: 2, borderBottom: 1, borderColor: 'divider' }}>
                <Typography variant="body2" color="text.secondary">
                  {t('profile.displayName') || 'Tên hiển thị'}
                </Typography>
                <Typography variant="body2" sx={{ fontWeight: 500 }}>
                  {displayName || (t('profile.notSet') || 'Chưa đặt')}
                </Typography>
              </Box>
              <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                <Typography variant="body2" color="text.secondary">
                  {t('profile.memberSince') || 'Thành viên từ'}
                </Typography>
                <Typography variant="body2" sx={{ fontWeight: 500 }}>
                  {profile?.createDate
                    ? new Date(profile.createDate).toLocaleDateString('vi-VN', {
                        month: 'short',
                        year: 'numeric'
                      })
                    : new Date().toLocaleDateString('vi-VN', {
                        month: 'short',
                        year: 'numeric'
                      })}
                </Typography>
              </Box>
            </Box>
          </CardContent>
        </Card>

        {/* BMI Info Card */}
        <Card sx={{ gridColumn: { xs: '1', lg: '1 / -1' } }}>
          <CardContent>
            <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 3 }}>
              <Typography variant="h6" sx={{ fontWeight: 600 }}>
                {t('profile.bodyMeasurements') || 'Số đo cơ thể'}
              </Typography>
              <i className="tabler-weight" style={{ fontSize: '24px', color: theme.palette.text.secondary }} />
            </Box>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
              {t('profile.bmiDescription') || 'Theo dõi chỉ số BMI để hỗ trợ đề xuất kích thước quần áo'}
            </Typography>

            {height && weight && displayBmi ? (
              <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: 'repeat(3, 1fr)' }, gap: 2 }}>
                {/* Height Display */}
                <Card variant="outlined">
                  <CardContent>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
                      <i className="tabler-ruler" style={{ fontSize: '20px', color: theme.palette.text.secondary }} />
                      <Typography variant="body2" color="text.secondary">
                        {t('profile.height') || 'Chiều cao'}
                      </Typography>
                    </Box>
                    <Typography variant="h5" sx={{ fontWeight: 'bold' }}>
                      {height}{' '}
                      <Typography component="span" variant="body2" color="text.secondary">
                        cm
                      </Typography>
                    </Typography>
                  </CardContent>
                </Card>

                {/* Weight Display */}
                <Card variant="outlined">
                  <CardContent>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
                      <i className="tabler-weight" style={{ fontSize: '20px', color: theme.palette.text.secondary }} />
                      <Typography variant="body2" color="text.secondary">
                        {t('profile.weight') || 'Cân nặng'}
                      </Typography>
                    </Box>
                    <Typography variant="h5" sx={{ fontWeight: 'bold' }}>
                      {weight}{' '}
                      <Typography component="span" variant="body2" color="text.secondary">
                        kg
                      </Typography>
                    </Typography>
                  </CardContent>
                </Card>

                {/* BMI Display */}
                <Card
                  variant="outlined"
                  sx={{
                    bgcolor: theme.palette.mode === 'dark' ? 'rgba(255, 255, 255, 0.05)' : 'rgba(0, 0, 0, 0.02)',
                    borderColor: theme.palette.primary.main
                  }}
                >
                  <CardContent>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
                      <i className="tabler-activity" style={{ fontSize: '20px', color: theme.palette.primary.main }} />
                      <Typography variant="body2" color="text.secondary">
                        BMI
                      </Typography>
                    </Box>
                    <Typography variant="h5" sx={{ fontWeight: 'bold', color: theme.palette.primary.main }}>
                      {displayBmi}
                    </Typography>
                  </CardContent>
                </Card>
              </Box>
            ) : (
              <Box sx={{ textAlign: 'center', py: 4 }}>
                <i className="tabler-activity" style={{ fontSize: '48px', color: theme.palette.text.disabled, marginBottom: 2 }} />
                <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                  {t('profile.noMeasurements') || 'Chưa có số đo nào được ghi lại'}
                </Typography>
                <Button variant="text" onClick={handleEditProfile} size="small">
                  {t('profile.addMeasurements') || 'Thêm số đo của bạn'}
                </Button>
              </Box>
            )}
          </CardContent>
        </Card>
      </Box>

      {/* Edit Profile Modal */}
      <Dialog
        open={showEditModal}
        onClose={handleCancelEdit}
        maxWidth="sm"
        fullWidth
        PaperProps={{
          sx: {
            maxHeight: '90vh'
          }
        }}
      >
        <DialogTitle sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <Typography variant="h6">{t('profile.editTitle') || 'Chỉnh sửa Profile'}</Typography>
          <IconButton onClick={handleCancelEdit} disabled={saving} size="small">
            <i className="tabler-x" />
          </IconButton>
        </DialogTitle>

        <DialogContent dividers>
          {/* Error Message */}
          {error && (
            <Alert severity="error" sx={{ mb: 3 }}>
              {error}
            </Alert>
          )}

          {/* Profile Image Section */}
          <Box sx={{ mb: 3 }}>
            <Typography variant="body2" fontWeight={500} sx={{ mb: 2 }}>
              {t('profile.profilePicture') || 'Ảnh đại diện'}
            </Typography>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
              <Avatar
                src={editProfileImage || undefined}
                alt={editDisplayName}
                sx={{
                  width: 80,
                  height: 80,
                  fontSize: '2rem',
                  fontWeight: 'bold',
                  bgcolor: theme.palette.primary.main
                }}
              >
                {editDisplayName.charAt(0).toUpperCase()}
              </Avatar>
              <Box sx={{ flex: 1 }}>
                <input
                  accept="image/*"
                  style={{ display: 'none' }}
                  id="profile-image-upload"
                  type="file"
                  onChange={handleProfileImageChange}
                />
                <label htmlFor="profile-image-upload">
                  <Button variant="outlined" component="span" startIcon={<i className="tabler-upload" />} fullWidth>
                    {t('profile.uploadPhoto') || 'Tải ảnh lên'}
                  </Button>
                </label>
                <Typography variant="caption" color="text.secondary" sx={{ mt: 1, display: 'block' }}>
                  JPG, PNG hoặc GIF. Kích thước tối đa 5MB.
                </Typography>
              </Box>
            </Box>
          </Box>

          {/* Display Name Section */}
          <Box sx={{ mb: 3 }}>
            <Typography variant="body2" fontWeight={500} sx={{ mb: 1 }}>
              {t('profile.displayName') || 'Tên hiển thị'}
            </Typography>
            <TextField
              fullWidth
              value={editDisplayName}
              onChange={(e) => setEditDisplayName(e.target.value)}
              placeholder={t('profile.displayNamePlaceholder') || 'Nhập tên hiển thị của bạn'}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <i className="tabler-user" />
                  </InputAdornment>
                )
              }}
            />
            <Typography variant="caption" color="text.secondary" sx={{ mt: 1, display: 'block' }}>
              {t('profile.displayNameHint') || 'Đây là cách tên của bạn sẽ xuất hiện với người khác.'}
            </Typography>
          </Box>

          {/* Bio Section */}
          <Box sx={{ mb: 3 }}>
            <Typography variant="body2" fontWeight={500} sx={{ mb: 1 }}>
              {t('profile.bio') || 'Tiểu sử'}
            </Typography>
            <TextField
              fullWidth
              multiline
              rows={3}
              value={editBio}
              onChange={(e) => setEditBio(e.target.value)}
              placeholder={t('profile.bioPlaceholder') || 'Hãy cho chúng tôi biết về bạn...'}
            />
            <Typography variant="caption" color="text.secondary" sx={{ mt: 1, display: 'block' }}>
              {t('profile.bioHint') || 'Mô tả ngắn cho profile của bạn. Tối đa 150 ký tự.'}
            </Typography>
          </Box>

          {/* BMI Section */}
          <Box>
            <Typography variant="body2" fontWeight={500} sx={{ mb: 2 }}>
              {t('profile.bodyMeasurements') || 'Số đo cơ thể'}
            </Typography>
            <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 2, mb: 2 }}>
              {/* Height Input */}
              <TextField
                label={t('profile.height') || 'Chiều cao (cm)'}
                type="number"
                value={editHeight}
                onChange={(e) => setEditHeight(e.target.value)}
                placeholder="170"
                InputProps={{
                  startAdornment: (
                    <InputAdornment position="start">
                      <i className="tabler-ruler" />
                    </InputAdornment>
                  )
                }}
              />

              {/* Weight Input */}
              <TextField
                label={t('profile.weight') || 'Cân nặng (kg)'}
                type="number"
                value={editWeight}
                onChange={(e) => setEditWeight(e.target.value)}
                placeholder="70"
                InputProps={{
                  startAdornment: (
                    <InputAdornment position="start">
                      <i className="tabler-weight" />
                    </InputAdornment>
                  )
                }}
              />
            </Box>
            {bmi && (
              <Alert severity="info" sx={{ mb: 2 }}>
                <Typography variant="body2">
                  {t('profile.yourBMI') || 'BMI của bạn'}: <strong>{bmi}</strong>
                </Typography>
              </Alert>
            )}
            <Typography variant="caption" color="text.secondary">
              {t('profile.measurementsHint') || 'Được sử dụng cho đề xuất kích thước quần áo được cá nhân hóa.'}
            </Typography>
          </Box>

          {/* Info Box */}
          <Alert severity="info" sx={{ mt: 3 }}>
            <Typography variant="body2">
              {t('profile.saveInfo') || 'Các thay đổi sẽ được lưu vào profile của bạn. Đảm bảo thông tin của bạn chính xác.'}
            </Typography>
          </Alert>
        </DialogContent>

        <DialogActions>
          <Button onClick={handleCancelEdit} disabled={saving}>
            {t('profile.cancel') || 'Hủy'}
          </Button>
          <Button onClick={handleSaveProfile} disabled={saving} variant="contained" startIcon={saving ? <CircularProgress size={16} /> : undefined}>
            {saving ? (t('profile.saving') || 'Đang lưu...') : (t('profile.saveChanges') || 'Lưu thay đổi')}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  )
}

export default ProfileView

