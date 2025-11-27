"use client";

import React, { useRef, useState, useEffect } from "react";
import { Cropper, CropperRef } from "react-advanced-cropper";
import "react-advanced-cropper/dist/style.css";
import { useAuth } from "@/app/contexts/AuthContext";
import { useRouter } from "next/navigation";
import { API_ENDPOINTS, getAuthHeaders } from "@/app/lib/api/config";
import { Header } from "../../../components";
import NavigationSidebar from "../../../components/NavigationSidebar";
import ResponsiveNavigation from "../../../components/ResponsiveNavigation";
import { Menu, X } from "lucide-react";
import itemData from "@/../public/item.json";

// Import our new hooks and components
import { useWebcam } from "./useWebcam";
import { useImageSegmentation } from "./useImageSegmentation";
import { useItemForm } from "./useItemForm";
import { PhotoGuideModal } from "./PhotoGuideModal";
import { SaveItemModal } from "./SaveItemModal";

// Photo guide images
const photoGuideImages = [
  {
    id: 1,
    url: "/photoguide/example1.jpg",
    label: "Picture Example 1",
    description: "Clear, well-lit garment on plain background",
  },
  {
    id: 2,
    url: "/photoguide/example2.jpg",
    label: "Picture Example 2",
    description: "Item laid flat, no wrinkles",
  },
  {
    id: 3,
    url: "/photoguide/example3.jpg",
    label: "Picture Example 3",
    description: "Full view of the garment",
  },
  {
    id: 4,
    url: "/photoguide/example4.jpg",
    label: "Picture Example 4",
    description: "Centered in frame",
  },
  {
    id: 5,
    url: "/photoguide/example5.jpg",
    label: "Picture Example 5",
    description: "No shadows or reflections",
  },
  {
    id: 6,
    url: "/photoguide/example6.jpg",
    label: "Picture Example 6",
    description: "High contrast for easy segmentation",
  },
];

