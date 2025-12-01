export interface UserProfile {
  id: number
  username?: string
  displayName?: string
  email: string
  profilePicture?: string
  profilePictureUrl?: string
  modelPicture?: string
  modelPictureUrl?: string
  bio?: string
  height?: number
  weight?: number
  bmi?: number
  createDate?: string
  updatedAt?: string
  availableToken?: number
  referralCode?: string
  todayModelPictureCreatedCount?: number
  todayImageGeneratedCount?: number
}

export interface ModelUserResponse {
  modelPicture?: string
  modelPictureUrl?: string
  todayModelPictureCreatedCount: number
  todayImageGeneratedCount: number
}

