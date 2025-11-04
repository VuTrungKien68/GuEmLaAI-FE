"use client";

import React, { useRef, useState, useEffect } from "react";
import { Cropper, CropperRef } from "react-advanced-cropper";
import "react-advanced-cropper/dist/style.css";
import { useAuth } from "@/app/contexts/AuthContext";
import { useRouter } from "next/navigation";
import { API_ENDPOINTS, getAuthHeaders } from "@/app/lib/api/config";
import { Header, Sidebar } from "../../../components";
import { ImageEditor } from "./ImageEditor";
import { Menu, X } from "lucide-react";
import itemData from "@/../public/item.json";

// Path to worker.js in public folder
const WORKER_PATH = "/worker.js";

// Types for segmentation
interface Point {
  point: [number, number];
  label: 0 | 1; // 1 = positive, 0 = negative
}

// Helper function to flatten category data from JSON
const flattenCategoryData = () => {
  const flattened: { name: string; subcategories: string[] }[] = [];
  const categories = itemData.category;

  Object.entries(categories).forEach(([mainCategory, subGroups]) => {
    // Convert main category to title case
    const formattedMainCategory = mainCategory
      .split("_")
      .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
      .join(" ");

    const subcategories: string[] = [];

    // Extract all subcategories from sub-groups
    Object.values(subGroups as Record<string, string[]>).forEach(
      (items: string[]) => {
        subcategories.push(...items);
      }
    );

    flattened.push({
      name: formattedMainCategory,
      subcategories,
    });
  });

  return flattened;
};

// Load data from JSON
const CATEGORY_DATA = flattenCategoryData();
const COLOR_DATA = itemData.colors;
const SIZE_DATA = itemData.sizes.women; // Default to women, can add gender selection later
const SEASON_DATA = itemData.seasons;