const WebcamDemo = () => {
  const { user } = useAuth();
  const router = useRouter();

  // Use our custom hooks
  const webcam = useWebcam();
  const segmentation = useImageSegmentation();
  const itemForm = useItemForm();

  // Additional states
  const [showCropper, setShowCropper] = useState(false);
  const [croppedImage, setCroppedImage] = useState<string | null>(null);
  const cropperRef = useRef<CropperRef>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const deviceCameraInputRef = useRef<HTMLInputElement>(null);
  const [showPhotoGuideModal, setShowPhotoGuideModal] = useState(false);
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  // Check authentication
  useEffect(() => {
    const checkAuth = () => {
      const storedUser = localStorage.getItem("user");
      const storedToken = localStorage.getItem("accessToken");

      if (!storedUser || !storedToken) {
        setAuthError("Authentication token not found. Please log in again.");
        return false;
      }

      return true;
    };

    checkAuth();
  }, []);

  // Handle image upload
  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      webcam.setError("Please select a valid image file");
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      webcam.setError("Image file is too large. Please select an image under 10MB");
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      const imageUrl = event.target?.result as string;
      webcam.setCapturedImage(imageUrl);
      segmentation.resetSegmentation();
    };
    reader.readAsDataURL(file);

    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  // Trigger file upload
  const triggerFileUpload = () => {
    fileInputRef.current?.click();
  };

  // AI Segmentation
  const startAISegmentation = async () => {
    try {
      segmentation.setIsAIProcessing(true);

      const payload = {
        imageBase64: webcam.capturedImage,
        ConstraintsJson: itemData
      };

      const token = localStorage.getItem("accessToken");
      if (!token) {
        throw new Error("Authentication token not found. Please log in again.");
      }

      console.log("🤖 Sending AI garment segmentation request...");

      const response = await fetch(API_ENDPOINTS.ITEM.GENERATE_CLEAN_GARMENT, {
        method: "POST",
        headers: {
          ...getAuthHeaders(token),
        },
        body: JSON.stringify(payload),
      });

      console.log("📡 Response status:", response.status, response.statusText);

      if (!response.ok) {
        const errorText = await response.text();
        console.error("❌ API error response:", errorText);
        throw new Error(
          `Failed to process garment (${response.status}): ${
            errorText || response.statusText
          }`
        );
      }

      const data = await response.json();

      if (data.imageBase64) {
        segmentation.setSegmentedOutput(`data:image/png;base64,${data.imageBase64}`);
      } else {
        // If no processed image, use the original captured image
        segmentation.setSegmentedOutput(webcam.capturedImage);
      }
      segmentation.setSegmentStatus("AI garment processing complete ✅");

      // Process API responses for form
      if (data.colors && Array.isArray(data.colors) && data.colors.length > 0) {
        const validColors = data.colors.filter((apiColor: string) => {
          return itemData.colors.some(
            (jsonColor) =>
              jsonColor.name.toLowerCase() === apiColor.toLowerCase()
          );
        });
        if (validColors.length > 0) {
          itemForm.setSelectedColors(validColors);
        } else {
          console.warn("⚠️ AI returned colors not in our list:", data.colors);
        }
      }

      if (data.name) {
        itemForm.setItemName(data.name);
      }

      if (data.description) {
        itemForm.setItemDescription(data.description);
      }

      // Process categories
      if (data.categories && Array.isArray(data.categories) && data.categories.length > 0) {
        console.log("🔍 Processing AI categories:", data.categories);
        const validCategories: string[] = [];
        for (const apiCategory of data.categories) {
          console.log(`🔍 Checking category: "${apiCategory}"`);
          // Handle both "MainCategory - SubCategory" format and direct matches
          let categoryToCheck = apiCategory;
          let mainCategoryHint = null;

          // Check if it's in "MainCategory - SubCategory" format
          if (apiCategory.includes(' - ')) {
            const parts = apiCategory.split(' - ');
            if (parts.length === 2) {
              mainCategoryHint = parts[0].trim();
              categoryToCheck = parts[1].trim();
              console.log(`🔍 Parsed as: main="${mainCategoryHint}", sub="${categoryToCheck}"`);
            }
          }

          let found = false;
          for (const [mainCat, items] of Object.entries(itemData.category)) {
            // If we have a main category hint, prioritize that category
            if (mainCategoryHint && mainCat.toLowerCase() !== mainCategoryHint.toLowerCase()) {
              continue;
            }

            const item = (items as any[]).find((item: any) =>
              item.category_code.toLowerCase() === categoryToCheck.toLowerCase() ||
              item.name.toLowerCase() === categoryToCheck.toLowerCase() ||
              item.category_code.toLowerCase() === apiCategory.toLowerCase()
            );
            if (item) {
              console.log(`✅ Found match: "${apiCategory}" -> "${item.name}" (${item.category_code})`);
              validCategories.push(item.category_code);
              found = true;
              break;
            }
          }
          if (!found) {
            console.log(`❌ No match found for: "${apiCategory}"`);
          }
        }

        if (validCategories.length > 0) {
          const firstCategoryCode = validCategories[0];
          for (const [mainCat, items] of Object.entries(itemData.category)) {
            const item = (items as any[]).find((item: any) => item.category_code === firstCategoryCode);
            if (item) {
              itemForm.setSelectedCategory(mainCat);
              itemForm.setSelectedSubCategory(item.name);
              itemForm.setSelectedSubCategoryVn(item.name);
              itemForm.setSelectedCategoryCode(firstCategoryCode);
              break;
            }
          }
        }
      } else if (data.categories && Array.isArray(data.categories) && data.categories.length > 0) {
        // AI returned categories but none were valid - alert user
        console.warn("⚠️ AI returned categories not in our list:", data.categories);
        alert("The AI suggested categories that aren't in our system. Please select a category manually.");
      }

      // Process sizes
      if (data.sizes && Array.isArray(data.sizes) && data.sizes.length > 0) {
        const validSizes = data.sizes.filter((apiSize: string) => {
          return itemData.sizes.women.includes(apiSize);
        });
        if (validSizes.length > 0) {
          itemForm.setSelectedSizes(validSizes);
          itemForm.setSelectedSize(validSizes[0]);
        } else {
          console.warn("⚠️ AI returned sizes not in our list:", data.sizes);
        }
      }

      // Process seasons
      if (data.seasons && Array.isArray(data.seasons) && data.seasons.length > 0) {
        const validSeasons = data.seasons.filter((apiSeason: string) => {
          return itemData.seasons.includes(apiSeason);
        });
        if (validSeasons.length > 0) {
          itemForm.setSelectedSeasons(validSeasons);
        } else {
          console.warn("⚠️ AI returned seasons not in our list:", data.seasons);
        }
      }

      // Process occasions
      if (data.occasions && Array.isArray(data.occasions) && data.occasions.length > 0) {
        const validOccasions = data.occasions.filter((apiOccasion: string) => {
          return itemData.occasions.some(
            (jsonOccasion) => jsonOccasion.name.toLowerCase() === apiOccasion.toLowerCase()
          );
        });
        if (validOccasions.length > 0) {
          itemForm.setSelectedOccasions(validOccasions);
        } else {
          console.warn("⚠️ AI returned occasions not in our list:", data.occasions);
        }
      }

    } catch (error) {
      console.error("Error in AI segmentation:", error);
      segmentation.setAiError(error instanceof Error ? error.message : "AI processing failed");
    } finally {
      segmentation.setIsAIProcessing(false);
    }
  };

  // Handle segmented photo (alias for AI segmentation)
  const handleAISegmentedPhoto = startAISegmentation;

  // Clear photo
  const clearPhoto = () => {
    webcam.clearPhoto();
    segmentation.resetSegmentation();
  };

  // Header and sidebar handlers
  const handleHeaderAction = (action: string) => {
    console.log(`Header action: ${action}`);
  };

  const handleSidebarAction = (action: string, itemId?: string) => {
    console.log(`Sidebar action: ${action}`, itemId);
  };

  // Modal states
  const [showSaveModal, setShowSaveModal] = useState(false);

  return (
    <div className="flex flex-col h-screen bg-base-100">
      {/* Authentication Error */}
      {authError && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-[60]">
          <div className="max-w-md mx-4 p-6 bg-error/10 rounded-xl border border-error text-error shadow-2xl">
            <div className="w-16 h-16 bg-error/20 rounded-full flex items-center justify-center mx-auto mb-4">
              <svg
                className="w-8 h-8 text-error"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                />
              </svg>
            </div>
            <h3 className="text-lg font-semibold text-base-content mb-2 text-center">
              Authentication Required
            </h3>
            <p className="text-sm text-base-content/70 mb-4 text-center">
              {authError}
            </p>
            <button
              onClick={() => router.push("/login")}
              className="w-full px-6 py-2 bg-error hover:bg-error/90 text-error-content rounded-lg font-medium transition-colors"
            >
              Go to Login
            </button>
          </div>
        </div>
      )}

      {/* Header */}
      <Header
        onUpgrade={() => handleHeaderAction("upgrade")}
        onDownload={() => handleHeaderAction("download")}
        onSettings={() => handleHeaderAction("settings")}
        onNotifications={() => handleHeaderAction("notifications")}
        onHelp={() => handleHeaderAction("help")}
        onProfile={() => handleHeaderAction("profile")}
      />

      {/* Main Content Area with Sidebar */}
      <div className="flex flex-1 overflow-hidden">
        <NavigationSidebar />
        <div className="flex-1 overflow-y-auto bg-base-100">
          <ResponsiveNavigation />

          {/* Page Content */}
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 lg:py-12">
            {/* Content */}
            <div className="py-4 sm:py-8">
              <div
                className="mx-auto px-4"
                style={{
                  maxWidth: segmentation.showSegment && webcam.capturedImage ? "95%" : "1200px",
                }}
              >
                {/* Hero Section - Tablet/Desktop only */}
                <div className="text-center mb-6 sm:mb-8 hidden lg:block">
                  <div className="inline-flex items-center justify-center w-16 h-16 bg-gradient-to-br from-accent to-error rounded-full mb-4">
                    <svg
                      className="w-8 h-8 text-accent-content"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M12 4v16m8-8H4"
                      />
                    </svg>
                  </div>
                  <h1 className="text-3xl sm:text-4xl font-bold text-base-content mb-2">
                    Add New Item
                  </h1>
                  <p className="text-lg text-base-content/60 max-w-2xl mx-auto">
                    Capture or upload garment photo to your virtual wardrobe
                  </p>
                </div>

                <div className="bg-base-100 rounded-xl sm:rounded-2xl shadow-lg sm:shadow-xl border border-base-300 overflow-hidden">
                  {/* Header with gradient */}
                  <div className="bg-base-200 px-4 sm:px-6 py-4 border-b border-base-300">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-3">
                        <div className="w-8 h-8 sm:w-10 sm:h-10 bg-gradient-to-br from-accent to-error rounded-lg flex items-center justify-center">
                          <svg
                            className="w-5 h-5 sm:w-6 sm:h-6 text-accent-content"
                            fill="none"
                            viewBox="0 0 24 24"
                            stroke="currentColor"
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              strokeWidth={2}
                              d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z"
                            />
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              strokeWidth={2}
                              d="M15 13a3 3 0 11-6 0 3 3 0 016 0z"
                            />
                          </svg>
                        </div>
                        <div>
                          <h2 className="text-lg sm:text-xl font-bold text-base-content">
                            Webcam Capture
                          </h2>
                          <p className="text-xs sm:text-sm text-base-content/60">
                            Take a photo or upload an image
                          </p>
                        </div>
                      </div>
                      {/* Photo Guide Button */}
                      <button
                        onClick={() => setShowPhotoGuideModal(true)}
                        className="flex items-center gap-1.5 px-3 sm:px-4 py-2 bg-gradient-to-r from-accent to-error hover:from-accent/90 hover:to-error/90 text-accent-content rounded-lg font-medium text-sm sm:text-base transition-all shadow-md hover:shadow-lg flex-shrink-0"
                        title="View Photo Guide"
                      >
                        <svg
                          className="w-4 h-4 sm:w-5 sm:h-5"
                          fill="none"
                          viewBox="0 0 24 24"
                          stroke="currentColor"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
                          />
                        </svg>
                        <span className="hidden sm:inline">Guide</span>
                      </button>
                    </div>
                  </div>

                  {/* Main Content Area */}
                  <div className="p-4 sm:p-6">
                    {/* Mobile indicator */}
                    {webcam.isMobile && (
                      <div className="mb-4 bg-accent/10 border-2 border-accent rounded-xl p-3 sm:p-4">
                        <div className="flex items-center justify-center text-accent text-xs sm:text-sm">
                          <div className="w-8 h-8 bg-accent/20 rounded-full flex items-center justify-center mr-3 flex-shrink-0">
                            <svg
                              className="w-4 h-4 sm:w-5 sm:h-5"
                              fill="none"
                              viewBox="0 0 24 24"
                              stroke="currentColor"
                            >
                              <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth={2}
                                d="M12 18h.01M8 21h8a2 2 0 002-2V5a2 2 0 00-2-2H8a2 2 0 00-2 2v14a2 2 0 002 2z"
                              />
                            </svg>
                          </div>
                          <span className="font-semibold">
                            Mobile Mode Active - Flip camera available
                          </span>
                        </div>
                      </div>
                    )}

                    {/* Error message */}
                    {webcam.error && (
                      <div className="mb-4 bg-error/10 border-2 border-error rounded-xl p-4 sm:p-5">
                        <div className="flex space-x-3 sm:space-x-4">
                          <div className="flex-shrink-0">
                            <div className="w-10 h-10 sm:w-12 sm:h-12 bg-error/20 rounded-full flex items-center justify-center">
                              <svg
                                className="w-5 h-5 sm:w-6 sm:h-6 text-error"
                                viewBox="0 0 20 20"
                                fill="currentColor"
                              >
                                <path
                                  fillRule="evenodd"
                                  d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z"
                                  clipRule="evenodd"
                                />
                              </svg>
                            </div>
                          </div>
                          <div className="flex-1 min-w-0">
                            <h3 className="text-sm sm:text-base font-semibold text-error mb-1">
                              Webcam Access Error
                            </h3>
                            <p className="text-xs sm:text-sm text-error">
                              {webcam.error}
                            </p>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Video display */}
                    <div
                      className={`flex justify-center w-full ${
                        webcam.capturedImage ? "hidden" : ""
                      }`}
                    >
                      <div className="relative bg-base-300 rounded-2xl overflow-hidden w-full max-w-3xl shadow-2xl border border-base-300">
                        {webcam.isStreamActive ? (
                          <>
                            <video
                              ref={webcam.videoRef}
                              autoPlay
                              playsInline
                              muted
                              className="w-full h-auto"
                              style={{ maxHeight: "600px", minHeight: "400px" }}
                            />
                            {/* Flash effect */}
                            {webcam.showFlash && (
                              <div className="absolute inset-0 bg-white animate-pulse z-10" />
                            )}

                            {/* Control buttons overlay */}
                            <div className="absolute bottom-4 sm:bottom-6 left-0 right-0 flex justify-center items-center gap-3 sm:gap-4 px-4">
                              {webcam.isMobile && (
                                <button
                                  onClick={webcam.switchCamera}
                                  disabled={webcam.isLoading}
                                  className="p-3 sm:p-3.5 bg-base-100/95 hover:bg-base-100 text-base-content rounded-full shadow-xl disabled:opacity-50 disabled:cursor-not-allowed transition-all hover:scale-110 hover:shadow-2xl backdrop-blur-sm border border-base-300"
                                  title="Flip Camera"
                                >
                                  <svg
                                    className="w-5 h-5 sm:w-6 sm:h-6"
                                    fill="none"
                                    viewBox="0 0 24 24"
                                    stroke="currentColor"
                                  >
                                    <path
                                      strokeLinecap="round"
                                      strokeLinejoin="round"
                                      strokeWidth={2}
                                      d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
                                    />
                                  </svg>
                                </button>
                              )}

                              <button
                                onClick={webcam.capturePhoto}
                                disabled={webcam.isLoading}
                                className="p-4 sm:p-5 bg-gradient-to-r from-accent to-error hover:from-accent/90 hover:to-error/90 text-accent-content rounded-full shadow-xl disabled:opacity-50 disabled:cursor-not-allowed transition-all hover:scale-110 hover:shadow-2xl border border-accent-content/20"
                                title="Capture Photo"
                              >
                                <svg
                                  className="w-7 h-7 sm:w-8 sm:h-8"
                                  fill="none"
                                  viewBox="0 0 24 24"
                                  stroke="currentColor"
                                >
                                  <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    strokeWidth={2}
                                    d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z"
                                  />
                                  <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    strokeWidth={2}
                                    d="M15 13a3 3 0 11-6 0 3 3 0 016 0z"
                                  />
                                </svg>
                              </button>

                              <button
                                onClick={webcam.stopVideoStream}
                                className="p-3 sm:p-3.5 bg-base-100/95 hover:bg-base-100 text-base-content rounded-full shadow-xl transition-all hover:scale-110 hover:shadow-2xl backdrop-blur-sm border border-base-300"
                                title="Stop Camera"
                              >
                                <svg
                                  className="w-5 h-5 sm:w-6 sm:h-6"
                                  fill="none"
                                  viewBox="0 0 24 24"
                                  stroke="currentColor"
                                >
                                  <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    strokeWidth={2}
                                    d="M6 18L18 6M6 6l12 12"
                                  />
                                </svg>
                              </button>
                            </div>
                          </>
                        ) : (
                          <div className="flex items-center justify-center h-96">
                            <p className="text-base-content/60 text-lg">
                              Camera not active
                            </p>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Control buttons */}
                    {!webcam.capturedImage && (
                      <div className="flex flex-col sm:flex-row justify-center gap-3 sm:gap-4 mt-4 sm:mt-6">
                        {!webcam.isStreamActive ? (
                          <>
                            <button
                              onClick={() => {
                                webcam.enableVideoStream();
                              }}
                              disabled={webcam.isLoading}
                              className="px-6 sm:px-8 py-3 sm:py-4 bg-gradient-to-r from-accent to-error hover:from-accent/90 hover:to-error/90 text-accent-content rounded-xl disabled:opacity-50 disabled:cursor-not-allowed transition-all shadow-lg hover:shadow-xl font-semibold text-base sm:text-lg flex items-center justify-center gap-2 transform hover:scale-105"
                            >
                              {webcam.isLoading ? (
                                <>
                                  <svg
                                    className="animate-spin h-5 w-5 sm:h-6 sm:w-6"
                                    fill="none"
                                    viewBox="0 0 24 24"
                                  >
                                    <circle
                                      className="opacity-25"
                                      cx="12"
                                      cy="12"
                                      r="10"
                                      stroke="currentColor"
                                      strokeWidth="4"
                                    />
                                    <path
                                      className="opacity-75"
                                      fill="currentColor"
                                      d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                                    />
                                  </svg>
                                  <span>Starting...</span>
                                </>
                              ) : (
                                <>
                                  <svg
                                    className="w-5 h-5 sm:w-6 sm:h-6"
                                    fill="none"
                                    viewBox="0 0 24 24"
                                    stroke="currentColor"
                                  >
                                    <path
                                      strokeLinecap="round"
                                      strokeLinejoin="round"
                                      strokeWidth={2}
                                      d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v14a2 2 0 002 2z"
                                    />
                                  </svg>
                                  <span>Start Webcam</span>
                                </>
                              )}
                            </button>

                            <button
                              onClick={triggerFileUpload}
                              className="px-6 sm:px-8 py-3 sm:py-4 bg-gradient-to-r from-accent to-error hover:from-accent/90 hover:to-error/90 text-accent-content rounded-xl transition-all shadow-lg hover:shadow-xl font-semibold text-base sm:text-lg flex items-center justify-center gap-2 transform hover:scale-105"
                            >
                              <svg
                                className="w-5 h-5 sm:w-6 sm:h-6"
                                fill="none"
                                viewBox="0 0 24 24"
                                stroke="currentColor"
                              >
                                <path
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                  strokeWidth={2}
                                  d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
                                />
                              </svg>
                              <span>Upload Image</span>
                            </button>
                          </>
                        ) : null}
                      </div>
                    )}

                    {/* Hidden file inputs */}
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/*"
                      onChange={handleImageUpload}
                      className="hidden"
                    />
                    <input
                      ref={deviceCameraInputRef}
                      type="file"
                      accept="image/*"
                      capture="environment"
                      onChange={handleImageUpload}
                      className="hidden"
                    />

                    {/* Hidden canvas */}
                    <canvas ref={webcam.canvasRef} className="hidden" />

                    {/* Captured image display */}
                    {webcam.capturedImage && !segmentation.segmentedOutput && (
                      <div className="flex justify-center">
                        <div className="bg-base-100 rounded-2xl shadow-2xl p-4 sm:p-6 border border-base-300 w-full max-w-4xl">
                          {/* Header */}
                          <div className="bg-success/10 px-4 sm:px-5 py-3 sm:py-4 rounded-xl mb-4 sm:mb-6 border border-success/20">
                            <div className="flex justify-between items-center">
                              <div className="flex items-center space-x-3">
                                <div className="w-10 h-10 bg-success/20 rounded-full flex items-center justify-center flex-shrink-0">
                                  <svg
                                    className="w-6 h-6 text-success"
                                    fill="none"
                                    viewBox="0 0 24 24"
                                    stroke="currentColor"
                                  >
                                    {segmentation.showSegment ? (
                                      <path
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                        strokeWidth={2}
                                        d="M14.121 14.121L19 19m-7-7l7-7m-7 7l-2.879 2.879M12 12L9.121 9.121m0 5.758a3 3 0 10-4.243 4.243 3 3 0 004.243-4.243zm0-5.758a3 3 0 10-4.243-4.243 3 3 0 004.243 4.243z"
                                      />
                                    ) : (
                                      <path
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                        strokeWidth={2}
                                        d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"
                                      />
                                    )}
                                  </svg>
                                </div>
                                <div>
                                  <h3 className="text-base sm:text-lg font-bold text-base-content">
                                    {segmentation.showSegment
                                      ? "Segment Photo"
                                      : "Photo Captured"}
                                  </h3>
                                  <p className="text-xs sm:text-sm text-base-content/60">
                                    {segmentation.showSegment
                                      ? "Click to mark the garment"
                                      : "Ready for processing"}
                                  </p>
                                </div>
                              </div>
                              <button
                                onClick={clearPhoto}
                                className="p-2 text-base-content/60 hover:text-base-content hover:bg-base-200 rounded-lg transition-all"
                                title="Clear photo and return to webcam"
                              >
                                <svg
                                  className="w-5 h-5 sm:w-6 sm:h-6"
                                  fill="none"
                                  viewBox="0 0 24 24"
                                  stroke="currentColor"
                                >
                                  <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    strokeWidth={2}
                                    d="M6 18L18 6M6 6l12 12"
                                  />
                                </svg>
                              </button>
                            </div>
                          </div>

                          {/* Segmentation status */}
                          {segmentation.showSegment && (
                            <div className="mb-3 sm:mb-4 bg-info/10 border border-info/20 rounded-lg px-3 sm:px-4 py-2 sm:py-3">
                              <p className="text-xs sm:text-sm text-info font-medium">
                                {segmentation.segmentStatus}
                              </p>
                            </div>
                          )}

                          <div className="mb-4 sm:mb-6 w-full flex justify-center">
                            {!segmentation.showSegment ? (
                              <div className="relative w-full rounded-xl overflow-hidden shadow-lg">
                                <img
                                  src={webcam.capturedImage}
                                  alt="Captured"
                                  className="w-full rounded-xl border border-base-300"
                                />

                                {/* AI Processing Overlay */}
                                {segmentation.isAIProcessing && (
                                  <div className="absolute inset-0 bg-base-content/90 backdrop-blur-sm flex items-center justify-center rounded-xl">
                                    <div className="text-center px-4">
                                      <div className="relative w-20 h-20 sm:w-24 sm:h-24 mx-auto mb-4 sm:mb-6">
                                        <div className="absolute inset-0 border-4 border-base-100/20 rounded-full"></div>
                                        <div className="absolute inset-0 border-4 border-t-transparent border-r-transparent border-base-100 rounded-full animate-spin"></div>
                                        <div className="absolute inset-2 bg-gradient-to-br from-accent to-error rounded-full flex items-center justify-center">
                                          <svg
                                            className="w-8 h-8 sm:w-10 sm:h-10 text-accent-content"
                                            fill="none"
                                            viewBox="0 0 24 24"
                                            stroke="currentColor"
                                          >
                                            <path
                                              strokeLinecap="round"
                                              strokeLinejoin="round"
                                              strokeWidth={2}
                                              d="M13 10V3L4 14h7v7l9-11h-7z"
                                            />
                                          </svg>
                                        </div>
                                      </div>
                                      <p className="text-base-100 text-base sm:text-lg font-bold mb-2">
                                        AI Processing
                                      </p>
                                      <p className="text-base-100/70 text-xs sm:text-sm">
                                        Analyzing your garment...
                                      </p>
                                    </div>
                                  </div>
                                )}
                              </div>
                            ) : (
                              // Segmentation interface
                              <div
                                className="relative w-full"
                                style={{
                                  maxWidth: segmentation.imageDims
                                    ? Math.min(segmentation.imageDims.w, 800)
                                    : 800,
                                  border: "2px dashed var(--bc)",
                                  borderRadius: "8px",
                                }}
                              >
                                <div
                                  ref={segmentation.imageContainerRef}
                                  style={{
                                    backgroundImage: `url(${webcam.capturedImage})`,
                                    backgroundSize: "contain",
                                    backgroundRepeat: "no-repeat",
                                    backgroundPosition: "center",
                                    width: "100%",
                                    paddingBottom: segmentation.imageDims
                                      ? `${(segmentation.imageDims.h / segmentation.imageDims.w) * 100}%`
                                      : "100%",
                                    position: "relative",
                                    cursor: segmentation.isEncoded
                                      ? "crosshair"
                                      : "not-allowed",
                                    maxHeight: "600px",
                                  }}
                                  onClick={segmentation.handleImageClick}
                                  onContextMenu={(e) => e.preventDefault()}
                                >
                                  {/* Points overlay */}
                                  {segmentation.points.map((pt, idx) => (
                                    <span
                                      key={idx}
                                      style={{
                                        position: "absolute",
                                        left: `${pt.point[0] * 100}%`,
                                        top: `${pt.point[1] * 100}%`,
                                        transform: "translate(-50%, -50%)",
                                        color:
                                          pt.label === 1
                                            ? "var(--su)"
                                            : "var(--er)",
                                        fontWeight: "bold",
                                        fontSize: 24,
                                        pointerEvents: "none",
                                      }}
                                    >
                                      {pt.label === 1 ? "★" : "✖"}
                                    </span>
                                  ))}
                                </div>
                              </div>
                            )}
                          </div>

                          {/* Action buttons */}
                          {!segmentation.showSegment ? (
                            <div className="flex flex-col sm:flex-row justify-center gap-2 sm:gap-3">
                              <button
                                onClick={() => setShowCropper(true)}
                                className="px-4 sm:px-6 py-2.5 sm:py-3 bg-gradient-to-r from-success to-success/80 hover:from-success/90 hover:to-success/70 text-success-content rounded-lg transition-all shadow-md hover:shadow-lg flex items-center justify-center gap-2 font-semibold text-sm sm:text-base transform hover:scale-105"
                              >
                                <svg
                                  className="w-4 h-4 sm:w-5 sm:h-5"
                                  fill="none"
                                  viewBox="0 0 24 24"
                                  stroke="currentColor"
                                >
                                  <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    strokeWidth={2}
                                    d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
                                  />
                                </svg>
                                Crop Image
                              </button>

                              <button
                                onClick={startAISegmentation}
                                className="px-4 sm:px-6 py-2.5 sm:py-3 bg-gradient-to-r from-error to-error/80 hover:from-error/90 hover:to-error/70 text-error-content rounded-lg disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none transition-all shadow-md hover:shadow-lg flex items-center justify-center gap-2 font-semibold text-sm sm:text-base transform hover:scale-105 relative"
                              >
                                <svg
                                  className="w-4 h-4 sm:w-5 sm:h-5"
                                  fill="none"
                                  viewBox="0 0 24 24"
                                  stroke="currentColor"
                                >
                                  <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    strokeWidth={2}
                                    d="M13 10V3L4 14h7v7l9-11h-7z"
                                  />
                                </svg>
                                <span className=" sm:inline">AI Gen Ảnh </span>
                                <span className="sm:hidden">AI Gen Ảnh </span>
                              </button>

                              <button
                                onClick={handleAISegmentedPhoto}
                                disabled={segmentation.isAIProcessing}
                                className="px-4 sm:px-6 py-2.5 sm:py-3 bg-gradient-to-r from-accent to-accent/80 hover:from-accent/90 hover:to-accent/70 text-accent-content rounded-lg disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none transition-all shadow-md hover:shadow-lg flex items-center justify-center gap-2 font-semibold text-sm sm:text-base transform hover:scale-105 relative"
                                title="Use AI to segment the photo background"
                              >
                                {segmentation.isAIProcessing ? (
                                  <>
                                    <svg
                                      className="w-4 h-4 sm:w-5 sm:h-5 animate-spin"
                                      fill="none"
                                      viewBox="0 0 24 24"
                                    >
                                      <circle
                                        className="opacity-25"
                                        cx="12"
                                        cy="12"
                                        r="10"
                                        stroke="currentColor"
                                        strokeWidth="4"
                                        fill="none"
                                      />
                                      <path
                                        className="opacity-75"
                                        fill="currentColor"
                                        d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                                      />
                                    </svg>
                                    <span>Đang xử lí...</span>
                                  </>
                                ) : (
                                  <>
                                    <svg
                                      className="w-4 h-4 sm:w-5 sm:h-5"
                                      fill="none"
                                      viewBox="0 0 24 24"
                                      stroke="currentColor"
                                    >
                                      <path
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                        strokeWidth={2}
                                        d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
                                      />
                                    </svg>
                                    <span className="hidden sm:inline">
                                      AI Xóa Phông
                                    </span>
                                    <span className="sm:hidden">
                                      AI Xóa Phông
                                    </span>
                                  </>
                                )}
                              </button>

                              <button
                                onClick={clearPhoto}
                                className="px-4 sm:px-6 py-2.5 sm:py-3 bg-base-300 hover:bg-base-300/80 text-base-content rounded-lg transition-all shadow-md hover:shadow-lg font-semibold text-sm sm:text-base transform hover:scale-105 border border-base-300"
                              >
                                Xóa ảnh
                              </button>
                            </div>
                          ) : (
                            <div>
                              <div className="flex flex-col sm:flex-row justify-center gap-2 sm:gap-3">
                                <button
                                  onClick={segmentation.handleGenerateSegment}
                                  disabled={!segmentation.lastMask}
                                  className="px-4 sm:px-6 py-2.5 sm:py-3 bg-gradient-to-r from-success to-success/80 hover:from-success/90 hover:to-success/70 text-success-content rounded-lg disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none transition-all shadow-md hover:shadow-lg font-semibold text-sm sm:text-base transform hover:scale-105 flex items-center justify-center gap-2"
                                >
                                  <svg
                                    className="w-4 h-4 sm:w-5 sm:h-5"
                                    fill="none"
                                    viewBox="0 0 24 24"
                                    stroke="currentColor"
                                  >
                                    <path
                                      strokeLinecap="round"
                                      strokeLinejoin="round"
                                      strokeWidth={2}
                                      d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"
                                    />
                                  </svg>
                                  Tạo phân đoạn
                                </button>
                                <button
                                  onClick={() => segmentation.setShowSegment(false)}
                                  className="px-4 sm:px-6 py-2.5 sm:py-3 bg-base-300 hover:bg-base-300/80 text-base-content rounded-lg transition-all shadow-md hover:shadow-lg font-semibold text-sm sm:text-base transform hover:scale-105 border border-base-300"
                                >
                                  Quay lại Ảnh chụp
                                </button>
                              </div>
                            </div>
                          )}

                          {/* Model Not Preloaded Warning */}
                          {!segmentation.showSegment && !segmentation.hasPreloaded && (
                            <div className="mt-4 bg-warning/10 border border-warning/20 rounded-lg p-3">
                              <div className="flex items-start">
                                <svg
                                  className="h-5 w-5 text-warning mr-2 mt-0.5"
                                  fill="currentColor"
                                  viewBox="0 0 20 20"
                                >
                                  <path
                                    fillRule="evenodd"
                                    d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z"
                                    clipRule="evenodd"
                                  />
                                </svg>
                                <div className="flex-1">
                                  <p className="text-sm text-warning">
                                    <strong>
                                      Segmentation feature locked.
                                    </strong>{" "}
                                    Please preload the AI model first (scroll up
                                    to the accent banner).
                                  </p>
                                </div>
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                    )}

                    {/* Segmented Output Display */}
                    {segmentation.segmentedOutput && (
                      <div className="flex justify-center">
                        <div className="bg-base-100 rounded-lg shadow-md p-6 border-2 border-accent w-full max-w-4xl">
                          <div className="flex justify-between items-center mb-4">
                            <h3 className="text-xl font-semibold text-base-content">
                              Segmented Output
                            </h3>
                            <button
                              onClick={() => segmentation.setSegmentedOutput(null)}
                              className="text-base-content/60 hover:text-base-content transition-colors"
                              title="Clear output and return to captured photo"
                            >
                              <svg
                                className="w-6 h-6"
                                fill="none"
                                viewBox="0 0 24 24"
                                stroke="currentColor"
                              >
                                <path
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                  strokeWidth={2}
                                  d="M6 18L18 6M6 6l12 12"
                                />
                              </svg>
                            </button>
                          </div>

                          <div className="mb-4 bg-base-200 p-4 rounded-lg border border-base-300">
                            <img
                              src={segmentation.segmentedOutput}
                              alt="Segmented"
                              className="w-full rounded-lg border border-base-300 shadow-sm"
                            />
                          </div>

                          <div className="flex justify-center gap-3 flex-wrap">
                            <button
                              onClick={() => setShowSaveModal(true)}
                              className="px-6 py-3 bg-gradient-to-r from-success to-success/80 hover:from-success/90 hover:to-success/70 text-success-content rounded-lg transition-all shadow-md hover:shadow-lg font-semibold flex items-center justify-center gap-2 transform hover:scale-105"
                            >
                              <svg
                                className="w-5 h-5"
                                fill="none"
                                viewBox="0 0 24 24"
                                stroke="currentColor"
                              >
                                <path
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                  strokeWidth={2}
                                  d="M5 13l4 4L19 7"
                                />
                              </svg>
                              Save to Wardrobe
                            </button>
                            <button
                              onClick={() => segmentation.setSegmentedOutput(null)}
                              className="px-6 py-3 bg-base-300 hover:bg-base-300/80 text-base-content rounded-lg transition-all shadow-md hover:shadow-lg font-semibold transform hover:scale-105 border border-base-300"
                            >
                              Try Again
                            </button>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Modals */}
      <PhotoGuideModal
        isOpen={showPhotoGuideModal}
        onClose={() => setShowPhotoGuideModal(false)}
        images={photoGuideImages}
      />

      <SaveItemModal
        isOpen={showSaveModal}
        onClose={() => setShowSaveModal(false)}
        segmentedOutput={segmentation.segmentedOutput}
        setSegmentedOutput={segmentation.setSegmentedOutput}
        capturedImage={webcam.capturedImage}
        setCapturedImage={webcam.setCapturedImage}
        selectedCategory={itemForm.selectedCategory}
        setSelectedCategory={itemForm.setSelectedCategory}
        selectedSubCategory={itemForm.selectedSubCategory}
        setSelectedSubCategory={itemForm.setSelectedSubCategory}
        selectedSubCategoryVn={itemForm.selectedSubCategoryVn}
        setSelectedSubCategoryVn={itemForm.setSelectedSubCategoryVn}
        selectedCategoryCode={itemForm.selectedCategoryCode}
        setSelectedCategoryCode={itemForm.setSelectedCategoryCode}
        selectedSize={itemForm.selectedSize}
        setSelectedSize={itemForm.setSelectedSize}
        itemName={itemForm.itemName}
        setItemName={itemForm.setItemName}
        itemDescription={itemForm.itemDescription}
        setItemDescription={itemForm.setItemDescription}
        selectedColors={itemForm.selectedColors}
        setSelectedColors={itemForm.setSelectedColors}
        selectedSeasons={itemForm.selectedSeasons}
        setSelectedSeasons={itemForm.setSelectedSeasons}
        selectedSizes={itemForm.selectedSizes}
        setSelectedSizes={itemForm.setSelectedSizes}
        selectedOccasions={itemForm.selectedOccasions}
        setSelectedOccasions={itemForm.setSelectedOccasions}
        categoryDropdownOpen={itemForm.categoryDropdownOpen}
        setCategoryDropdownOpen={itemForm.setCategoryDropdownOpen}
        sizeDropdownOpen={itemForm.sizeDropdownOpen}
        setSizeDropdownOpen={itemForm.setSizeDropdownOpen}
        colorDropdownOpen={itemForm.colorDropdownOpen}
        setColorDropdownOpen={itemForm.setColorDropdownOpen}
        seasonDropdownOpen={itemForm.seasonDropdownOpen}
        setSeasonDropdownOpen={itemForm.setSeasonDropdownOpen}
        occasionDropdownOpen={itemForm.occasionDropdownOpen}
        setOccasionDropdownOpen={itemForm.setOccasionDropdownOpen}
        expandedCategories={itemForm.expandedCategories}
        setExpandedCategories={itemForm.setExpandedCategories}
        resetForm={itemForm.resetForm}
      />
    </div>
  );
};

export default WebcamDemo;