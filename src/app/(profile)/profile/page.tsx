"use client";

import { Header, Sidebar } from "../../components";
import { useAuth } from "../../contexts/AuthContext";
import {
  Edit2,
  X,
  Upload,
  User as UserIcon,
  Zap,
  Activity,
  Ruler,
  Weight,
} from "lucide-react";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { API } from "../../lib/api";
import { redirectToLogin } from "../../lib/authRedirect";

export default function ProfilePage() {
  const { user } = useAuth();
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(true);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editDisplayName, setEditDisplayName] = useState("");
  const [editBio, setEditBio] = useState("");
  const [bio, setBio] = useState("");
  const [editProfileImage, setEditProfileImage] = useState<string | null>(null);
  const [profileImageFile, setProfileImageFile] = useState<File | null>(null);
  
  // Error and success messages
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  
  // Credit balance
  const [creditBalance, setCreditBalance] = useState<number>(0);
  const [loadingCredits, setLoadingCredits] = useState(false);
  
  // BMI Info
  const [height, setHeight] = useState<string>("");
  const [weight, setWeight] = useState<string>("");
  const [bmi, setBmi] = useState<number | null>(null);

  // Check authentication and fetch data on component mount
  useEffect(() => {
    const checkAuth = async () => {
      const accessToken = localStorage.getItem("accessToken");

      if (!accessToken) {
        redirectToLogin(router, {
          message: "Please log in to access your profile",
          returnUrl: "/profile"
        });
        return;
      }

      // Fetch user profile and credit balance
      await Promise.all([
        fetchUserProfile(),
        fetchCreditBalance()
      ]);
      
      setIsLoading(false);
    };

    checkAuth();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [router]);

  // Calculate BMI whenever height or weight changes
  useEffect(() => {
    if (height && weight) {
      const heightInMeters = parseFloat(height) / 100; // Convert cm to meters
      const weightInKg = parseFloat(weight);
      if (heightInMeters > 0 && weightInKg > 0) {
        const calculatedBmi = weightInKg / (heightInMeters * heightInMeters);
        setBmi(parseFloat(calculatedBmi.toFixed(1)));
      }
    } else {
      setBmi(null);
    }
  }, [height, weight]);

  // Auto-dismiss success message after 3 seconds
  useEffect(() => {
    if (successMessage) {
      const timer = setTimeout(() => {
        setSuccessMessage(null);
      }, 3000);
      return () => clearTimeout(timer);
    }
  }, [successMessage]);

  const fetchUserProfile = async () => {
    try {
      const token = localStorage.getItem("accessToken");
      if (!token) return;

      const profile = await API.User.getUserProfile(token);
      
      // Update states with profile data
      setBio(profile.bio || "");
      setHeight(profile.height?.toString() || "");
      setWeight(profile.weight?.toString() || "");

      // Update user context with fetched profile data
      if (user) {
        user.displayName = profile.displayName || user.displayName;
        // Backend returns profilePictureUrl
        user.avatar = profile.profilePictureUrl || user.avatar;
        localStorage.setItem("user", JSON.stringify(user));
      }
    } catch (err) {
      console.error("Failed to fetch user profile:", err);
      // Don't block the page if profile fetch fails
    }
  };

  const fetchCreditBalance = async () => {
    setLoadingCredits(true);
    try {
      const token = localStorage.getItem("accessToken");
      if (!token) return;

      const data = await API.Credit.getCreditBalance(token);
      setCreditBalance(data.balance);
    } catch (err) {
      console.error("Failed to fetch credit balance:", err);
    } finally {
      setLoadingCredits(false);
    }
  };

  // Show loading state while checking authentication
  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-cyan-500 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading...</p>
        </div>
      </div>
    );
  }

  const handleSidebarAction = (action: string, data?: unknown) => {
    console.log("Sidebar action:", action, data);
  };

  const handleHeaderAction = (action: string) => {
    console.log("Header action:", action);
  };

  const handleEditProfile = () => {
    setEditDisplayName(user?.displayName || "");
    setEditBio(bio); // Load current bio into edit mode
    setEditProfileImage(user?.avatar || null);
    setShowEditModal(true);
  };

  const handleProfileImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setProfileImageFile(file);
      const reader = new FileReader();
      reader.onload = (e) => {
        setEditProfileImage(e.target?.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSaveProfile = async () => {
    try {
      const token = localStorage.getItem("accessToken");
      if (!token) {
        setErrorMessage("No access token found. Please log in again.");
        return;
      }

      setIsLoading(true);
      setErrorMessage(null);
      setSuccessMessage(null);

      // Prepare profile data (only send what changed)
      const profileData: {
        displayName?: string;
        bio?: string;
        height?: number;
        weight?: number;
        profileImage?: File;
      } = {};

      if (editDisplayName) profileData.displayName = editDisplayName;
      if (editBio !== undefined) profileData.bio = editBio;
      
      // Client-side validation for Height
      if (height) {
        const heightNum = parseFloat(height);
        if (isNaN(heightNum)) {
          setErrorMessage("Height must be a valid number");
          setIsLoading(false);
          return;
        }
        if (heightNum <= 0) {
          setErrorMessage("Height must be greater than 0");
          setIsLoading(false);
          return;
        }
        profileData.height = heightNum;
      }

      // Client-side validation for Weight
      if (weight) {
        const weightNum = parseFloat(weight);
        if (isNaN(weightNum)) {
          setErrorMessage("Weight must be a valid number");
          setIsLoading(false);
          return;
        }
        if (weightNum <= 0) {
          setErrorMessage("Weight must be greater than 0");
          setIsLoading(false);
          return;
        }
        profileData.weight = weightNum;
      }

      if (profileImageFile) profileData.profileImage = profileImageFile;

      // Update profile on backend
      const updatedProfile = await API.User.updateUserProfile(token, profileData);
      
      // Update local state with response from backend
      setBio(updatedProfile.bio || "");
      setHeight(updatedProfile.height?.toString() || "");
      setWeight(updatedProfile.weight?.toString() || "");
      // BMI is calculated client-side from height/weight via useEffect

      // Update user context if displayName changed
      if (updatedProfile.displayName && user) {
        user.displayName = updatedProfile.displayName;
        // Backend returns profilePictureUrl
        user.avatar = updatedProfile.profilePictureUrl;
        localStorage.setItem("user", JSON.stringify(user));
      }
      
      // Close the modal
      setShowEditModal(false);
      setSuccessMessage("Profile updated successfully!");
      
    } catch (err) {
      console.error("Failed to save profile:", err);
      
      // Parse backend validation errors
      if (err && typeof err === 'object' && 'response' in err) {
        const errorWithResponse = err as { response: Response };
        try {
          const errorData = await errorWithResponse.response.json();
          if (errorData.errors) {
            // Handle ASP.NET validation errors
            const errorMessages = Object.entries(errorData.errors)
              .map(([field, messages]) => {
                if (Array.isArray(messages)) {
                  return `${field}: ${messages.join(", ")}`;
                }
                return `${field}: ${messages}`;
              })
              .join("\n");
            setErrorMessage(errorMessages);
          } else if (errorData.message) {
            setErrorMessage(errorData.message);
          } else {
            setErrorMessage("Failed to update profile. Please try again.");
          }
        } catch {
          setErrorMessage("Failed to update profile. Please try again.");
        }
      } else {
        const errorMessage = err instanceof Error ? err.message : "Failed to update profile. Please try again.";
        setErrorMessage(errorMessage);
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleCancelEdit = () => {
    setShowEditModal(false);
    setEditDisplayName("");
    setEditBio("");
    setEditProfileImage(null);
    setProfileImageFile(null);
  };

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      {/* Header - Fixed positioning */}
      <div className="sticky top-0 z-40 bg-white shadow-sm">
        <Header
          onUpgrade={() => handleHeaderAction("upgrade")}
          onDownload={() => handleHeaderAction("download")}
          onSettings={() => handleHeaderAction("settings")}
          onNotifications={() => handleHeaderAction("notifications")}
          onHelp={() => handleHeaderAction("help")}
          onProfile={() => handleHeaderAction("profile")}
        />
      </div>

      <div className="flex flex-1">
        {/* Sidebar - Hidden on mobile, shown on desktop */}
        <div className="hidden lg:block lg:w-64 xl:w-72 flex-shrink-0">
          <Sidebar
            onCreateNew={() => handleSidebarAction("create-new")}
            onNavigationClick={(itemId) =>
              handleSidebarAction("navigation", itemId)
            }
            onInviteMembers={() => handleSidebarAction("invite-members")}
            onCreateSpace={() => handleSidebarAction("create-space")}
          />
        </div>

        {/* Main Content - REMOVED overflow-y-auto */}
        <main className="flex-1 bg-gray-50">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-6">
            {/* Cover Photo Section */}
            <div className="relative mb-16 sm:mb-20">
              {/* Cover Image - Responsive height */}
              <div className="h-32 sm:h-40 md:h-48 w-full rounded-b-xl sm:rounded-b-2xl overflow-hidden bg-gradient-to-r from-cyan-400 to-blue-600"></div>

              {/* Profile Picture - Responsive size and position */}
              <div className="absolute -bottom-12 sm:-bottom-16 left-4 sm:left-8">
                {user && user.avatar ? (
                  <img
                    src={user.avatar}
                    alt={user.displayName || "User"}
                    className="w-20 h-20 sm:w-24 sm:h-24 md:w-28 md:h-28 rounded-full border-4 border-white shadow-lg object-cover bg-white"
                  />
                ) : (
                  <div className="w-20 h-20 sm:w-24 sm:h-24 md:w-28 md:h-28 rounded-full border-4 border-white shadow-lg bg-cyan-400 flex items-center justify-center text-white text-2xl sm:text-3xl md:text-4xl font-bold">
                    {user && user.displayName
                      ? user.displayName.charAt(0).toUpperCase()
                      : user && user.email
                      ? user.email.charAt(0).toUpperCase()
                      : "U"}
                  </div>
                )}
              </div>
            </div>

            {/* Profile Info Section */}
            <div className="px-4 sm:px-6 lg:px-8 pb-6 bg-white rounded-lg shadow-sm mb-6">
              <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
                <div className="flex-1 min-w-0">
                  <h1 className="text-xl sm:text-2xl md:text-3xl font-bold text-gray-900 mb-1 truncate">
                    {user?.displayName || user?.email || "User Name"}
                  </h1>
                  <p className="text-gray-600 text-sm sm:text-base break-words">
                    {bio || "No bio yet. Click Edit profile to add one."}
                  </p>
                </div>

                {/* Action Buttons */}
                <div className="flex items-center space-x-3">
                  <button
                    onClick={handleEditProfile}
                    className="flex items-center space-x-2 px-3 sm:px-4 py-2 bg-cyan-500 text-white rounded-lg hover:bg-cyan-600 transition-colors shadow-sm text-sm sm:text-base"
                  >
                    <Edit2 size={16} className="sm:w-5 sm:h-5" />
                    <span className="font-medium">Edit profile</span>
                  </button>
                </div>
              </div>
            </div>

            {/* User Info Section */}
            <div className="pb-6">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
                {/* Credit Balance Card */}
                <div className="bg-gradient-to-br from-cyan-500 to-blue-600 rounded-xl p-4 sm:p-6 text-white shadow-lg">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="text-base sm:text-lg font-semibold">Credit Balance</h3>
                    <Zap className={`w-6 h-6 sm:w-8 sm:h-8 ${loadingCredits ? 'animate-spin' : ''}`} />
                  </div>
                  <div className="flex items-baseline space-x-2 mb-2">
                    <p className="text-3xl sm:text-4xl font-bold">{creditBalance}</p>
                    <span className="text-lg sm:text-xl text-cyan-100">credits</span>
                  </div>
                  <p className="text-cyan-100 text-xs sm:text-sm mb-4">
                    ≈ {creditBalance} AI generations remaining
                  </p>
                  <button
                    onClick={() => router.push('/credit-packs')}
                    className="w-full bg-white text-cyan-600 px-4 py-2 rounded-lg font-medium hover:bg-cyan-50 transition-colors text-sm sm:text-base"
                  >
                    Buy More Credits
                  </button>
                </div>

                {/* Account Info Card */}
                <div className="bg-white rounded-xl border border-gray-200 p-4 sm:p-6 shadow-sm">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="text-base sm:text-lg font-semibold text-gray-900">Account Info</h3>
                    <Activity className="w-5 h-5 sm:w-6 sm:h-6 text-gray-400" />
                  </div>
                  <div className="space-y-3">
                    <div className="flex items-center justify-between py-2 border-b border-gray-100">
                      <span className="text-xs sm:text-sm text-gray-600">Email</span>
                      <span className="text-xs sm:text-sm font-medium text-gray-900 truncate ml-2">{user?.email}</span>
                    </div>
                    <div className="flex items-center justify-between py-2 border-b border-gray-100">
                      <span className="text-xs sm:text-sm text-gray-600">Display Name</span>
                      <span className="text-xs sm:text-sm font-medium text-gray-900 truncate ml-2">{user?.displayName || "Not set"}</span>
                    </div>
                    <div className="flex items-center justify-between py-2">
                      <span className="text-xs sm:text-sm text-gray-600">Member Since</span>
                      <span className="text-xs sm:text-sm font-medium text-gray-900">
                        {new Date().toLocaleDateString('en-US', { month: 'short', year: 'numeric' })}
                      </span>
                    </div>
                  </div>
                </div>

                {/* BMI Info Card */}
                <div className="bg-white rounded-xl border border-gray-200 p-4 sm:p-6 shadow-sm lg:col-span-2">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="text-base sm:text-lg font-semibold text-gray-900">Body Measurements</h3>
                    <Weight className="w-5 h-5 sm:w-6 sm:h-6 text-gray-400" />
                  </div>
                  <p className="text-xs sm:text-sm text-gray-600 mb-4">
                    Track your Body Mass Index to help with clothing size recommendations
                  </p>
                  
                  {height && weight && bmi ? (
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
                      {/* Height Display */}
                      <div className="bg-gray-50 rounded-lg p-3 sm:p-4 border border-gray-200">
                        <div className="flex items-center space-x-2 mb-2">
                          <Ruler size={16} className="sm:w-5 sm:h-5 text-gray-400" />
                          <span className="text-xs sm:text-sm text-gray-600">Height</span>
                        </div>
                        <p className="text-xl sm:text-2xl font-bold text-gray-900">{height} <span className="text-sm sm:text-base font-normal text-gray-600">cm</span></p>
                      </div>

                      {/* Weight Display */}
                      <div className="bg-gray-50 rounded-lg p-3 sm:p-4 border border-gray-200">
                        <div className="flex items-center space-x-2 mb-2">
                          <Weight size={16} className="sm:w-5 sm:h-5 text-gray-400" />
                          <span className="text-xs sm:text-sm text-gray-600">Weight</span>
                        </div>
                        <p className="text-xl sm:text-2xl font-bold text-gray-900">{weight} <span className="text-sm sm:text-base font-normal text-gray-600">kg</span></p>
                      </div>

                      {/* BMI Display */}
                      <div className="bg-gradient-to-r from-cyan-50 to-blue-50 rounded-lg p-3 sm:p-4 border border-cyan-200">
                        <div className="flex items-center space-x-2 mb-2">
                          <Activity size={16} className="sm:w-5 sm:h-5 text-cyan-600" />
                          <span className="text-xs sm:text-sm text-gray-600">BMI</span>
                        </div>
                        <p className="text-xl sm:text-2xl font-bold text-gray-900">{bmi}</p>
                      </div>
                    </div>
                  ) : (
                    <div className="text-center py-6 sm:py-8">
                      <Activity className="w-10 h-10 sm:w-12 sm:h-12 text-gray-300 mx-auto mb-3" />
                      <p className="text-gray-500 text-xs sm:text-sm mb-3">No measurements recorded yet</p>
                      <button
                        onClick={handleEditProfile}
                        className="text-cyan-600 hover:text-cyan-700 text-xs sm:text-sm font-medium"
                      >
                        Add your measurements
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </main>
      </div>

      {/* Edit Profile Modal - Responsive */}
      {showEditModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
            {/* Modal Header */}
            <div className="px-4 sm:px-6 py-3 sm:py-4 border-b border-gray-200 flex items-center justify-between sticky top-0 bg-white z-10">
              <h2 className="text-lg sm:text-xl font-bold text-gray-900">Edit Profile</h2>
              <button
                onClick={handleCancelEdit}
                className="text-gray-400 hover:text-gray-600 transition-colors"
              >
                <X size={20} className="sm:w-6 sm:h-6" />
              </button>
            </div>

            {/* Modal Content */}
            <div className="px-4 sm:px-6 py-4 sm:py-6 space-y-4 sm:space-y-6">
              {/* Profile Image Section */}
              <div className="space-y-3">
                <label className="block text-xs sm:text-sm font-medium text-gray-700">
                  Profile Picture
                </label>
                <div className="flex flex-col sm:flex-row items-center sm:items-start space-y-3 sm:space-y-0 sm:space-x-4">
                  {/* Current/Preview Image */}
                  <div className="flex-shrink-0">
                    {editProfileImage ? (
                      <img
                        src={editProfileImage}
                        alt="Profile preview"
                        className="w-16 h-16 sm:w-20 sm:h-20 rounded-full object-cover border-2 border-gray-200"
                      />
                    ) : (
                      <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-cyan-400 flex items-center justify-center text-white text-xl sm:text-2xl font-bold border-2 border-gray-200">
                        {editDisplayName
                          ? editDisplayName.charAt(0).toUpperCase()
                          : "U"}
                      </div>
                    )}
                  </div>

                  {/* Upload Button */}
                  <div className="flex-1 w-full">
                    <label
                      htmlFor="profile-image-upload"
                      className="inline-flex items-center justify-center w-full sm:w-auto space-x-2 px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-lg cursor-pointer transition-colors border border-gray-300"
                    >
                      <Upload size={14} className="sm:w-4 sm:h-4" />
                      <span className="text-xs sm:text-sm font-medium">Upload Photo</span>
                    </label>
                    <input
                      id="profile-image-upload"
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={handleProfileImageChange}
                    />
                    <p className="text-xs text-gray-500 mt-2 text-center sm:text-left">
                      JPG, PNG or GIF. Max size 5MB.
                    </p>
                  </div>
                </div>
              </div>

              {/* Display Name Section */}
              <div className="space-y-2 sm:space-y-3">
                <label
                  htmlFor="display-name"
                  className="block text-xs sm:text-sm font-medium text-gray-700"
                >
                  Display Name
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <UserIcon size={16} className="sm:w-5 sm:h-5 text-gray-400" />
                  </div>
                  <input
                    id="display-name"
                    type="text"
                    value={editDisplayName}
                    onChange={(e) => setEditDisplayName(e.target.value)}
                    placeholder="Enter your display name"
                    className="w-full pl-9 sm:pl-10 pr-4 py-2 sm:py-2.5 text-sm sm:text-base border border-gray-300 rounded-lg focus:ring-2 focus:ring-cyan-500 focus:border-transparent transition-all"
                  />
                </div>
                <p className="text-xs text-gray-500">
                  This is how your name will appear to others.
                </p>
              </div>

              {/* Bio Section */}
              <div className="space-y-2 sm:space-y-3">
                <label
                  htmlFor="bio"
                  className="block text-xs sm:text-sm font-medium text-gray-700"
                >
                  Bio
                </label>
                <textarea
                  id="bio"
                  value={editBio}
                  onChange={(e) => setEditBio(e.target.value)}
                  placeholder="Tell us about yourself..."
                  rows={3}
                  className="w-full px-3 sm:px-4 py-2 sm:py-2.5 text-sm sm:text-base border border-gray-300 rounded-lg focus:ring-2 focus:ring-cyan-500 focus:border-transparent transition-all resize-none"
                />
                <p className="text-xs text-gray-500">
                  Brief description for your profile. Maximum 150 characters.
                </p>
              </div>

              {/* BMI Section */}
              <div className="space-y-2 sm:space-y-3">
                <label className="block text-xs sm:text-sm font-medium text-gray-700">
                  Body Measurements
                </label>
                <div className="grid grid-cols-2 gap-2 sm:gap-3">
                  {/* Height Input */}
                  <div>
                    <label htmlFor="edit-height" className="block text-xs text-gray-600 mb-1">
                      Height (cm)
                    </label>
                    <div className="relative">
                      <div className="absolute inset-y-0 left-0 pl-2 sm:pl-3 flex items-center pointer-events-none">
                        <Ruler size={14} className="sm:w-4 sm:h-4 text-gray-400" />
                      </div>
                      <input
                        id="edit-height"
                        type="number"
                        value={height}
                        onChange={(e) => setHeight(e.target.value)}
                        placeholder="170"
                        className="w-full pl-7 sm:pl-9 pr-2 sm:pr-3 py-1.5 sm:py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-cyan-500 focus:border-transparent transition-all"
                      />
                    </div>
                  </div>

                  {/* Weight Input */}
                  <div>
                    <label htmlFor="edit-weight" className="block text-xs text-gray-600 mb-1">
                      Weight (kg)
                    </label>
                    <div className="relative">
                      <div className="absolute inset-y-0 left-0 pl-2 sm:pl-3 flex items-center pointer-events-none">
                        <Weight size={14} className="sm:w-4 sm:h-4 text-gray-400" />
                      </div>
                      <input
                        id="edit-weight"
                        type="number"
                        value={weight}
                        onChange={(e) => setWeight(e.target.value)}
                        placeholder="70"
                        className="w-full pl-7 sm:pl-9 pr-2 sm:pr-3 py-1.5 sm:py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-cyan-500 focus:border-transparent transition-all"
                      />
                    </div>
                  </div>
                </div>
                {bmi && (
                  <div className="flex items-center space-x-2 p-2 sm:p-3 bg-cyan-50 rounded-lg border border-cyan-200">
                    <Activity size={14} className="sm:w-4 sm:h-4 text-cyan-600" />
                    <span className="text-xs sm:text-sm text-gray-700">
                      Your BMI: <span className="font-bold text-cyan-700">{bmi}</span>
                    </span>
                  </div>
                )}
                <p className="text-xs text-gray-500">
                  Used for personalized clothing size recommendations.
                </p>
              </div>

              {/* Info Box */}
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 sm:p-4">
                <div className="flex items-start space-x-2 sm:space-x-3">
                  <div className="flex-shrink-0">
                    <svg
                      className="w-4 h-4 sm:w-5 sm:h-5 text-blue-500"
                      fill="currentColor"
                      viewBox="0 0 20 20"
                    >
                      <path
                        fillRule="evenodd"
                        d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z"
                        clipRule="evenodd"
                      />
                    </svg>
                  </div>
                  <div className="flex-1">
                    <p className="text-xs sm:text-sm text-blue-800">
                      Changes will be saved to your profile. Make sure your
                      information is accurate.
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="px-4 sm:px-6 py-3 sm:py-4 border-t border-gray-200 flex items-center justify-end space-x-2 sm:space-x-3 sticky bottom-0 bg-white">
              <button
                onClick={handleCancelEdit}
                disabled={isLoading}
                className="px-3 sm:px-4 py-1.5 sm:py-2 text-sm sm:text-base border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 transition-colors font-medium disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Cancel
              </button>
              <button
                onClick={handleSaveProfile}
                disabled={isLoading}
                className="px-3 sm:px-4 py-1.5 sm:py-2 text-sm sm:text-base bg-cyan-500 text-white rounded-lg hover:bg-cyan-600 transition-colors font-medium disabled:opacity-50 disabled:cursor-not-allowed flex items-center space-x-2"
              >
                {isLoading ? (
                  <>
                    <div className="animate-spin rounded-full h-3 w-3 sm:h-4 sm:w-4 border-b-2 border-white"></div>
                    <span>Saving...</span>
                  </>
                ) : (
                  <span>Save Changes</span>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Error Toast Notification - Responsive positioning */}
      {errorMessage && (
        <div className="fixed top-4 right-4 left-4 sm:left-auto sm:right-4 z-50 animate-slide-in">
          <div className="bg-white rounded-lg shadow-xl border-l-4 border-red-500 p-3 sm:p-4 max-w-md mx-auto sm:mx-0">
            <div className="flex items-start space-x-2 sm:space-x-3">
              <div className="flex-shrink-0">
                <svg className="h-5 w-5 sm:h-6 sm:w-6 text-red-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              <div className="flex-1 min-w-0">
                <h3 className="text-xs sm:text-sm font-semibold text-gray-900 mb-1">Error</h3>
                <p className="text-xs sm:text-sm text-gray-600 whitespace-pre-line break-words">{errorMessage}</p>
              </div>
              <button
                onClick={() => setErrorMessage(null)}
                className="flex-shrink-0 text-gray-400 hover:text-gray-600 transition-colors"
              >
                <X size={18} className="sm:w-5 sm:h-5" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Success Toast Notification - Responsive positioning */}
      {successMessage && (
        <div className="fixed top-4 right-4 left-4 sm:left-auto sm:right-4 z-50 animate-slide-in">
          <div className="bg-white rounded-lg shadow-xl border-l-4 border-green-500 p-3 sm:p-4 max-w-md mx-auto sm:mx-0">
            <div className="flex items-start space-x-2 sm:space-x-3">
              <div className="flex-shrink-0">
                <svg className="h-5 w-5 sm:h-6 sm:w-6 text-green-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              <div className="flex-1 min-w-0">
                <h3 className="text-xs sm:text-sm font-semibold text-gray-900 mb-1">Success</h3>
                <p className="text-xs sm:text-sm text-gray-600 break-words">{successMessage}</p>
              </div>
              <button
                onClick={() => setSuccessMessage(null)}
                className="flex-shrink-0 text-gray-400 hover:text-gray-600 transition-colors"
              >
                <X size={18} className="sm:w-5 sm:h-5" />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