const WebcamDemo = () => {
  const { user } = useAuth();
  const router = useRouter();
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [mediaStream, setMediaStream] = useState<MediaStream | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string>("");
  const [isStreamActive, setIsStreamActive] = useState(false);
  const [capturedImage, setCapturedImage] = useState<string | null>(null);
  const [showFlash, setShowFlash] = useState(false);
  const [cameraFacing, setCameraFacing] = useState<"user" | "environment">(
    "user"
  );
  const [isMobile, setIsMobile] = useState(false);
  const [captureSource, setCaptureSource] = useState<
    "webcam" | "device" | null
  >(null);

  // Segmentation states
  const [showSegment, setShowSegment] = useState(false);
  const [segmentStatus, setSegmentStatus] = useState("Loading...");
  const [points, setPoints] = useState<Point[]>([]);
  const [isEncoded, setIsEncoded] = useState(false);
  const [isDecoding, setIsDecoding] = useState(false);
  const [modelReady, setModelReady] = useState(false);
  const [scores, setScores] = useState<number[] | null>(null);
  const [lastMask, setLastMask] = useState<ImageData | null>(null);
  const [worker, setWorker] = useState<Worker | null>(null);
  const [imageDims, setImageDims] = useState<{ w: number; h: number } | null>(
    null
  );
  const [segmentedOutput, setSegmentedOutput] = useState<string | null>(null);
  const [aiResult, setAiResult] = useState<string | null>(null); // AI-smoothed garment
  const [aiError, setAiError] = useState<string | null>(null); // Error from AI API
  const [isAIProcessing, setIsAIProcessing] = useState(false); // AI segmentation loading state

  // Image editor states
  const [showImageEditor, setShowImageEditor] = useState(false);

  // Crop states
  const [showCropper, setShowCropper] = useState(false);
  const [croppedImage, setCroppedImage] = useState<string | null>(null);
  const cropperRef = useRef<CropperRef>(null);

  // Save to wardrobe modal states
  const [showSaveModal, setShowSaveModal] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState("");
  const [selectedSubCategory, setSelectedSubCategory] = useState("");
  const [selectedSize, setSelectedSize] = useState("");
  const [selectedColors, setSelectedColors] = useState<string[]>([]);
  const [selectedSeasons, setSelectedSeasons] = useState<string[]>([]);
  const [categoryDropdownOpen, setCategoryDropdownOpen] = useState(false);
  const [sizeDropdownOpen, setSizeDropdownOpen] = useState(false);
  const [colorDropdownOpen, setColorDropdownOpen] = useState(false);
  const [seasonDropdownOpen, setSeasonDropdownOpen] = useState(false);
  const [expandedCategories, setExpandedCategories] = useState<string[]>([]);
  const [isSaving, setIsSaving] = useState(false);

  // Preload states
  const [isPreloading, setIsPreloading] = useState(false);
  const [preloadProgress, setPreloadProgress] = useState(0);
  const [preloadMessage, setPreloadMessage] = useState("");
  const [hasPreloaded, setHasPreloaded] = useState(false);

  // Sidebar state for mobile
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const maskCanvasRef = useRef<HTMLCanvasElement>(null);
  const imageContainerRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const deviceCameraInputRef = useRef<HTMLInputElement>(null);

  // New state for photo guide carousel
  const [currentGuideIndex, setCurrentGuideIndex] = useState(0);

  // Example images for photo guide carousel
  const photoGuideImages = [
    {
      id: 1,
      url: "/photoguide/example1.jpg", // Replace with your actual image paths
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

  // Check authentication before loading UI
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

  // Load worker for segmentation
  useEffect(() => {
    const w = new Worker(WORKER_PATH, { type: "module" });
    setWorker(w);
    return () => w.terminate();
  }, []);

  // Check if model was previously preloaded
  useEffect(() => {
    const checkPreloadStatus = localStorage.getItem("sam-model-preloaded");
    if (checkPreloadStatus === "true") {
      setHasPreloaded(true);
    }
  }, []);

  // Worker message handler for segmentation
  useEffect(() => {
    if (!worker) return;
    worker.onmessage = (e) => {
      const { type, data } = e.data;
      if (type === "ready") {
        setModelReady(true);
        setSegmentStatus("Ready");
      } else if (type === "preload_status") {
        setPreloadProgress(data.progress || 0);
        setPreloadMessage(data.message || "Loading...");
      } else if (type === "preload_complete") {
        setIsPreloading(false);
        setHasPreloaded(true);
        setPreloadMessage("Model cached successfully!");
        localStorage.setItem("sam-model-preloaded", "true");
        setTimeout(() => setPreloadMessage(""), 3000);
      } else if (type === "segment_result") {
        if (data === "start") setSegmentStatus("Extracting image embedding...");
        else {
          setSegmentStatus("Embedding extracted!");
          setIsEncoded(true);
        }
      } else if (type === "decode_result") {
        setIsDecoding(false);
        if (!isEncoded) return;
        const { mask: maskObj, scores } = data;
        setScores(scores);
        // Draw mask
        if (maskCanvasRef.current && maskObj && maskObj.data) {
          const canvas = maskCanvasRef.current;
          const ctx = canvas.getContext("2d")!;

          // Set canvas size to match mask dimensions
          if (
            canvas.width !== maskObj.width ||
            canvas.height !== maskObj.height
          ) {
            canvas.width = maskObj.width;
            canvas.height = maskObj.height;
          }

          // Create image data at mask size
          const imageData = ctx.createImageData(canvas.width, canvas.height);

          // Find best mask
          const numMasks = scores.length;
          let bestIdx = 0;
          for (let i = 1; i < numMasks; ++i) {
            if (scores[i] > scores[bestIdx]) bestIdx = i;
          }

          // Fill mask with color (semi-transparent blue)
          const pixelData = imageData.data;
          for (let i = 0; i < pixelData.length; i += 4) {
            const pixelIndex = i / 4;
            if (maskObj.data[numMasks * pixelIndex + bestIdx] === 1) {
              pixelData[i] = 0; // red
              pixelData[i + 1] = 114; // green
              pixelData[i + 2] = 189; // blue
              pixelData[i + 3] = 120; // alpha (was 255, now ~47% opacity)
            }
          }

          // Draw image data to canvas
          ctx.putImageData(imageData, 0, 0);
          setLastMask(imageData);
          setSegmentStatus(`Segment score: ${scores[bestIdx].toFixed(2)}`);
        }
      }
    };
  }, [worker, isEncoded]);

  // Detect if user is on mobile device
  useEffect(() => {
    const checkMobile = () => {
      const userAgent = navigator.userAgent.toLowerCase();
      const mobileKeywords = [
        "android",
        "webos",
        "iphone",
        "ipad",
        "ipod",
        "blackberry",
        "windows phone",
      ];
      return (
        mobileKeywords.some((keyword) => userAgent.includes(keyword)) ||
        window.innerWidth < 768
      );
    };
    setIsMobile(checkMobile());
  }, []);

  // Function to enable video stream
  const enableVideoStream = async (
    facingMode: "user" | "environment" = cameraFacing
  ) => {
    setIsLoading(true);
    setError("");

    try {
      // Check if browser supports getUserMedia
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        throw new Error(
          "Camera API is not supported. Please use HTTPS or try a different browser. " +
          "On mobile, camera access requires a secure context (HTTPS)."
        );
      }

      // Stop existing stream if any
      if (mediaStream) {
        mediaStream.getTracks().forEach((track) => track.stop());
      }

      // Mobile-optimized constraints
      const constraints = {
        video: {
          facingMode: { ideal: facingMode },
          width: isMobile ? { ideal: 1920, max: 1920 } : { ideal: 1280 },
          height: isMobile ? { ideal: 1080, max: 1080 } : { ideal: 720 },
        },
        audio: false,
      };

      const stream = await navigator.mediaDevices.getUserMedia(constraints);
      setMediaStream(stream);
      setIsStreamActive(true);
      setCameraFacing(facingMode);
    } catch (error: any) {
      console.error("Error accessing camera:", error);
      let errorMessage = error.message || "Unknown error occurred";

      // Provide user-friendly error messages
      if (error.name === "NotAllowedError") {
        errorMessage =
          "Camera access was denied. Please grant camera permissions and try again.";
      } else if (error.name === "NotFoundError") {
        errorMessage = "No camera found on your device.";
      } else if (error.name === "NotReadableError") {
        errorMessage = "Camera is already in use by another application.";
      } else if (error.name === "OverconstrainedError") {
        errorMessage = "Camera doesn't support the requested settings.";
      }

      setError(errorMessage);
    } finally {
      setIsLoading(false);
    }
  };

  // Function to switch camera (mobile feature)
  const switchCamera = async () => {
    const newFacing = cameraFacing === "user" ? "environment" : "user";
    await enableVideoStream(newFacing);
  };

  // Function to stop video stream
  const stopVideoStream = () => {
    if (mediaStream) {
      mediaStream.getTracks().forEach((track) => {
        track.stop();
      });
      setMediaStream(null);
      setIsStreamActive(false);
    }
  };

  // Function to capture photo from webcam
  const capturePhoto = () => {
    if (videoRef.current && canvasRef.current) {
      const video = videoRef.current;
      const canvas = canvasRef.current;

      // Set canvas dimensions to match video
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;

      // Draw video frame to canvas
      const context = canvas.getContext("2d");
      if (context) {
        context.drawImage(video, 0, 0, canvas.width, canvas.height);

        // Convert canvas to data URL
        const imageDataUrl = canvas.toDataURL("image/png");
        setCapturedImage(imageDataUrl);

        // Show flash effect
        setShowFlash(true);
        setTimeout(() => setShowFlash(false), 200);
      }
    }
  };

  // Function to download captured photo
  const downloadPhoto = () => {
    if (capturedImage) {
      const link = document.createElement("a");
      const timestamp = new Date().toISOString().replace(/[:.]/g, "-");
      link.download = `webcam-capture-${timestamp}.png`;
      link.href = capturedImage;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    }
  };

  // Function to clear captured photo
  const clearPhoto = () => {
    setCapturedImage(null);
    setShowSegment(false);
    setPoints([]);
    setIsEncoded(false);
    setLastMask(null);
    setScores(null);
    setImageDims(null);
    setSegmentedOutput(null);
    if (worker) worker.postMessage({ type: "reset" });
  };

  // Function to handle image upload from device
  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Check if file is an image
    if (!file.type.startsWith("image/")) {
      setError("Please select a valid image file");
      return;
    }

    // Check file size (max 10MB)
    if (file.size > 10 * 1024 * 1024) {
      setError("Image file is too large. Please select an image under 10MB");
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      const imageUrl = event.target?.result as string;
      // Set as captured image - user can then click "Segment Photo" button
      setCapturedImage(imageUrl);
      // Reset segmentation states
      setShowSegment(false);
      setPoints([]);
      setIsEncoded(false);
      setLastMask(null);
      setScores(null);
      setSegmentedOutput(null);
      if (worker) worker.postMessage({ type: "reset" });
    };
    reader.readAsDataURL(file);

    // Reset file input
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  // Function to trigger file input click
  const triggerFileUpload = () => {
    fileInputRef.current?.click();
  };

  // Function to trigger device camera (mobile)
  const triggerDeviceCamera = () => {
    deviceCameraInputRef.current?.click();
  };

  // Function to start segmentation mode
  const startSegmentation = () => {
    // Check if model is preloaded
    if (!hasPreloaded) {
      alert(
        "Please preload the AI model first by clicking the 'Preload Model' button at the top of the page."
      );
      return;
    }

    setShowSegment(true);
    setSegmentStatus("Loading model...");
    setPoints([]);
    setIsEncoded(false);
    setLastMask(null);
    setScores(null);

    // Get image dimensions
    if (capturedImage) {
      const img = new window.Image();
      img.onload = () => {
        setImageDims({ w: img.width, h: img.height });
        // Send to worker for embedding
        if (worker) {
          worker.postMessage({ type: "segment", data: capturedImage });
        }
      };
      img.src = capturedImage;
    }
  };

  interface CleanGarmentResponse {
    imageBase64?: string;
    message?: string;
    error?: string;
  }

  const startAISegmentation = async () => {
    if (!hasPreloaded) {
      alert("Please preload the AI model first.");
      return;
    }
    if (!capturedImage) {
      alert("Please capture or upload an image first.");
      return;
    }

    try {
      // Set loading state
      setIsAIProcessing(true);

      // DO NOT open the manual segmentation UI
      setSegmentStatus("Processing garment with AI...");
      setSegmentedOutput(null);

      // Use the full data URL (like your working demo)
      const payload = { imageBase64: capturedImage };

      // Get authentication token
      const token = localStorage.getItem("accessToken");
      if (!token) {
        throw new Error("Authentication token not found. Please log in again.");
      }

      console.log("🤖 Sending AI garment segmentation request...");

      // Call API with authentication using centralized endpoint
      const response = await fetch(API_ENDPOINTS.ITEM.GENERATE_CLEAN_GARMENT, {
        method: "POST",
        headers: {
          ...getAuthHeaders(token),
        },
        body: JSON.stringify(payload),
      });

      console.log("📡 Response status:", response.status, response.statusText);

      // Handle non-OK responses
      if (!response.ok) {
        const errorText = await response.text();
        console.error("❌ API error response:", errorText);
        throw new Error(
          `Failed to process garment (${response.status}): ${errorText || response.statusText
          }`
        );
      }

      // Parse response
      const data: CleanGarmentResponse = await response.json();

      // Validate response data
      if (!data.imageBase64) {
        throw new Error(
          data.error ||
          data.message ||
          "No processed image returned from server"
        );
      }

      // Success - set the segmented output
      setSegmentedOutput(`data:image/png;base64,${data.imageBase64}`);
      setSegmentStatus("AI garment processing complete ✅");

      console.log("✅ AI garment segmentation successful!");
    } catch (error) {
      console.error("❌ Error during AI segmentation:", error);

      const errorMessage =
        error instanceof Error
          ? error.message
          : "AI garment processing failed. Please try again.";

      setError(errorMessage);
      setSegmentStatus("AI garment processing failed ❌");
      alert(errorMessage);
    } finally {
      // Clear loading state
      setIsAIProcessing(false);
    }
  };

  // Handle AI-Segmented Photo (Background Removal)
  const handleAISegmentedPhoto = async () => {
    if (!capturedImage) {
      alert("Please capture or upload an image first.");
      return;
    }

    if (!user) {
      alert("User not found. Please log in again.");
      return;
    }

    try {
      setIsAIProcessing(true);
      setSegmentStatus("Processing image with AI segmentation...");
      setSegmentedOutput(null);

      // Get access token from localStorage
      const token = localStorage.getItem("accessToken");
      if (!token) {
        throw new Error("Authentication token not found. Please log in again.");
      }

      // Convert data URL to File with improved error handling
      let blob: Blob;
      try {
        const response = await fetch(capturedImage);
        if (!response.ok) {
          throw new Error("Failed to load captured image data");
        }
        blob = await response.blob();
        if (blob.size === 0) {
          throw new Error("Captured image is empty");
        }
      } catch (error) {
        throw new Error(
          `Failed to prepare image: ${error instanceof Error ? error.message : "Unknown error"
          }`
        );
      }

      const file = new File([blob], "captured-image.png", {
        type: "image/png",
      });

      const formData = new FormData();
      formData.append("userId", user.id.toString());
      formData.append("imageFile", file);

      console.log(
        "🤖 Sending AI-Segmented Photo request... (File size:",
        file.size,
        "bytes)"
      );

      // Call the REMOVE_BACKGROUND API endpoint with timeout
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 120000); // 2 minute timeout

      try {
        const apiResponse = await fetch(API_ENDPOINTS.ITEM.REMOVE_BACKGROUND, {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
          },
          body: formData,
          signal: controller.signal,
        });

        clearTimeout(timeoutId);
        console.log("📡 Response status:", apiResponse.status);

        if (!apiResponse.ok) {
          const contentType = apiResponse.headers.get("content-type");
          let errorMessage = `API error: ${apiResponse.status}`;

          try {
            if (contentType?.includes("application/json")) {
              const errorData = await apiResponse.json();
              errorMessage =
                errorData.error || errorData.message || errorMessage;
            } else {
              const text = await apiResponse.text();
              errorMessage = text || errorMessage;
            }
          } catch (e) {
            // If response body can't be parsed, use status message
            errorMessage = `API error: ${apiResponse.status} ${apiResponse.statusText}`;
          }

          throw new Error(errorMessage);
        }

        const contentType = apiResponse.headers.get("content-type");
        if (!contentType?.includes("application/json")) {
          const text = await apiResponse.text();
          throw new Error(
            `Invalid response format. Expected JSON but got: ${text.substring(
              0,
              100
            )}`
          );
        }

        const data = await apiResponse.json();

        // Check if response indicates success
        if (!data.success || !data.data?.imageBase64) {
          throw new Error(
            data.error ||
            data.message ||
            "No processed image returned from server"
          );
        }

        // Validate base64 data
        if (!data.data.imageBase64 || data.data.imageBase64.length === 0) {
          throw new Error("Processed image data is empty");
        }

        // Success - set the segmented output
        setSegmentedOutput(`data:image/png;base64,${data.data.imageBase64}`);
        setSegmentStatus("AI segmentation complete ✅");

        console.log("✅ AI-Segmented Photo successful!");
      } catch (fetchError) {
        clearTimeout(timeoutId);

        // Handle abort/timeout specifically
        if (
          fetchError instanceof DOMException &&
          fetchError.name === "AbortError"
        ) {
          throw new Error(
            "Request timed out after 2 minutes. The image processing is taking too long. Please try again or use a smaller/simpler image."
          );
        }

        throw fetchError;
      }
    } catch (error) {
      console.error("❌ Error during AI segmentation:", error);

      const errorMessage =
        error instanceof Error
          ? error.message
          : "AI segmentation failed. Please try again.";

      setError(errorMessage);
      setSegmentStatus("AI segmentation failed ❌");
      alert(errorMessage);
    } finally {
      setIsAIProcessing(false);
    }
  };

  // Add point on image click
  const handleImageClick = (
    e: React.MouseEvent<HTMLDivElement, MouseEvent>
  ) => {
    if (!isEncoded || !imageDims || !showSegment) return;
    const rect = (e.target as HTMLDivElement).getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width;
    const y = (e.clientY - rect.top) / rect.height;
    const label = e.button === 2 ? 0 : 1;
    setPoints((prev) => [...prev, { point: [x, y], label }]);
  };

  // Send decode request to worker when points change
  useEffect(() => {
    if (worker && isEncoded && points.length > 0 && showSegment) {
      setIsDecoding(true);
      worker.postMessage({ type: "decode", data: points });
    }
  }, [points, isEncoded, worker, showSegment]);

  // Clear points and mask
  const handleClearPoints = () => {
    setPoints([]);
    setLastMask(null);
    setScores(null);
    if (maskCanvasRef.current)
      maskCanvasRef.current
        .getContext("2d")
        ?.clearRect(
          0,
          0,
          maskCanvasRef.current.width,
          maskCanvasRef.current.height
        );
  };

  // Generate segmented output
  const handleGenerateSegment = async () => {
    if (!lastMask || !capturedImage || !imageDims) return;
    const img = new window.Image();
    img.crossOrigin = "anonymous";
    img.onload = async () => {
      const w = imageDims.w,
        h = imageDims.h;
      const imageCanvas = document.createElement("canvas");
      imageCanvas.width = w;
      imageCanvas.height = h;
      const imageCtx = imageCanvas.getContext("2d")!;
      imageCtx.drawImage(img, 0, 0, w, h);
      const imagePixelData = imageCtx.getImageData(0, 0, w, h);
      const cutCanvas = document.createElement("canvas");
      cutCanvas.width = w;
      cutCanvas.height = h;
      const cutCtx = cutCanvas.getContext("2d")!;
      const cutPixelData = cutCtx.getImageData(0, 0, w, h);
      for (let i = 3; i < lastMask.data.length; i += 4) {
        if (lastMask.data[i] > 0) {
          for (let j = 0; j < 4; ++j) {
            const offset = i - j;
            cutPixelData.data[offset] = imagePixelData.data[offset];
          }
        }
      }
      cutCtx.putImageData(cutPixelData, 0, 0);
      // Set the segmented output as data URL
      setSegmentedOutput(cutCanvas.toDataURL());
    };
    img.src = capturedImage;
  };

  // Download segmented output
  const downloadSegmentedOutput = () => {
    if (!segmentedOutput) return;
    const link = document.createElement("a");
    const timestamp = new Date().toISOString().replace(/[:.]/g, "-");
    link.download = `segmented-${timestamp}.png`;
    link.href = segmentedOutput;
    link.click();
  };

  // Image editor handlers
  const handleEditImage = () => {
    setShowImageEditor(true);
  };

  const handleImageEditorSave = (editedImageData: string) => {
    // Update segmented output with edited image
    setSegmentedOutput(editedImageData);
    setShowImageEditor(false);
  };

  const handleImageEditorCancel = () => {
    setShowImageEditor(false);
  };

  // Open cropper modal
  const openCropper = () => {
    setShowCropper(true);
  };

  // Close cropper modal
  const closeCropper = () => {
    setShowCropper(false);
  };

  // Apply crop and save result
  const applyCrop = () => {
    if (cropperRef.current) {
      const canvas = cropperRef.current.getCanvas();
      if (canvas) {
        const croppedDataUrl = canvas.toDataURL();
        setCroppedImage(croppedDataUrl);

        // If we have segmented output, replace it with cropped version
        if (segmentedOutput) {
          setSegmentedOutput(croppedDataUrl);
        } else {
          // If cropping from captured photo, replace the captured image
          setCapturedImage(croppedDataUrl);
        }

        setShowCropper(false);
      }
    }
  };

  // Download cropped image
  const downloadCroppedImage = () => {
    if (!croppedImage) return;
    const link = document.createElement("a");
    const timestamp = new Date().toISOString().replace(/[:.]/g, "-");
    link.download = `cropped-${timestamp}.png`;
    link.href = croppedImage;
    link.click();
  };

  // Toggle category expansion
  const toggleCategoryExpansion = (categoryName: string) => {
    setExpandedCategories((prev) =>
      prev.includes(categoryName)
        ? prev.filter((name) => name !== categoryName)
        : [...prev, categoryName]
    );
  };

  // Handle category selection
  const handleCategorySelect = (category: string, subcategory: string) => {
    setSelectedCategory(category);
    setSelectedSubCategory(subcategory);
    setCategoryDropdownOpen(false);
  };

  // Handle size selection
  const handleSizeSelect = (size: string) => {
    setSelectedSize(size);
    setSizeDropdownOpen(false);
  };

  // Handle color selection (multi-select)
  const toggleColorSelection = (color: string) => {
    setSelectedColors((prev) =>
      prev.includes(color) ? prev.filter((c) => c !== color) : [...prev, color]
    );
  };

  // Remove color tag
  const removeColor = (color: string) => {
    setSelectedColors((prev) => prev.filter((c) => c !== color));
  };

  // Handle season selection (multi-select)
  const toggleSeasonSelection = (season: string) => {
    setSelectedSeasons((prev) =>
      prev.includes(season)
        ? prev.filter((s) => s !== season)
        : [...prev, season]
    );
  };

  // Remove season tag
  const removeSeason = (season: string) => {
    setSelectedSeasons((prev) => prev.filter((s) => s !== season));
  };

  // Handle save to wardrobe
  const handleSaveToWardrobe = async () => {
    if (!selectedCategory || !selectedSubCategory || !selectedSize) {
      alert("Please select category and size");
      return;
    }

    if (!user?.id) {
      alert("Please login to save items to wardrobe");
      return;
    }

    if (!segmentedOutput) {
      alert("No image to save");
      return;
    }

    setIsSaving(true);

    try {
      // Get access token from localStorage
      const token = localStorage.getItem("accessToken");
      if (!token) {
        throw new Error("Authentication token not found. Please login again.");
      }

      // Convert base64 image to blob
      const response = await fetch(segmentedOutput);
      const blob = await response.blob();

      // Create FormData matching ItemCreateRequest model
      const formData = new FormData();

      // Required fields
      formData.append("UserId", user.id.toString());
      formData.append("CategoryName", selectedSubCategory); // Using subcategory as category name
      formData.append("ImageFile", blob, `segmented-${Date.now()}.png`);
      formData.append("IsFavorite", "false");
      formData.append("Size", selectedSize); // Size as singular string

      // Optional: Colors (as List<string>)
      if (selectedColors.length > 0) {
        selectedColors.forEach((color) => {
          formData.append("Colors", color);
        });
      }

      // Optional: Seasons (as List<string>)
      if (selectedSeasons.length > 0) {
        selectedSeasons.forEach((season) => {
          formData.append("Seasons", season);
        });
      }

      // Optional: Comment (can be added later if needed)
      // formData.append("Comment", commentValue);

      console.log("📦 Sending item data:", {
        UserId: user.id,
        CategoryName: selectedSubCategory,
        Size: selectedSize,
        Colors: selectedColors,
        Seasons: selectedSeasons,
        IsFavorite: false,
      });

      // Call API with authentication token
      const apiResponse = await fetch(API_ENDPOINTS.ITEM.CREATE_ITEM, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          // Note: Do not set Content-Type for FormData - browser sets it automatically with boundary
        },
        body: formData,
      });

      if (!apiResponse.ok) {
        const errorText = await apiResponse.text();
        throw new Error(errorText || "Failed to save item");
      }

      // Success - close modal and reset
      setShowSaveModal(false);
      setSelectedCategory("");
      setSelectedSubCategory("");
      setSelectedSize("");
      setSelectedColors([]);
      setSelectedSeasons([]);
      setSegmentedOutput(null);
      setCapturedImage(null);

      alert("Item saved to wardrobe successfully!");

      // Navigate back to wardrobe items tab
      router.push("/wardrobe?tab=Items");
    } catch (error) {
      console.error("Error saving to wardrobe:", error);
      alert(
        error instanceof Error
          ? error.message
          : "Failed to save item to wardrobe. Please try again."
      );
    } finally {
      setIsSaving(false);
    }
  };

  // Close save modal
  const closeSaveModal = () => {
    setShowSaveModal(false);
    setCategoryDropdownOpen(false);
    setSizeDropdownOpen(false);
    setColorDropdownOpen(false);
    setSeasonDropdownOpen(false);
    setExpandedCategories([]);
  };

  // Preload model function
  const handlePreloadModel = () => {
    if (!worker || isPreloading) return;
    setIsPreloading(true);
    setPreloadProgress(0);
    setPreloadMessage("Starting preload...");
    worker.postMessage({ type: "preload" });
  };

  // Effect to set video source when mediaStream changes
  useEffect(() => {
    if (videoRef.current && mediaStream) {
      videoRef.current.srcObject = mediaStream;
    }
  }, [mediaStream]);

  // Cleanup effect
  useEffect(() => {
    return () => {
      if (mediaStream) {
        mediaStream.getTracks().forEach((track) => {
          track.stop();
        });
      }
    };
  }, [mediaStream]);

  // Header action handlers
  const handleHeaderAction = (action: string) => {
    console.log(`Header action: ${action}`);
    // You can implement specific actions here
  };

  // Sidebar action handlers
  const handleSidebarAction = (action: string, itemId?: string) => {
    console.log(`Sidebar action: ${action}`, itemId);
    // You can implement specific actions here
  };

  // Add carousel navigation functions:
  const nextGuideImage = () => {
    setCurrentGuideIndex((prev) => (prev + 1) % photoGuideImages.length);
  };

  const prevGuideImage = () => {
    setCurrentGuideIndex((prev) =>
      prev === 0 ? photoGuideImages.length - 1 : prev - 1
    );
  };

  const goToGuideImage = (index: number) => {
    setCurrentGuideIndex(index);
  };

  return (
    <div className="min-h-screen bg-white">
      {/* Authentication Error */}
      {authError && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-[60]">
          <div className="max-w-md mx-4 p-6 bg-red-50 rounded-xl border border-red-200 shadow-2xl">
            <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <svg
                className="w-8 h-8 text-red-600"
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
            <h3 className="text-lg font-semibold text-gray-900 mb-2 text-center">
              Authentication Required
            </h3>
            <p className="text-sm text-gray-600 mb-4 text-center">
              {authError}
            </p>
            <button
              onClick={() => router.push("/login")}
              className="w-full px-6 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg font-medium transition-colors"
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

      <div className="flex h-screen overflow-hidden">
        {/* Mobile Sidebar Backdrop */}
        {isMobileSidebarOpen && (
          <div
            className="fixed inset-0 backdrop-blur-sm bg-opacity-50 z-40 lg:hidden"
            onClick={() => setIsMobileSidebarOpen(false)}
          />
        )}

        {/* Sidebar - Hidden on mobile, slides in when open */}
        <div
          className={`fixed lg:relative inset-y-0 left-0 z-50 h-full transform transition-transform duration-300 ease-in-out lg:translate-x-0 ${isMobileSidebarOpen ? "translate-x-0" : "-translate-x-full"
            }`}
        >
          <Sidebar
            onCreateNew={() => {
              handleSidebarAction("create-new");
              setIsMobileSidebarOpen(false);
            }}
            onNavigationClick={(itemId) => {
              handleSidebarAction("navigation", itemId);
              setIsMobileSidebarOpen(false);
            }}
            onInviteMembers={() => {
              handleSidebarAction("invite-members");
              setIsMobileSidebarOpen(false);
            }}
          />
        </div>

        {/* Main Content Area */}
        <div className="flex-1 overflow-y-auto bg-gray-50">
          {/* Mobile Menu Toggle - Only visible on mobile */}
          <div className="lg:hidden flex items-center justify-between p-4 bg-white border-b sticky top-0 z-30">
            <button
              onClick={() => setIsMobileSidebarOpen(!isMobileSidebarOpen)}
              className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
            >
              {isMobileSidebarOpen ? (
                <X size={24} className="text-gray-600" />
              ) : (
                <Menu size={24} className="text-gray-600" />
              )}
            </button>
            <h1 className="text-xl font-semibold text-gray-800">New Item</h1>
            <div className="w-10"></div> {/* Spacer for centering */}
          </div>

          {/* Content */}
          <div className="py-4 sm:py-8">
            <div
              className="mx-auto px-4"
              style={{
                maxWidth: showSegment && capturedImage ? "95%" : "1200px",
              }}
            >
              {/* Hero Section - Tablet/Desktop only */}
              <div className="text-center mb-6 sm:mb-8 hidden lg:block">
                <div className="inline-flex items-center justify-center w-16 h-16 bg-gradient-to-br from-purple-400 to-blue-500 rounded-full mb-4">
                  <svg
                    className="w-8 h-8 text-white"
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
                <h1 className="text-3xl sm:text-4xl font-bold text-gray-900 mb-2">
                  Add New Item
                </h1>
                <p className="text-lg text-gray-600 max-w-2xl mx-auto">
                  Capture or upload garment photo to your virutal wardrobe
                </p>
              </div>

              <div className="bg-white rounded-xl sm:rounded-2xl shadow-lg sm:shadow-xl border border-gray-100 overflow-hidden">
                {/* Header with gradient */}
                <div className="bg-gradient-to-r from-purple-50 to-blue-50 px-4 sm:px-6 py-4 border-b border-gray-200">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-3">
                      <div className="w-8 h-8 sm:w-10 sm:h-10 bg-gradient-to-br from-purple-500 to-blue-600 rounded-lg flex items-center justify-center">
                        <svg
                          className="w-5 h-5 sm:w-6 sm:h-6 text-white"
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
                        <h2 className="text-lg sm:text-xl font-bold text-gray-900">
                          Webcam Capture
                        </h2>
                        <p className="text-xs sm:text-sm text-gray-600">
                          Take a photo or upload an image
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
                {/* 🆕 PHOTO GUIDE CAROUSEL */}
                <div className="bg-gradient-to-br from-indigo-50 via-purple-50 to-pink-50 px-4 sm:px-6 py-5 sm:py-6 border-b border-purple-100">
                  {/* Title */}
                  <div className="text-center mb-4 sm:mb-5">
                    <h3 className="text-base sm:text-lg md:text-xl font-bold text-gray-900 uppercase tracking-wide mb-1">
                      📸 Photo Guide
                    </h3>
                    <p className="text-xs sm:text-sm text-gray-600">
                      Swipe to see examples of good garment photos
                    </p>
                  </div>

                  {/* Carousel Container - Adjusted for portrait images */}
                  <div className="relative max-w-md mx-auto">
                    {/* Image Display - Changed aspect ratio for portrait 950x1420 */}
                    <div className="relative overflow-hidden rounded-xl shadow-lg bg-white">
                      {/* Using padding-bottom trick for 950:1420 aspect ratio (149.47%) */}
                      <div className="relative w-full" style={{ paddingBottom: '149.47%' }}>
                        {/* Images */}
                        {photoGuideImages.map((image, index) => (
                          <div
                            key={image.id}
                            className={`absolute inset-0 transition-all duration-500 ease-in-out ${index === currentGuideIndex
                                ? "opacity-100 translate-x-0"
                                : index < currentGuideIndex
                                  ? "opacity-0 -translate-x-full"
                                  : "opacity-0 translate-x-full"
                              }`}
                          >
                            {/* Actual Image - Using object-contain to show full image */}
                            <img
                              src={image.url}
                              alt={image.label}
                              className="absolute inset-0 w-full h-full object-contain bg-gray-50"
                              onError={(e) => {
                                // Fallback if image fails to load
                                const target = e.currentTarget as HTMLImageElement;
                                target.style.display = 'none';
                                const fallback = target.nextElementSibling as HTMLElement;
                                if (fallback) fallback.classList.remove('hidden');
                              }}
                            />

                            {/* Overlay with description - Positioned at bottom */}
                            <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/80 via-black/60 to-transparent p-4 sm:p-5">
                              <p className="text-white font-bold text-base sm:text-lg mb-1.5">
                                {image.label}
                              </p>
                              <p className="text-white/95 text-sm sm:text-base leading-snug">
                                {image.description}
                              </p>
                            </div>

                            {/* Fallback placeholder (shown if image fails to load) */}
                            <div className="hidden absolute inset-0 w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-gray-100 to-gray-200 p-6">
                              <div className="w-24 h-24 sm:w-28 sm:h-28 bg-purple-200 rounded-full flex items-center justify-center mb-4">
                                <svg
                                  className="w-12 h-12 sm:w-14 sm:h-14 text-purple-600"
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
                              </div>
                              <p className="text-lg sm:text-xl font-bold text-gray-700 mb-2 text-center">
                                {image.label}
                              </p>
                              <p className="text-sm sm:text-base text-gray-600 text-center max-w-xs">
                                {image.description}
                              </p>
                            </div>
                          </div>
                        ))}
                      </div>

                      {/* Navigation Arrows */}
                      <button
                        onClick={prevGuideImage}
                        className="absolute left-2 sm:left-3 top-1/2 -translate-y-1/2 w-8 h-8 sm:w-10 sm:h-10 bg-white/90 hover:bg-white rounded-full shadow-lg flex items-center justify-center transition-all hover:scale-110 z-10"
                        aria-label="Previous image"
                      >
                        <svg
                          className="w-5 h-5 sm:w-6 sm:h-6 text-gray-800"
                          fill="none"
                          viewBox="0 0 24 24"
                          stroke="currentColor"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M15 19l-7-7 7-7"
                          />
                        </svg>
                      </button>

                      <button
                        onClick={nextGuideImage}
                        className="absolute right-2 sm:right-3 top-1/2 -translate-y-1/2 w-8 h-8 sm:w-10 sm:h-10 bg-white/90 hover:bg-white rounded-full shadow-lg flex items-center justify-center transition-all hover:scale-110 z-10"
                        aria-label="Next image"
                      >
                        <svg
                          className="w-5 h-5 sm:w-6 sm:h-6 text-gray-800"
                          fill="none"
                          viewBox="0 0 24 24"
                          stroke="currentColor"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M9 5l7 7-7 7"
                          />
                        </svg>
                      </button>
                    </div>

                    {/* Dot Indicators */}
                    <div className="flex justify-center items-center gap-2 mt-4">
                      {photoGuideImages.map((_, index) => (
                        <button
                          key={index}
                          onClick={() => goToGuideImage(index)}
                          className={`transition-all duration-300 rounded-full ${index === currentGuideIndex
                            ? "w-8 sm:w-10 h-2 sm:h-2.5 bg-purple-600"
                            : "w-2 sm:w-2.5 h-2 sm:h-2.5 bg-gray-300 hover:bg-gray-400"
                            }`}
                          aria-label={`Go to image ${index + 1}`}
                        />
                      ))}
                    </div>

                    {/* Counter */}
                    <div className="text-center mt-3">
                      <span className="text-xs sm:text-sm text-gray-600 font-medium">
                        {currentGuideIndex + 1} / {photoGuideImages.length}
                      </span>
                    </div>
                  </div>
                </div>
                {/* END PHOTO GUIDE CAROUSEL */}

                {/* Main Content Area */}
                <div className="p-4 sm:p-6">
                  {/* Content continues */}

                  {/* Model Preload Section */}
                  {!hasPreloaded && !isPreloading && (
                    <div className="mb-4 sm:mb-6 bg-gradient-to-r from-purple-50 to-indigo-50 border-2 border-purple-200 rounded-xl p-4 sm:p-5">
                      <div className="flex items-start space-x-3 sm:space-x-4">
                        <div className="flex-shrink-0">
                          <div className="w-10 h-10 sm:w-12 sm:h-12 bg-purple-100 rounded-full flex items-center justify-center">
                            <svg
                              className="w-5 h-5 sm:w-6 sm:h-6 text-purple-600"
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
                        <div className="flex-1 min-w-0">
                          <h3 className="text-sm sm:text-base font-semibold text-purple-900 mb-1">
                            First Time Here? Preload AI Model
                          </h3>
                          <p className="text-xs sm:text-sm text-purple-700 mb-3">
                            Download and cache the segmentation model for faster
                            performance. This only needs to be done once and
                            will be stored in your browser.
                          </p>
                          <button
                            onClick={handlePreloadModel}
                            className="inline-flex items-center px-4 sm:px-5 py-2 sm:py-2.5 bg-gradient-to-r from-purple-600 to-indigo-600 text-white text-sm font-semibold rounded-lg hover:from-purple-700 hover:to-indigo-700 transition-all shadow-md hover:shadow-lg transform hover:scale-105"
                          >
                            <svg
                              className="w-4 h-4 mr-2"
                              fill="none"
                              viewBox="0 0 24 24"
                              stroke="currentColor"
                            >
                              <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth={2}
                                d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"
                              />
                            </svg>
                            Preload Model (~10-30 MB)
                          </button>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Preload Progress */}
                  {isPreloading && (
                    <div className="mb-4 sm:mb-6 bg-blue-50 border-2 border-blue-200 rounded-xl p-4 sm:p-5">
                      <div className="flex items-start space-x-3 sm:space-x-4">
                        <div className="flex-shrink-0">
                          <div className="w-10 h-10 sm:w-12 sm:h-12 bg-blue-100 rounded-full flex items-center justify-center">
                            <svg
                              className="w-6 h-6 sm:w-7 sm:h-7 text-blue-600 animate-spin"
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
                          </div>
                        </div>
                        <div className="flex-1 min-w-0">
                          <h3 className="text-sm sm:text-base font-semibold text-blue-900 mb-2">
                            {preloadMessage}
                          </h3>
                          <div className="w-full bg-blue-200 rounded-full h-3 overflow-hidden shadow-inner">
                            <div
                              className="bg-gradient-to-r from-blue-500 to-blue-600 h-3 rounded-full transition-all duration-300 ease-out"
                              style={{ width: `${preloadProgress}%` }}
                            />
                          </div>
                          <p className="text-xs sm:text-sm text-blue-700 mt-2 font-medium">
                            {preloadProgress}% complete
                          </p>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Preload Success */}
                  {hasPreloaded && !isPreloading && preloadMessage && (
                    <div className="mb-4 sm:mb-6 bg-green-50 border-2 border-green-200 rounded-xl p-4">
                      <div className="flex items-center space-x-3">
                        <div className="w-8 h-8 sm:w-10 sm:h-10 bg-green-100 rounded-full flex items-center justify-center flex-shrink-0">
                          <svg
                            className="w-5 h-5 sm:w-6 sm:h-6 text-green-600"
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
                        </div>
                        <p className="text-sm sm:text-base font-medium text-green-800">
                          {preloadMessage}
                        </p>
                      </div>
                    </div>
                  )}

                  {/* Mobile indicator */}
                  {isMobile && (
                    <div className="mb-4 bg-gradient-to-r from-purple-50 to-pink-50 border-2 border-purple-200 rounded-xl p-3 sm:p-4">
                      <div className="flex items-center justify-center text-purple-700 text-xs sm:text-sm">
                        <div className="w-8 h-8 bg-purple-100 rounded-full flex items-center justify-center mr-3 flex-shrink-0">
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
                  {error && (
                    <div className="mb-4 bg-red-50 border-2 border-red-200 rounded-xl p-4 sm:p-5">
                      <div className="flex space-x-3 sm:space-x-4">
                        <div className="flex-shrink-0">
                          <div className="w-10 h-10 sm:w-12 sm:h-12 bg-red-100 rounded-full flex items-center justify-center">
                            <svg
                              className="w-5 h-5 sm:w-6 sm:h-6 text-red-600"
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
                          <h3 className="text-sm sm:text-base font-semibold text-red-900 mb-1">
                            Webcam Access Error
                          </h3>
                          <p className="text-xs sm:text-sm text-red-700">
                            {error}
                          </p>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Video display - Visually hidden when photo is captured, but kept in DOM */}
                  <div
                    className={`flex justify-center w-full ${capturedImage ? "hidden" : ""
                      }`}
                  >
                    <div className="relative bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900 rounded-2xl overflow-hidden w-full max-w-3xl shadow-2xl border border-gray-700">
                      {isStreamActive ? (
                        <>
                          <video
                            ref={videoRef}
                            autoPlay
                            playsInline
                            muted
                            className="w-full h-auto"
                            style={{ maxHeight: "600px", minHeight: "400px" }}
                          />
                          {/* Flash effect */}
                          {showFlash && (
                            <div className="absolute inset-0 bg-white animate-pulse z-10" />
                          )}

                          {/* Control buttons overlay - Bottom center */}
                          <div className="absolute bottom-4 sm:bottom-6 left-0 right-0 flex justify-center items-center gap-3 sm:gap-4 px-4">
                            {/* Flip Camera (Mobile only) */}
                            {isMobile && (
                              <button
                                onClick={switchCamera}
                                disabled={isLoading}
                                className="p-3 sm:p-3.5 bg-white/95 hover:bg-white text-gray-800 rounded-full shadow-xl disabled:opacity-50 disabled:cursor-not-allowed transition-all hover:scale-110 hover:shadow-2xl backdrop-blur-sm border border-gray-200"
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

                            {/* Capture Photo Button */}
                            <button
                              onClick={capturePhoto}
                              disabled={isLoading}
                              className="p-4 sm:p-5 bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 text-white rounded-full shadow-xl disabled:opacity-50 disabled:cursor-not-allowed transition-all hover:scale-110 hover:shadow-2xl"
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

                            {/* Stop Stream Button */}
                            <button
                              onClick={stopVideoStream}
                              className="p-3 sm:p-3.5 bg-white/95 hover:bg-white text-gray-800 rounded-full shadow-xl transition-all hover:scale-110 hover:shadow-2xl backdrop-blur-sm border border-gray-200"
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
                          <p className="text-gray-400 text-lg">
                            Camera not active
                          </p>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Control buttons - Below video */}
                  {!capturedImage && (
                    <div className="flex flex-col sm:flex-row justify-center gap-3 sm:gap-4 mt-4 sm:mt-6">
                      {!isStreamActive ? (
                        <>
                          <button
                            onClick={() => {
                              enableVideoStream();
                              setCaptureSource("webcam");
                            }}
                            disabled={isLoading}
                            className="px-6 sm:px-8 py-3 sm:py-4 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white rounded-xl disabled:opacity-50 disabled:cursor-not-allowed transition-all shadow-lg hover:shadow-xl font-semibold text-base sm:text-lg flex items-center justify-center gap-2 transform hover:scale-105"
                          >
                            {isLoading ? (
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
                            className="px-6 sm:px-8 py-3 sm:py-4 bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white rounded-xl transition-all shadow-lg hover:shadow-xl font-semibold text-base sm:text-lg flex items-center justify-center gap-2 transform hover:scale-105"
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

                  {/* Hidden canvas for capturing */}
                  <canvas ref={canvasRef} className="hidden" />
                  {/* Captured image display and download - Replaces webcam view - Hidden when segmented output is shown */}
                  {capturedImage && !segmentedOutput && (
                    <div className="flex justify-center">
                      <div className="bg-white rounded-2xl shadow-2xl p-4 sm:p-6 border border-gray-200 w-full max-w-4xl">
                        {/* Header with gradient */}
                        <div className="bg-gradient-to-r from-green-50 to-emerald-50 px-4 sm:px-5 py-3 sm:py-4 rounded-xl mb-4 sm:mb-6 border border-green-200">
                          <div className="flex justify-between items-center">
                            <div className="flex items-center space-x-3">
                              <div className="w-10 h-10 bg-gradient-to-br from-green-500 to-emerald-600 rounded-full flex items-center justify-center flex-shrink-0">
                                <svg
                                  className="w-6 h-6 text-white"
                                  fill="none"
                                  viewBox="0 0 24 24"
                                  stroke="currentColor"
                                >
                                  {showSegment ? (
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
                                <h3 className="text-base sm:text-lg font-bold text-gray-900">
                                  {showSegment
                                    ? "Segment Photo"
                                    : "Photo Captured"}
                                </h3>
                                <p className="text-xs sm:text-sm text-gray-600">
                                  {showSegment
                                    ? "Click to mark the garment"
                                    : "Ready for processing"}
                                </p>
                              </div>
                            </div>
                            <button
                              onClick={clearPhoto}
                              className="p-2 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded-lg transition-all"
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
                        {showSegment && (
                          <div className="mb-3 sm:mb-4 bg-blue-50 border border-blue-200 rounded-lg px-3 sm:px-4 py-2 sm:py-3">
                            <p className="text-xs sm:text-sm text-blue-800 font-medium">
                              {segmentStatus}
                            </p>
                          </div>
                        )}

                        <div className="mb-4 sm:mb-6 w-full flex justify-center">
                          {!showSegment ? (
                            <div className="relative w-full rounded-xl overflow-hidden shadow-lg">
                              <img
                                src={capturedImage}
                                alt="Captured"
                                className="w-full rounded-xl border border-gray-200"
                              />

                              {/* AI Processing Overlay */}
                              {isAIProcessing && (
                                <div className="absolute inset-0 bg-gradient-to-br from-purple-900/90 to-blue-900/90 backdrop-blur-sm flex items-center justify-center rounded-xl">
                                  <div className="text-center px-4">
                                    {/* Spinning wheel with gradient */}
                                    <div className="relative w-20 h-20 sm:w-24 sm:h-24 mx-auto mb-4 sm:mb-6">
                                      <div className="absolute inset-0 border-4 border-white/20 rounded-full"></div>
                                      <div className="absolute inset-0 border-4 border-t-transparent border-r-transparent border-white rounded-full animate-spin"></div>
                                      <div className="absolute inset-2 bg-gradient-to-br from-purple-500 to-blue-600 rounded-full flex items-center justify-center">
                                        <svg
                                          className="w-8 h-8 sm:w-10 sm:h-10 text-white"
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
                                    <p className="text-white text-base sm:text-lg font-bold mb-2">
                                      AI Processing
                                    </p>
                                    <p className="text-blue-200 text-xs sm:text-sm">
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
                                maxWidth: imageDims
                                  ? Math.min(imageDims.w, 800)
                                  : 800,
                                border: "2px dashed #cbd5e1",
                                borderRadius: "8px",
                              }}
                            >
                              <div
                                ref={imageContainerRef}
                                style={{
                                  backgroundImage: `url(${capturedImage})`,
                                  backgroundSize: "contain",
                                  backgroundRepeat: "no-repeat",
                                  backgroundPosition: "center",
                                  width: "100%",
                                  paddingBottom: imageDims
                                    ? `${(imageDims.h / imageDims.w) * 100}%`
                                    : "100%",
                                  position: "relative",
                                  cursor: isEncoded
                                    ? "crosshair"
                                    : "not-allowed",
                                  maxHeight: "600px",
                                }}
                                onClick={handleImageClick}
                                onContextMenu={(e) => e.preventDefault()}
                              >
                                {/* Points overlay */}
                                {points.map((pt, idx) => (
                                  <span
                                    key={idx}
                                    style={{
                                      position: "absolute",
                                      left: `${pt.point[0] * 100}%`,
                                      top: `${pt.point[1] * 100}%`,
                                      transform: "translate(-50%, -50%)",
                                      color:
                                        pt.label === 1 ? "#0072bd" : "#e53e3e",
                                      fontWeight: "bold",
                                      fontSize: 24,
                                      pointerEvents: "none",
                                    }}
                                  >
                                    {pt.label === 1 ? "★" : "✖"}
                                  </span>
                                ))}
                                {/* Mask canvas overlay */}
                                <canvas
                                  ref={maskCanvasRef}
                                  style={{
                                    position: "absolute",
                                    left: 0,
                                    top: 0,
                                    width: "100%",
                                    height: "100%",
                                    pointerEvents: "none",
                                  }}
                                />
                              </div>
                            </div>
                          )}
                        </div>

                        {/* Action buttons */}
                        {!showSegment ? (
                          <div className="flex flex-col sm:flex-row justify-center gap-2 sm:gap-3">
                            <button
                              onClick={() => {
                                setShowCropper(true);
                              }}
                              className="px-4 sm:px-6 py-2.5 sm:py-3 bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700 text-white rounded-lg transition-all shadow-md hover:shadow-lg flex items-center justify-center gap-2 font-semibold text-sm sm:text-base transform hover:scale-105"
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
                                  d="M4 16l2.586-2.586a2 2 0 012.828 0L16 20m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
                                />
                              </svg>
                              Crop Image
                            </button>

                            <button
                              onClick={startSegmentation}
                              disabled={!hasPreloaded}
                              className="px-4 sm:px-6 py-2.5 sm:py-3 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white rounded-lg disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none transition-all shadow-md hover:shadow-lg flex items-center justify-center gap-2 font-semibold text-sm sm:text-base transform hover:scale-105 relative"
                              title={
                                !hasPreloaded
                                  ? "Please preload the model first"
                                  : ""
                              }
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
                                  d="M14.121 14.121L19 19m-7-7l7-7m-7 7l-2.879 2.879M12 12L9.121 9.121m0 5.758a3 3 0 10-4.243 4.243 3 3 0 004.243-4.243zm0-5.758a3 3 0 10-4.243-4.243 3 3 0 004.243 4.243z"
                                />
                              </svg>
                              <span>Segment Photo</span>
                              {!hasPreloaded && (
                                <svg
                                  className="w-4 h-4 text-yellow-300"
                                  fill="currentColor"
                                  viewBox="0 0 20 20"
                                >
                                  <path
                                    fillRule="evenodd"
                                    d="M5 9V7a5 5 0 0110 0v2a2 2 0 012 2v5a2 2 0 01-2 2H5a2 2 0 01-2-2v-5a2 2 0 012-2zm8-2v2H7V7a3 3 0 016 0z"
                                    clipRule="evenodd"
                                  />
                                </svg>
                              )}
                            </button>

                            <button
                              onClick={startAISegmentation}
                              disabled={!hasPreloaded}
                              className="px-4 sm:px-6 py-2.5 sm:py-3 bg-gradient-to-r from-pink-600 to-rose-600 hover:from-pink-700 hover:to-rose-700 text-white rounded-lg disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none transition-all shadow-md hover:shadow-lg flex items-center justify-center gap-2 font-semibold text-sm sm:text-base transform hover:scale-105 relative"
                              title={
                                !hasPreloaded
                                  ? "Please preload the model first"
                                  : ""
                              }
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
                              <span className="hidden sm:inline">
                                Segment AI
                              </span>
                              <span className="sm:hidden">AI Segment</span>
                              {!hasPreloaded && (
                                <svg
                                  className="w-4 h-4 text-yellow-300"
                                  fill="currentColor"
                                  viewBox="0 0 20 20"
                                >
                                  <path
                                    fillRule="evenodd"
                                    d="M5 9V7a5 5 0 0110 0v2a2 2 0 012 2v5a2 2 0 01-2 2H5a2 2 0 01-2-2v-5a2 2 0 012-2zm8-2v2H7V7a3 3 0 016 0z"
                                    clipRule="evenodd"
                                  />
                                </svg>
                              )}
                            </button>
                            <button
                              onClick={handleAISegmentedPhoto}
                              disabled={isAIProcessing}
                              className="px-4 sm:px-6 py-2.5 sm:py-3 bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-700 hover:to-cyan-700 text-white rounded-lg disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none transition-all shadow-md hover:shadow-lg flex items-center justify-center gap-2 font-semibold text-sm sm:text-base transform hover:scale-105 relative"
                              title="Use AI to segment the photo background"
                            >
                              {isAIProcessing ? (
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
                                  <span>Processing...</span>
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
                                    AI-Segmented Photo
                                  </span>
                                  <span className="sm:hidden">
                                    AI Segment Photo
                                  </span>
                                </>
                              )}
                            </button>

                            <button
                              onClick={clearPhoto}
                              className="px-4 sm:px-6 py-2.5 sm:py-3 bg-gradient-to-r from-gray-600 to-gray-700 hover:from-gray-700 hover:to-gray-800 text-white rounded-lg transition-all shadow-md hover:shadow-lg font-semibold text-sm sm:text-base transform hover:scale-105"
                            >
                              Clear
                            </button>
                          </div>
                        ) : (
                          <div>
                            <div className="flex flex-col sm:flex-row justify-center gap-2 sm:gap-3">
// ...existing code...
                              <button
                                onClick={handleClearPoints}
                                disabled={points.length === 0}
                                className="px-4 sm:px-6 py-2.5 sm:py-3 bg-gradient-to-r from-yellow-500 to-amber-600 hover:from-yellow-600 hover:to-amber-700 text-white rounded-lg disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none transition-all shadow-md hover:shadow-lg font-semibold text-sm sm:text-base transform hover:scale-105 flex items-center justify-center gap-2"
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
                                    d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                                  />
                                </svg>
                                Clear Points
                              </button>
                              <button
                                onClick={handleGenerateSegment}
                                disabled={!lastMask}
                                className="px-4 sm:px-6 py-2.5 sm:py-3 bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700 text-white rounded-lg disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none transition-all shadow-md hover:shadow-lg font-semibold text-sm sm:text-base transform hover:scale-105 flex items-center justify-center gap-2"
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
                                Generate Segment
                              </button>
                              <button
                                onClick={() => setShowSegment(false)}
                                className="px-4 sm:px-6 py-2.5 sm:py-3 bg-gradient-to-r from-gray-600 to-gray-700 hover:from-gray-700 hover:to-gray-800 text-white rounded-lg transition-all shadow-md hover:shadow-lg font-semibold text-sm sm:text-base transform hover:scale-105"
                              >
                                Back to Photo
                              </button>
                            </div>
                          </div>
                        )}

                        {/* Model Not Preloaded Warning */}
                        {!showSegment && !hasPreloaded && (
                          <div className="mt-4 bg-yellow-50 border border-yellow-200 rounded-lg p-3">
                            <div className="flex items-start">
                              <svg
                                className="h-5 w-5 text-yellow-600 mr-2 mt-0.5"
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
                                <p className="text-sm text-yellow-800">
                                  <strong>Segmentation feature locked.</strong>{" "}
                                  Please preload the AI model first (scroll up
                                  to the purple banner).
                                </p>
                              </div>
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Segmented Output Display - Replaces captured photo view */}
                  {segmentedOutput && (
                    <div className="flex justify-center">
                      <div className="bg-white rounded-lg shadow-md p-6 border-2 border-blue-500 w-full max-w-4xl">
                        <div className="flex justify-between items-center mb-4">
                          <h3 className="text-xl font-semibold text-gray-800">
                            Segmented Output
                          </h3>
                          <button
                            onClick={() => setSegmentedOutput(null)}
                            className="text-gray-500 hover:text-gray-700 transition-colors"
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

                        <div className="mb-4 bg-gray-100 p-4 rounded-lg">
                          <img
                            src={segmentedOutput}
                            alt="Segmented"
                            className="w-full rounded-lg border border-gray-200 shadow-sm"
                          />
                        </div>

                        <div className="flex justify-center gap-3 flex-wrap">
                          <button
                            onClick={openCropper}
                            className="px-6 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors flex items-center"
                          >
                            <svg
                              className="w-5 h-5 mr-2"
                              fill="none"
                              viewBox="0 0 24 24"
                              stroke="currentColor"
                            >
                              <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth={2}
                                d="M14.121 15.536c-1.171 1.952-3.07 1.952-4.242 0-1.172-1.953-1.172-5.119 0-7.072 1.171-1.952 3.07-1.952 4.242 0M8 10.5h4m-4 3h4m9-1.5a9 9 0 11-18 0 9 9 0 0118 0z"
                              />
                            </svg>
                            Crop Image
                          </button>

                          <button
                            onClick={handleEditImage}
                            className="px-6 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors flex items-center"
                          >
                            <svg
                              className="w-5 h-5 mr-2"
                              fill="none"
                              viewBox="0 0 24 24"
                              stroke="currentColor"
                            >
                              <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth={2}
                                d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z"
                              />
                            </svg>
                            Edit Image
                          </button>

                          <button
                            onClick={() => setShowSaveModal(true)}
                            className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors flex items-center"
                          >
                            <svg
                              className="w-5 h-5 mr-2"
                              fill="none"
                              viewBox="0 0 24 24"
                              stroke="currentColor"
                            >
                              <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth={2}
                                d="M8 7H5a2 2 0 00-2 2v9a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-3m-1 4l-3 3m0 0l-3-3m3 3V4"
                              />
                            </svg>
                            Save to Wardrobe
                          </button>

                          <button
                            onClick={() => setSegmentedOutput(null)}
                            className="px-6 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700 transition-colors"
                          >
                            Back to Captured Photo
                          </button>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Image Editor Modal */}
                  {showImageEditor && segmentedOutput && (
                    <div className="fixed inset-0 z-50 flex items-center justify-center backdrop-blur-sm bg-black/50 p-4 overflow-y-auto">
                      <div className="bg-white rounded-lg shadow-2xl w-full max-w-5xl max-h-[95vh] flex flex-col my-8">
                        {/* Modal Header */}
                        <div className="flex justify-between items-center p-6 border-b bg-gradient-to-r from-purple-50 to-indigo-50">
                          <h3 className="text-2xl font-bold text-gray-800">
                            Edit Segmented Image
                          </h3>
                          <button
                            onClick={handleImageEditorCancel}
                            className="text-gray-500 hover:text-gray-700 transition-colors p-1"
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

                        {/* Editor Content */}
                        <div className="flex-1 overflow-auto p-6">
                          <ImageEditor
                            imageUrl={segmentedOutput}
                            onSave={handleImageEditorSave}
                            onCancel={handleImageEditorCancel}
                          />
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Cropper Modal */}
                  {showCropper && (segmentedOutput || capturedImage) && (
                    <div className="fixed inset-0 z-50 flex items-center justify-center backdrop-blur-sm bg-opacity-75 p-4">
                      <div className="bg-white rounded-lg shadow-xl w-full max-w-4xl max-h-[90vh] flex flex-col">
                        {/* Modal Header */}
                        <div className="flex justify-between items-center p-4 border-b">
                          <h3 className="text-xl font-semibold text-gray-800">
                            Crop Image
                          </h3>
                          <button
                            onClick={closeCropper}
                            className="text-gray-500 hover:text-gray-700 transition-colors"
                            title="Close cropper"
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

                        {/* Cropper Area */}
                        <div className="flex-1 overflow-auto p-4">
                          <div className="w-full h-[500px]">
                            <Cropper
                              ref={cropperRef}
                              src={segmentedOutput || capturedImage}
                              className="w-full h-full"
                              stencilProps={{
                                grid: true,
                              }}
                            />
                          </div>
                        </div>

                        {/* Modal Footer */}
                        <div className="flex justify-end gap-3 p-4 border-t">
                          <button
                            onClick={closeCropper}
                            className="px-6 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700 transition-colors"
                          >
                            Cancel
                          </button>
                          <button
                            onClick={applyCrop}
                            className="px-6 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors flex items-center"
                          >
                            <svg
                              className="w-5 h-5 mr-2"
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
                            Apply Crop
                          </button>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Save to Wardrobe Modal */}
                  {showSaveModal && segmentedOutput && (
                    <div className="fixed inset-0 z-50 flex items-center justify-center backdrop-blur-sm bg-opacity-50 p-4 sm:p-6 md:p-8">
                      <div className="bg-white rounded-2xl sm:rounded-3xl w-full max-w-lg sm:max-w-xl md:max-w-2xl lg:max-w-3xl max-h-[95vh] flex flex-col shadow-2xl">
                        {/* Modal Header */}
                        <div className="flex justify-between items-center p-4 sm:p-5 md:p-6 border-b relative">
                          <button
                            onClick={closeSaveModal}
                            className="text-gray-500 hover:text-gray-700 transition-colors p-1"
                          >
                            <svg
                              className="w-6 h-6 sm:w-7 sm:h-7"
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
                          <h3 className="text-lg sm:text-xl md:text-2xl font-semibold text-gray-800 absolute left-1/2 transform -translate-x-1/2">
                            Add Item
                          </h3>
                        </div>

                        {/* Modal Content */}
                        <div className="flex-1 overflow-auto p-4 sm:p-5 md:p-6 lg:p-8">
                          {/* Image Preview */}
                          <div className="mb-4 sm:mb-5 md:mb-6 flex justify-center">
                            <img
                              src={segmentedOutput}
                              alt="Preview"
                              className="w-32 h-32 sm:w-40 sm:h-40 md:w-48 md:h-48 lg:w-56 lg:h-56 object-contain rounded-lg border-2 border-gray-200 shadow-sm"
                            />
                          </div>

                          {/* Category Dropdown */}
                          <div className="mb-4 sm:mb-5">
                            <label className="block text-sm sm:text-base font-medium text-gray-700 mb-2">
                              Category
                            </label>
                            <div className="relative">
                              <button
                                onClick={() =>
                                  setCategoryDropdownOpen(!categoryDropdownOpen)
                                }
                                className="w-full px-4 py-2.5 sm:py-3 text-sm sm:text-base text-left border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 flex justify-between items-center bg-white hover:border-gray-400 transition-colors"
                              >
                                <span
                                  className={
                                    selectedSubCategory
                                      ? "text-gray-900"
                                      : "text-gray-400"
                                  }
                                >
                                  {selectedSubCategory || "Select category"}
                                </span>
                                <svg
                                  className={`w-5 h-5 text-gray-400 transition-transform ${categoryDropdownOpen ? "rotate-180" : ""
                                    }`}
                                  fill="none"
                                  viewBox="0 0 24 24"
                                  stroke="currentColor"
                                >
                                  <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    strokeWidth={2}
                                    d="M19 9l-7 7-7-7"
                                  />
                                </svg>
                              </button>

                              {/* Category Dropdown Menu */}
                              {categoryDropdownOpen && (
                                <div className="absolute z-10 w-full mt-1 sm:mt-2 bg-white border border-gray-300 rounded-lg shadow-lg max-h-64 sm:max-h-72 md:max-h-80 overflow-auto">
                                  {CATEGORY_DATA.map((category) => {
                                    const isExpanded =
                                      expandedCategories.includes(
                                        category.name
                                      );
                                    return (
                                      <div key={category.name}>
                                        {/* Parent Category - Clickable to expand/collapse */}
                                        <button
                                          onClick={() =>
                                            toggleCategoryExpansion(
                                              category.name
                                            )
                                          }
                                          className="w-full px-4 sm:px-5 py-2 sm:py-2.5 font-semibold text-sm sm:text-base text-gray-700 bg-gray-50 border-b hover:bg-gray-100 transition-colors flex justify-between items-center"
                                        >
                                          <span>{category.name}</span>
                                          <svg
                                            className={`w-5 h-5 text-gray-500 transition-transform ${isExpanded ? "rotate-180" : ""
                                              }`}
                                            fill="none"
                                            viewBox="0 0 24 24"
                                            stroke="currentColor"
                                          >
                                            <path
                                              strokeLinecap="round"
                                              strokeLinejoin="round"
                                              strokeWidth={2}
                                              d="M19 9l-7 7-7-7"
                                            />
                                          </svg>
                                        </button>

                                        {/* Subcategories - Only shown when expanded */}
                                        {isExpanded &&
                                          category.subcategories.map(
                                            (subcategory) => (
                                              <button
                                                key={subcategory}
                                                onClick={() =>
                                                  handleCategorySelect(
                                                    category.name,
                                                    subcategory
                                                  )
                                                }
                                                className={`w-full px-6 sm:px-7 py-2 sm:py-2.5 text-sm sm:text-base text-left hover:bg-gray-100 transition-colors ${selectedSubCategory ===
                                                  subcategory
                                                  ? "bg-blue-50 text-blue-600 font-medium"
                                                  : "text-gray-700"
                                                  }`}
                                              >
                                                {subcategory}
                                              </button>
                                            )
                                          )}
                                      </div>
                                    );
                                  })}
                                </div>
                              )}
                            </div>
                          </div>

                          {/* Size Dropdown */}
                          <div className="mb-4 sm:mb-5">
                            <label className="block text-sm sm:text-base font-medium text-gray-700 mb-2">
                              Size
                            </label>
                            <div className="relative">
                              <button
                                onClick={() =>
                                  setSizeDropdownOpen(!sizeDropdownOpen)
                                }
                                className="w-full px-4 py-2.5 sm:py-3 text-sm sm:text-base text-left border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 flex justify-between items-center bg-white hover:border-gray-400 transition-colors"
                              >
                                <span
                                  className={
                                    selectedSize
                                      ? "text-gray-900"
                                      : "text-gray-400"
                                  }
                                >
                                  {selectedSize || "Select size"}
                                </span>
                                <svg
                                  className={`w-5 h-5 sm:w-6 sm:h-6 text-gray-400 transition-transform ${sizeDropdownOpen ? "rotate-180" : ""
                                    }`}
                                  fill="none"
                                  viewBox="0 0 24 24"
                                  stroke="currentColor"
                                >
                                  <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    strokeWidth={2}
                                    d="M19 9l-7 7-7-7"
                                  />
                                </svg>
                              </button>

                              {/* Size Dropdown Menu */}
                              {sizeDropdownOpen && (
                                <div className="absolute z-10 w-full mt-1 sm:mt-2 bg-white border border-gray-300 rounded-lg shadow-lg max-h-48 sm:max-h-56 md:max-h-64 overflow-auto">
                                  {SIZE_DATA.map((size) => (
                                    <button
                                      key={size}
                                      onClick={() => handleSizeSelect(size)}
                                      className={`w-full px-4 sm:px-5 py-2 sm:py-2.5 text-sm sm:text-base text-left hover:bg-gray-100 transition-colors ${selectedSize === size
                                        ? "bg-blue-50 text-blue-600 font-medium"
                                        : "text-gray-700"
                                        }`}
                                    >
                                      {size}
                                    </button>
                                  ))}
                                </div>
                              )}
                            </div>
                          </div>

                          {/* Color Dropdown with Multi-Select */}
                          <div className="mb-4 sm:mb-5">
                            <label className="block text-sm sm:text-base font-medium text-gray-700 mb-2">
                              Colors (Optional)
                            </label>

                            {/* Selected Colors Tags */}
                            {selectedColors.length > 0 && (
                              <div className="flex flex-wrap gap-2 mb-2">
                                {selectedColors.map((color) => (
                                  <span
                                    key={color}
                                    className="inline-flex items-center gap-1 px-3 py-1 bg-blue-100 text-blue-800 text-sm rounded-full"
                                  >
                                    {color}
                                    <button
                                      onClick={() => removeColor(color)}
                                      className="hover:bg-blue-200 rounded-full p-0.5"
                                    >
                                      <X size={14} />
                                    </button>
                                  </span>
                                ))}
                              </div>
                            )}

                            <div className="relative">
                              <button
                                onClick={() =>
                                  setColorDropdownOpen(!colorDropdownOpen)
                                }
                                className="w-full px-4 py-2.5 sm:py-3 text-sm sm:text-base text-left border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 flex justify-between items-center bg-white hover:border-gray-400 transition-colors"
                              >
                                <span className="text-gray-900">
                                  {selectedColors.length > 0
                                    ? `${selectedColors.length} color(s) selected`
                                    : "Select colors"}
                                </span>
                                <svg
                                  className={`w-5 h-5 sm:w-6 sm:h-6 text-gray-400 transition-transform ${colorDropdownOpen ? "rotate-180" : ""
                                    }`}
                                  fill="none"
                                  viewBox="0 0 24 24"
                                  stroke="currentColor"
                                >
                                  <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    strokeWidth={2}
                                    d="M19 9l-7 7-7-7"
                                  />
                                </svg>
                              </button>

                              {/* Color Dropdown Menu */}
                              {colorDropdownOpen && (
                                <div className="absolute z-10 w-full mt-1 sm:mt-2 bg-white border border-gray-300 rounded-lg shadow-lg max-h-48 sm:max-h-56 md:max-h-64 overflow-auto">
                                  {COLOR_DATA.map((color) => (
                                    <button
                                      key={color}
                                      onClick={() =>
                                        toggleColorSelection(color)
                                      }
                                      className={`w-full px-4 sm:px-5 py-2 sm:py-2.5 text-sm sm:text-base text-left hover:bg-gray-100 transition-colors flex items-center justify-between ${selectedColors.includes(color)
                                        ? "bg-blue-50 text-blue-600 font-medium"
                                        : "text-gray-700"
                                        }`}
                                    >
                                      <span>{color}</span>
                                      {selectedColors.includes(color) && (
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
                                      )}
                                    </button>
                                  ))}
                                </div>
                              )}
                            </div>
                          </div>

                          {/* Season Dropdown with Multi-Select */}
                          <div className="mb-4 sm:mb-5">
                            <label className="block text-sm sm:text-base font-medium text-gray-700 mb-2">
                              Seasons (Optional)
                            </label>

                            {/* Selected Seasons Tags */}
                            {selectedSeasons.length > 0 && (
                              <div className="flex flex-wrap gap-2 mb-2">
                                {selectedSeasons.map((season) => (
                                  <span
                                    key={season}
                                    className="inline-flex items-center gap-1 px-3 py-1 bg-green-100 text-green-800 text-sm rounded-full"
                                  >
                                    {season}
                                    <button
                                      onClick={() => removeSeason(season)}
                                      className="hover:bg-green-200 rounded-full p-0.5"
                                    >
                                      <X size={14} />
                                    </button>
                                  </span>
                                ))}
                              </div>
                            )}

                            <div className="relative">
                              <button
                                onClick={() =>
                                  setSeasonDropdownOpen(!seasonDropdownOpen)
                                }
                                className="w-full px-4 py-2.5 sm:py-3 text-sm sm:text-base text-left border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 flex justify-between items-center bg-white hover:border-gray-400 transition-colors"
                              >
                                <span className="text-gray-900">
                                  {selectedSeasons.length > 0
                                    ? `${selectedSeasons.length} season(s) selected`
                                    : "Select seasons"}
                                </span>
                                <svg
                                  className={`w-5 h-5 sm:w-6 sm:h-6 text-gray-400 transition-transform ${seasonDropdownOpen ? "rotate-180" : ""
                                    }`}
                                  fill="none"
                                  viewBox="0 0 24 24"
                                  stroke="currentColor"
                                >
                                  <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    strokeWidth={2}
                                    d="M19 9l-7 7-7-7"
                                  />
                                </svg>
                              </button>

                              {/* Season Dropdown Menu */}
                              {seasonDropdownOpen && (
                                <div className="absolute z-10 w-full mt-1 sm:mt-2 bg-white border border-gray-300 rounded-lg shadow-lg max-h-48 sm:max-h-56 md:max-h-64 overflow-auto">
                                  {SEASON_DATA.map((season) => (
                                    <button
                                      key={season}
                                      onClick={() =>
                                        toggleSeasonSelection(season)
                                      }
                                      className={`w-full px-4 sm:px-5 py-2 sm:py-2.5 text-sm sm:text-base text-left hover:bg-gray-100 transition-colors flex items-center justify-between ${selectedSeasons.includes(season)
                                        ? "bg-green-50 text-green-600 font-medium"
                                        : "text-gray-700"
                                        }`}
                                    >
                                      <span>{season}</span>
                                      {selectedSeasons.includes(season) && (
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
                                      )}
                                    </button>
                                  ))}
                                </div>
                              )}
                            </div>
                          </div>
                        </div>

                        {/* Modal Footer - Apply Button */}
                        <div className="p-4 sm:p-5 md:p-6 border-t">
                          <button
                            onClick={handleSaveToWardrobe}
                            disabled={
                              isSaving ||
                              !selectedCategory ||
                              !selectedSubCategory ||
                              !selectedSize
                            }
                            className="w-full py-3 sm:py-3.5 md:py-4 text-base sm:text-lg font-semibold bg-lime-400 text-black rounded-lg hover:bg-lime-500 active:bg-lime-600 transition-colors disabled:bg-gray-300 disabled:cursor-not-allowed shadow-md hover:shadow-lg flex items-center justify-center gap-2"
                          >
                            {isSaving ? (
                              <>
                                <svg
                                  className="animate-spin h-5 w-5 sm:h-6 sm:w-6"
                                  xmlns="http://www.w3.org/2000/svg"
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
                                  ></path>
                                </svg>
                                <span>Saving...</span>
                              </>
                            ) : (
                              "Apply"
                            )}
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
  );
};

export default WebcamDemo;
