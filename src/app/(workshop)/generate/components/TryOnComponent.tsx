"use client";

import { useState } from "react";
import { Upload, Sparkles, RotateCcw, Settings, Save, Share2, X } from "lucide-react";
import { useAuth } from "../../../contexts/AuthContext";
import { API } from "../../../lib/api";
import { Board } from "../../../types/board";

export default function TryOnComponent() {
  // const { user, isAuthenticated } = useAuth();
  const { user } = useAuth();
  const isAuthenticated = true; // TEMPORARILY HARDCODED FOR TESTING - bypasses login requirement
  const [result, setResult] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [model, setModel] = useState<string | null>(null);
  const [garment, setGarment] = useState<string | null>(null);
  const [background, setBackground] = useState<string | null>(null); // New background input

  // API Selection - now includes all 3 APIs
  const [selectedAPI, setSelectedAPI] = useState<
    "FASHN_TRY_ON" | "GEMINI_TRY_ON" | "GEMINI_TRY_ON_BG"
  >("FASHN_TRY_ON");

  const [activeTab, setActiveTab] = useState<
    "auto" | "top" | "bottom" | "full-body"
  >("auto");
  const [advancedExpanded, setAdvancedExpanded] = useState(false);
  const [showConfirmModal, setShowConfirmModal] = useState(false);

  // Store processed images for result display
  const [processedModel, setProcessedModel] = useState<string | null>(null);
  const [processedGarment, setProcessedGarment] = useState<string | null>(null);
  const [processedBackground, setProcessedBackground] = useState<string | null>(
    null
  ); // New processed background

  // Zoom functionality
  const [zoomedImage, setZoomedImage] = useState<string | null>(null);

  // Performance mode selection (only for FASHN_TRY_ON)
  const [selectedMode, setSelectedMode] = useState<
    "performance" | "balanced" | "quality"
  >("balanced");

  // Save to board functionality
  const [showSaveBoardModal, setShowSaveBoardModal] = useState(false);
  const [userBoards, setUserBoards] = useState<Board[]>([]);
  const [loadingBoards, setLoadingBoards] = useState(false);
  const [savingToBoard, setSavingToBoard] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  // Share functionality
  const [showShareModal, setShowShareModal] = useState(false);

  // API mode toggle (true = real API, false = dummy API)
  const [useRealAPI, setUseRealAPI] = useState(false);

  // Debug state for tracking execution flow
  const [debugLogs, setDebugLogs] = useState<string[]>([]);
  const [executionStep, setExecutionStep] = useState<string>("");

  // Helper function to add debug logs
  const addDebugLog = (message: string) => {
    const timestamp = new Date().toLocaleTimeString();
    const logMessage = `[${timestamp}] ${message}`;
    console.log("🔍", logMessage);
    setDebugLogs((prev) => [...prev.slice(-9), logMessage]); // Keep last 10 logs
  };

  // Helper function to set execution step
  const setStep = (step: string) => {
    setExecutionStep(step);
    addDebugLog(`STEP: ${step}`);
  };

  // Fetch user's boards
  const fetchUserBoards = async () => {
    if (!user?.id) {
      setSaveError("User not found. Please log in again.");
      return;
    }

    setLoadingBoards(true);
    setSaveError(null);

    try {
      const accessToken = localStorage.getItem("accessToken");
      if (!accessToken) {
        throw new Error("Please log in again.");
      }

      const response = await fetch(
        API.ENDPOINTS.BOARD.GET_USER_BOARDS(user.id),
        {
          method: "GET",
          headers: {
            Authorization: `Bearer ${accessToken}`,
            "Content-Type": "application/json",
          },
        }
      );

      if (!response.ok) {
        throw new Error(`Failed to fetch boards: ${response.statusText}`);
      }

      const data = await response.json();
      // Handle the new API response structure with boards and historyBoard
      const boards: Board[] = data.boards || [];
      setUserBoards(boards);
    } catch (err) {
      const errorMessage =
        err instanceof Error ? err.message : "Failed to load boards";
      setSaveError(errorMessage);
      console.error("Failed to fetch boards:", err);
    } finally {
      setLoadingBoards(false);
    }
  };

  // Save image to selected board
  const handleSaveToBoard = async (boardId: number) => {
    if (!result) return;

    setSavingToBoard(true);
    setSaveError(null);

    try {
      const accessToken = localStorage.getItem("accessToken");
      if (!accessToken) {
        throw new Error("Please log in again.");
      }

      let blob: Blob;

      // Handle different image formats
      if (result.startsWith("http://") || result.startsWith("https://")) {
        // FASHN API returns HTTP URL - fetch the image first
        console.log("📥 Fetching image from URL:", result);
        const imageResponse = await fetch(result);
        if (!imageResponse.ok) {
          throw new Error("Failed to fetch image from URL");
        }
        blob = await imageResponse.blob();
        console.log("✅ Image fetched successfully, size:", blob.size);
      } else {
        // Gemini APIs return base64 - convert to Blob
        console.log("🔄 Converting base64 to blob");
        const base64Data = result.startsWith("data:image/")
          ? result.split(",")[1]
          : result;

        const byteCharacters = atob(base64Data);
        const byteNumbers = new Array(byteCharacters.length);
        for (let i = 0; i < byteCharacters.length; i++) {
          byteNumbers[i] = byteCharacters.charCodeAt(i);
        }
        const byteArray = new Uint8Array(byteNumbers);
        blob = new Blob([byteArray], { type: "image/png" });
        console.log("✅ Base64 converted successfully, size:", blob.size);
      }

      // Create a File object from the Blob
      const file = new File([blob], "generated-image.png", {
        type: blob.type || "image/png",
      });

      // Create FormData and append the file
      const formData = new FormData();
      formData.append("file", file);

      console.log("📤 Uploading to board:", boardId);
      const response = await fetch(
        API.ENDPOINTS.BOARD.SAVE_IMAGE_TO_BOARD(boardId),
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${accessToken}`,
            // Don't set Content-Type - browser will set it automatically with boundary for FormData
          },
          body: formData,
        }
      );

      if (!response.ok) {
        const errorText = await response.text();
        console.error("❌ Upload failed:", errorText);
        throw new Error(`Failed to save image: ${response.statusText}`);
      }

      console.log("✅ Image saved to board successfully!");
      // Success - close modal and show success message
      setShowSaveBoardModal(false);
      alert("✅ Image saved to board successfully!");
    } catch (err) {
      const errorMessage =
        err instanceof Error ? err.message : "Failed to save image";
      setSaveError(errorMessage);
      console.error("Failed to save image to board:", err);
    } finally {
      setSavingToBoard(false);
    }
  };

  // Open save modal and fetch boards
  const handleOpenSaveModal = () => {
    setShowSaveBoardModal(true);
    fetchUserBoards();
  };

  // Test backend connectivity
  const testBackendConnection = async () => {
    try {
      const response = await fetch(API.ENDPOINTS.WORKSHOP.HEALTH_CHECK, {
        method: "GET",
      });
      console.log("Backend connectivity test:", response.status);
      return response.ok;
    } catch (err) {
      console.log("Backend connectivity test failed:", err);
      return false;
    }
  };

  const handleUpload = (
    e: React.ChangeEvent<HTMLInputElement>,
    type: "model" | "garment" | "background"
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;

    console.log("File selected:", file.name, file.type, file.size);

    // Validate file type
    if (!file.type.startsWith("image/")) {
      alert("Please select a valid image file");
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      const result = event.target?.result;
      console.log(
        "FileReader result:",
        result ? result.toString().substring(0, 50) + "..." : "null"
      );

      if (result && typeof result === "string") {
        console.log("Setting image for:", type);
        if (type === "model") setModel(result);
        if (type === "garment") setGarment(result);
        if (type === "background") setBackground(result);
      } else {
        console.error("FileReader result is not a string:", typeof result);
      }
    };
    reader.onerror = (error) => {
      console.error("FileReader error:", error);
      alert("Error reading file");
    };
    reader.readAsDataURL(file);
  };

  const handleTryOn = async () => {
    // Check authentication first
    if (!isAuthenticated) {
      setError("Please log in to use the Try-On feature");
      return;
    }

    // Check if required images are uploaded based on selected API
    if (!model || !garment) {
      setError("Please upload both model and garment images");
      return;
    }

    // Additional validation for background image when using GEMINI_TRY_ON_BG
    if (selectedAPI === "GEMINI_TRY_ON_BG" && !background) {
      setError("Please upload a background image for the selected API");
      return;
    }

    // Show confirmation modal
    setShowConfirmModal(true);
  };

  const handleConfirmTryOn = async () => {
    setStep("Starting handleConfirmTryOn");
    addDebugLog(`useRealAPI: ${useRealAPI}`);
    addDebugLog(`model: ${model ? "exists" : "null"}`);
    addDebugLog(`garment: ${garment ? "exists" : "null"}`);
    addDebugLog(`garmentType (activeTab): ${activeTab}`);
    addDebugLog(`selectedMode: ${selectedMode}`);

    setShowConfirmModal(false);
    setLoading(true);
    setError(null);
    setResult(null);

    try {
      setStep("Getting access token");
      // Get access token from localStorage
      const accessToken = localStorage.getItem("accessToken");
      addDebugLog(
        `Access token: ${
          accessToken
            ? `Found (${accessToken.substring(0, 20)}...)`
            : "Not found"
        }`
      );

      if (!accessToken) {
        addDebugLog("ERROR: No access token found");
        throw new Error("Please log in again.");
      }

      if (useRealAPI) {
        setStep("Using REAL API");
        addDebugLog("Entering Real API mode");

        // Validate images exist before processing
        if (!model) {
          addDebugLog("ERROR: Model image is missing");
          throw new Error("Model image is required");
        }
        if (!garment) {
          addDebugLog("ERROR: Garment image is missing");
          throw new Error("Garment image is required");
        }
        if (selectedAPI === "GEMINI_TRY_ON_BG" && !background) {
          addDebugLog(
            "ERROR: Background image is missing for GEMINI_TRY_ON_BG"
          );
          throw new Error("Background image is required for this API");
        }
        addDebugLog("Image validation passed");

        setStep("Converting images to base64");

        // FASHN API requires full data URL format: data:image/jpg;base64,<BASE64>
        const processBase64Image = (imageData: string, imageName: string) => {
          addDebugLog(`Processing ${imageName} image for FASHN API...`);

          if (!imageData || typeof imageData !== "string") {
            throw new Error(`${imageName} image data is invalid`);
          }

          // Check if it's already a data URL (preferred format for FASHN)
          if (imageData.startsWith("data:image/")) {
            addDebugLog(
              `${imageName} already has data URL prefix - perfect for FASHN API`
            );
            addDebugLog(
              `${imageName} full data URL length: ${imageData.length} chars`
            );
            return imageData; // Return full data URL as required by FASHN
          } else if (
            imageData.startsWith("/9j/") ||
            imageData.startsWith("iVBORw0KGgo") ||
            imageData.startsWith("UklGR")
          ) {
            // Raw base64 - need to add data URL prefix for FASHN
            addDebugLog(
              `${imageName} is raw base64, adding data URL prefix for FASHN API...`
            );
            let mimeType = "image/jpeg"; // Default to JPEG
            if (imageData.startsWith("iVBORw0KGgo")) {
              mimeType = "image/png";
            } else if (imageData.startsWith("UklGR")) {
              mimeType = "image/webp";
            }
            const fullDataUrl = `data:${mimeType};base64,${imageData}`;
            addDebugLog(
              `${imageName} converted to data URL: ${fullDataUrl.length} chars (mime: ${mimeType})`
            );
            return fullDataUrl;
          } else {
            throw new Error(
              `${imageName} is not a valid image format (not data URL or base64)`
            );
          }
        };

        const modelDataUrl = processBase64Image(model, "Model");
        const garmentDataUrl = processBase64Image(garment, "Garment");
        const backgroundDataUrl =
          selectedAPI === "GEMINI_TRY_ON_BG" && background
            ? processBase64Image(background, "Background")
            : null;

        // Validate data URL format for FASHN API
        const validateDataUrl = (dataUrl: string, imageName: string) => {
          const parts = dataUrl.split(",");
          if (parts.length !== 2) {
            throw new Error(
              `${imageName} data URL is malformed - should have format: data:image/type;base64,data`
            );
          }
          const [header, base64Data] = parts;
          if (!header.startsWith("data:image/") || !header.includes("base64")) {
            throw new Error(
              `${imageName} data URL header is invalid - should be: data:image/type;base64`
            );
          }
          try {
            atob(base64Data); // Validate base64 data
            addDebugLog(
              `${imageName} data URL validation: ✅ Valid for FASHN API`
            );
          } catch (e) {
            addDebugLog(
              `${imageName} data URL validation: ❌ Invalid base64 - ${e}`
            );
            throw new Error(`${imageName} contains invalid base64 data`);
          }
        };

        validateDataUrl(modelDataUrl, "Model");
        validateDataUrl(garmentDataUrl, "Garment");
        if (selectedAPI === "GEMINI_TRY_ON_BG" && backgroundDataUrl) {
          validateDataUrl(backgroundDataUrl, "Background");
        }

        addDebugLog(`📸 Final data URLs ready for ${selectedAPI}:`);
        addDebugLog(
          `📸 Model: ${modelDataUrl.substring(0, 50)}... (${
            modelDataUrl.length
          } chars)`
        );
        addDebugLog(
          `📸 Garment: ${garmentDataUrl.substring(0, 50)}... (${
            garmentDataUrl.length
          } chars)`
        );
        if (backgroundDataUrl) {
          addDebugLog(
            `📸 Background: ${backgroundDataUrl.substring(0, 50)}... (${
              backgroundDataUrl.length
            } chars)`
          );
        }
        addDebugLog(`🏷️ Garment type: ${activeTab}`);
        addDebugLog(`🤖 Selected API: ${selectedAPI}`);

        setStep("Preparing API request");

        let requestPayload;
        let apiEndpoint;

        // Configure API request based on selected API
        switch (selectedAPI) {
          case "FASHN_TRY_ON":
            addDebugLog("🔄 Using FASHN_TRY_ON API format");
            requestPayload = {
              ModelBase64: modelDataUrl,
              GarmentBase64: garmentDataUrl,
              Mode: selectedMode, // Only FASHN_TRY_ON has mode options
              GarmentType: activeTab,
            };
            apiEndpoint = API.ENDPOINTS.WORKSHOP.FASHN_TRY_ON;
            break;

          case "GEMINI_TRY_ON":
            addDebugLog("🔄 Using GEMINI_TRY_ON API format");
            requestPayload = {
              Images: [modelDataUrl, garmentDataUrl], // Backend expects "Images" property with base64 data URLs
            };
            apiEndpoint = API.ENDPOINTS.WORKSHOP.GEMINI_TRY_ON;
            break;

          case "GEMINI_TRY_ON_BG":
            addDebugLog("🔄 Using GEMINI_TRY_ON_BG API format with background");
            requestPayload = {
              Images: [modelDataUrl, garmentDataUrl, backgroundDataUrl!], // 3 images: model -> garment -> background
            };
            apiEndpoint = API.ENDPOINTS.WORKSHOP.GEMINI_TRY_ON_BG;
            break;

          default:
            throw new Error(`Unsupported API: ${selectedAPI}`);
        }

        addDebugLog(`🌐 API Endpoint: ${apiEndpoint}`);
        addDebugLog(
          `📦 Payload keys: ${Object.keys(requestPayload).join(", ")}`
        );

        // Log payload details based on API type
        if (selectedAPI === "FASHN_TRY_ON") {
          addDebugLog(`📦 Mode: ${selectedMode}, GarmentType: ${activeTab}`);
          addDebugLog(
            `📦 Model & Garment images sent as separate base64 fields`
          );
        } else {
          // GEMINI APIs use Images array
          addDebugLog(
            `📦 Images array length: ${(requestPayload as any).Images.length}`
          );
          addDebugLog(`📦 Backend TryOnRequest format: { Images: base64[] }`);
          if (selectedAPI === "GEMINI_TRY_ON") {
            addDebugLog(`📦 Order: [Model, Garment]`);
          } else {
            addDebugLog(`📦 Order: [Model, Garment, Background]`);
          }
        }
        addDebugLog(
          `🔐 Authorization: Bearer ${accessToken.substring(0, 20)}...`
        );

        setStep("Sending API request");

        const response = await fetch(apiEndpoint, {
          method: "POST",
          headers: {
            Authorization: `Bearer ${accessToken}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify(requestPayload),
        });

        setStep(`Received response (${response.status})`);
        addDebugLog(
          `Response status: ${response.status} ${response.statusText}`
        );
        addDebugLog(
          `Response headers: ${JSON.stringify(
            Object.fromEntries(response.headers.entries())
          )}`
        );

        if (!response.ok) {
          if (response.status === 401) {
            throw new Error("Your session has expired. Please log in again.");
          } else if (response.status === 403) {
            throw new Error("You don't have permission to use this feature.");
          } else {
            const errorText = await response.text();
            throw new Error(
              errorText || `Request failed with status ${response.status}`
            );
          }
        }

        setStep("Processing response data");
        const data = await response.json();
        addDebugLog(`Response data keys: ${Object.keys(data).join(", ")}`);
        addDebugLog(
          `Response data: ${JSON.stringify(data, null, 2).substring(0, 200)}...`
        );

        // Check for both imageUrl (FASHN API) and imageBase64 (Gemini APIs)
        const imageData = data.imageUrl || data.imageBase64;

        if (imageData) {
          // Store the processed images for result display before clearing
          setProcessedModel(model);
          setProcessedGarment(garment);
          if (selectedAPI === "GEMINI_TRY_ON_BG" && background) {
            setProcessedBackground(background);
          }

          // Set the result from real API - handle different response formats
          // FASHN API returns imageUrl, Gemini APIs return imageBase64
          let resultImage: string;

          if (imageData.startsWith("data:")) {
            // Already a complete data URL
            resultImage = imageData;
            addDebugLog("Image data is already a complete data URL");
          } else if (imageData.startsWith("http")) {
            // HTTP/HTTPS URL
            resultImage = imageData;
            addDebugLog("Image data is an HTTP URL");
          } else {
            // Raw base64 - add data URL prefix
            resultImage = `data:image/png;base64,${imageData}`;
            addDebugLog("Image data is raw base64, adding data URL prefix");
          }

          setResult(resultImage);

          // Clear the uploaded images after successful processing
          setModel(null);
          setGarment(null);
          if (background) setBackground(null);
          setError(null);

          addDebugLog("Real API processing completed successfully");
          console.log("Real API processing completed successfully");
        } else {
          addDebugLog(
            `ERROR: No image data found in response. Available keys: ${Object.keys(
              data
            ).join(", ")}`
          );
          throw new Error(
            data.error ||
              data.message ||
              "Try-on processing failed - no image data returned"
          );
        }
      } else {
        setStep("Using DUMMY API");
        addDebugLog("Entering Dummy API mode for testing");

        // Validate images exist before processing (same as real API)
        if (!model) {
          addDebugLog("ERROR: Model image is missing (dummy mode)");
          throw new Error("Model image is required");
        }
        if (!garment) {
          addDebugLog("ERROR: Garment image is missing (dummy mode)");
          throw new Error("Garment image is required");
        }
        addDebugLog("Image validation passed (dummy mode)");

        setStep("Simulating API processing (3s delay)");
        // Simulate API call delay for dummy mode
        await new Promise((resolve) => setTimeout(resolve, 3000));

        setStep("Loading dummy result image");
        addDebugLog("Loading output_0.png from public folder");

        // Load the actual image from public folder
        const dummyResultBase64 = await new Promise<string>(
          (resolve, reject) => {
            const img = new Image();
            img.crossOrigin = "anonymous";
            img.onload = () => {
              // Create canvas to convert image to base64
              const canvas = document.createElement("canvas");
              canvas.width = img.width;
              canvas.height = img.height;
              const ctx = canvas.getContext("2d");
              ctx!.drawImage(img, 0, 0);

              // Get base64 without data URL prefix
              const base64 = canvas
                .toDataURL("image/png")
                .replace(/^data:image\/png;base64,/, "");

              addDebugLog(
                `Dummy image loaded successfully: ${img.width}x${img.height}`
              );
              resolve(base64);
            };
            img.onerror = () => {
              addDebugLog("ERROR: Failed to load output_0.png");
              reject(new Error("Failed to load dummy image"));
            };
            img.src = "/output_0.png";
          }
        );

        // Store the processed images for result display before clearing
        setProcessedModel(model);
        setProcessedGarment(garment);
        if (selectedAPI === "GEMINI_TRY_ON_BG" && background) {
          setProcessedBackground(background);
        }

        // Set the dummy result
        setResult(`data:image/png;base64,${dummyResultBase64}`);

        // Clear the uploaded images after successful processing
        setModel(null);
        setGarment(null);
        if (selectedAPI === "GEMINI_TRY_ON_BG") {
          setBackground(null);
        }
        setError(null);

        console.log(`Dummy ${selectedAPI} processing completed`);
      }
    } catch (err: any) {
      console.error("🚨 Try-on error occurred:");
      console.error("🚨 Error type:", typeof err);
      console.error("🚨 Error name:", err.name);
      console.error("🚨 Error message:", err.message);
      console.error("🚨 Error stack:", err.stack);
      console.error("🚨 Full error object:", err);

      // Log network-specific errors
      if (err.name === "TypeError" && err.message === "Failed to fetch") {
        console.error("🚨 NETWORK ERROR: This is a fetch() failure - likely:");
        console.error("   - Backend server stopped/crashed");
        console.error("   - Endpoint doesn't exist: /api/Workshop/fashnTryOn");
        console.error("   - CORS issue (but login works, so unlikely)");
        console.error("   - Request too large (base64 images might be huge)");
        console.error("   - Backend timeout");
      }

      // Provide more specific error messages for common issues
      if (err.name === "TypeError") {
        if (err.message === "Failed to fetch") {
          setError(
            `🔴 Backend Server Connection Failed\n\n` +
              `Cannot reach: http://localhost:7016/api/Workshop/fashnTryOn\n\n` +
              `✅ Quick Fixes:\n` +
              `1. Start your backend server on port 7016\n` +
              `2. Check if the server is running: open http://localhost:7016 in browser\n` +
              `3. Configure CORS in your backend to allow frontend requests\n` +
              `4. Check Windows Firewall/Antivirus blocking port 7016\n\n` +
              `💡 For now, switch to "Dummy API" mode to test the UI`
          );
        } else if (err.message.includes("Cannot read properties")) {
          setError(
            `❌ Data validation error: ${err.message}\n\nThis usually means some required data is missing or null.`
          );
        } else {
          setError(
            `❌ TypeError: ${err.message}\n\nCheck console for more details.`
          );
        }
      } else if (err.name === "AbortError") {
        setError("⏱️ Request timed out. Server may be overloaded.");
      } else {
        setError(
          err.message || "Something went wrong during try-on processing"
        );
      }
    } finally {
      setLoading(false);
    }
  };

  const resetImages = () => {
    if (loading) return; // Prevent resetting during processing
    setModel(null);
    setGarment(null);
    setBackground(null);
    setResult(null);
    setError(null);
    // Clear processed images for result display
    setProcessedModel(null);
    setProcessedGarment(null);
    setProcessedBackground(null);
    // Clear zoom state
    setZoomedImage(null);
    // Reset performance mode to balanced
    setSelectedMode("balanced");
  };

  const DropZone = ({
    title,
    image,
    onUpload,
    type,
  }: {
    title: string;
    image: string | null;
    onUpload: (e: React.ChangeEvent<HTMLInputElement>) => void;
    type: "model" | "garment" | "background";
  }) => (
    <div className="relative">
      <input
        type="file"
        id={`file-${type}`}
        className="hidden"
        accept="image/*"
        onChange={loading ? undefined : onUpload}
        disabled={loading}
      />
      <label
        htmlFor={`file-${type}`}
        className={`group block w-full h-80 border-2 border-dashed border-gray-300 rounded-lg transition-all ${
          loading
            ? "cursor-not-allowed opacity-50"
            : "cursor-pointer hover:border-gray-400"
        }`}
      >
        <div className="h-full flex flex-col items-center justify-center p-6">
          {image ? (
            <div className="relative w-full h-full flex items-center justify-center">
              <img
                src={image}
                alt={title}
                className="max-w-full max-h-full object-contain rounded-lg"
                style={{
                  display: "block",
                  maxWidth: "100%",
                  maxHeight: "100%",
                  width: "auto",
                  height: "auto",
                }}
                onError={(e) => {
                  console.error("Image load error for", type, ":", e);
                  console.error("Image src:", image);
                }}
                onLoad={(e) => {
                  console.log("Image loaded successfully for:", type);
                  console.log(
                    "Image dimensions:",
                    (e.target as HTMLImageElement).naturalWidth,
                    "x",
                    (e.target as HTMLImageElement).naturalHeight
                  );
                }}
              />
              {/* Reset button */}
              {!loading && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    if (type === "model") setModel(null);
                    if (type === "garment") setGarment(null);
                    if (type === "background") setBackground(null);
                  }}
                  className="absolute top-2 right-2 bg-red-500 hover:bg-red-600 text-white rounded-full p-1 opacity-75 hover:opacity-100 transition-opacity"
                >
                  <RotateCcw size={16} />
                </button>
              )}
            </div>
          ) : (
            <>
              <Upload className="w-10 h-10 text-gray-400 mb-4" />
              <h3 className="text-lg font-semibold text-gray-700 mb-2">
                {title}
              </h3>
              <p className="text-gray-500 text-center text-sm">
                {loading ? (
                  <>Processing... Please wait</>
                ) : (
                  <>
                    Click to upload or drag and drop
                    <br />
                    PNG, JPG up to 10MB
                  </>
                )}
              </p>
            </>
          )}
        </div>
      </label>
    </div>
  );

  // Confirmation Modal Component
  const ConfirmModal = () => {
    if (!showConfirmModal) return null;

    return (
      <div
        className="fixed inset-0  bg-opacity-20 backdrop-blur-sm flex items-center justify-center z-50"
        onClick={(e) => {
          if (e.target === e.currentTarget) {
            setShowConfirmModal(false);
          }
        }}
      >
        <div className="bg-white rounded-xl p-8 max-w-md w-full mx-4 shadow-2xl">
          <div className="text-center">
            <div className="mb-6">
              <div className="mx-auto w-16 h-16 bg-cyan-100 rounded-full flex items-center justify-center mb-4">
                <Sparkles className="w-8 h-8 text-cyan-600" />
              </div>
              <h3 className="text-xl font-semibold text-gray-900 mb-2">
                Confirm AI Try-On
              </h3>
              <p className="text-gray-600 text-sm">
                Are you sure you want to process this try-on? This action will
                consume AI credits and may take up to 8 seconds to complete.
              </p>
            </div>

            <div className="bg-gray-50 rounded-lg p-4 mb-6">
              <div
                className={`grid gap-4 text-xs ${
                  selectedAPI === "GEMINI_TRY_ON_BG"
                    ? "grid-cols-3"
                    : "grid-cols-2"
                }`}
              >
                <div>
                  <p className="text-gray-500 mb-2">Model Image:</p>
                  <div className="w-full h-20 bg-gray-200 rounded overflow-hidden flex items-center justify-center">
                    {model && (
                      <img
                        src={model}
                        alt="Model preview"
                        className="max-w-full max-h-full object-contain"
                      />
                    )}
                  </div>
                </div>
                <div>
                  <p className="text-gray-500 mb-2">
                    Garment Image ({activeTab}):
                  </p>
                  <div className="w-full h-20 bg-gray-200 rounded overflow-hidden flex items-center justify-center">
                    {garment && (
                      <img
                        src={garment}
                        alt="Garment preview"
                        className="max-w-full max-h-full object-contain"
                      />
                    )}
                  </div>
                </div>
                {selectedAPI === "GEMINI_TRY_ON_BG" && (
                  <div>
                    <p className="text-gray-500 mb-2">Background Image:</p>
                    <div className="w-full h-20 bg-gray-200 rounded overflow-hidden flex items-center justify-center">
                      {background && (
                        <img
                          src={background}
                          alt="Background preview"
                          className="max-w-full max-h-full object-contain"
                        />
                      )}
                    </div>
                  </div>
                )}
              </div>

              <div className="mt-4 pt-4 border-t border-gray-200 text-xs text-gray-600">
                <div>
                  <strong>AI Engine:</strong> {selectedAPI}
                </div>
                <div>
                  <strong>Garment Type:</strong> {activeTab}
                </div>
                {selectedAPI === "FASHN_TRY_ON" && (
                  <div>
                    <strong>Performance Mode:</strong> {selectedMode}
                  </div>
                )}
              </div>
            </div>

            <div className="flex space-x-3">
              <button
                onClick={() => setShowConfirmModal(false)}
                className="flex-1 px-4 py-3 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors font-medium"
              >
                Cancel
              </button>
              <button
                onClick={handleConfirmTryOn}
                className="flex-1 px-4 py-3 bg-cyan-500 text-white rounded-lg hover:bg-cyan-600 transition-colors font-medium flex items-center justify-center space-x-2"
              >
                <Sparkles size={16} />
                <span>Confirm & Run</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  };

  // Image Zoom Modal Component
  const ZoomModal = () => {
    if (!zoomedImage) return null;

    return (
      <div
        className="fixed inset-0 backdrop-blur-sm bg-opacity-80 flex items-center justify-center z-50 p-4"
        onClick={(e) => {
          if (e.target === e.currentTarget) {
            setZoomedImage(null);
          }
        }}
      >
        <div className="relative max-w-full max-h-full">
          <img
            src={zoomedImage}
            alt="Zoomed image"
            className="max-w-full max-h-full object-contain rounded-lg shadow-2xl"
            style={{ maxWidth: "90vw", maxHeight: "90vh" }}
          />

          {/* Close button */}
          <button
            onClick={() => setZoomedImage(null)}
            className="absolute top-4 right-4 bg-black bg-opacity-50 hover:bg-opacity-70 text-white rounded-full p-2 transition-all"
          >
            <svg
              className="w-6 h-6"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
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
    );
  };

  // Save to Board Modal Component
  const SaveToBoardModal = () => {
    if (!showSaveBoardModal) return null;

    return (
      <div
        className="fixed inset-0 backdrop-blur-sm bg-opacity-50 flex items-center justify-center z-50 p-4"
        onClick={(e) => {
          if (e.target === e.currentTarget) {
            setShowSaveBoardModal(false);
          }
        }}
      >
        <div className="bg-white rounded-xl shadow-2xl w-full max-w-md max-h-[80vh] flex flex-col">
          {/* Header */}
          <div className="bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between rounded-t-xl shrink-0">
            <h2 className="text-xl font-semibold text-gray-900">
              Save to Board
            </h2>
            <button
              onClick={() => setShowSaveBoardModal(false)}
              className="p-1 hover:bg-gray-100 rounded-full transition-colors"
              disabled={savingToBoard}
            >
              <svg
                className="w-6 h-6 text-gray-600"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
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

          {/* Content */}
          <div className="overflow-y-auto flex-1 px-6 py-4">
            {saveError && (
              <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg">
                <p className="text-sm text-red-600">{saveError}</p>
              </div>
            )}

            {loadingBoards ? (
              <div className="flex items-center justify-center py-12">
                <div className="animate-spin rounded-full h-8 w-8 border-2 border-cyan-500 border-t-transparent"></div>
              </div>
            ) : userBoards.length === 0 ? (
              <div className="text-center py-12">
                <div className="text-gray-400 mb-4">
                  <svg
                    className="w-16 h-16 mx-auto"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10"
                    />
                  </svg>
                </div>
                <p className="text-gray-600 mb-4">No boards found</p>
                <a
                  href="/wardrobe"
                  className="inline-block px-4 py-2 bg-cyan-500 text-white rounded-lg hover:bg-cyan-600 transition-colors"
                >
                  Create Your First Board
                </a>
              </div>
            ) : (
              <div className="space-y-2">
                <p className="text-sm text-gray-600 mb-4">
                  Select a board to save this generated image:
                </p>
                {userBoards.map((board) => (
                  <button
                    key={board.id}
                    onClick={() => handleSaveToBoard(board.id)}
                    disabled={savingToBoard}
                    className="w-full flex items-center space-x-3 p-3 border border-gray-200 rounded-lg hover:border-cyan-500 hover:bg-cyan-50 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {/* Board Cover */}
                    <div className="w-16 h-16 bg-gray-200 rounded-lg overflow-hidden flex-shrink-0">
                      {board.coverImageUrl ? (
                        <img
                          src={board.coverImageUrl}
                          alt={board.title}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-gray-400">
                          <svg
                            className="w-8 h-8"
                            fill="none"
                            stroke="currentColor"
                            viewBox="0 0 24 24"
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              strokeWidth={2}
                              d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
                            />
                          </svg>
                        </div>
                      )}
                    </div>

                    {/* Board Info */}
                    <div className="flex-1 text-left">
                      <h3 className="font-semibold text-gray-900">
                        {board.title}
                      </h3>
                      {board.description && (
                        <p className="text-xs text-gray-600 line-clamp-1">
                          {board.description}
                        </p>
                      )}
                    </div>

                    {/* Save Icon */}
                    <Save className="w-5 h-5 text-gray-400" />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Footer */}
          <div className="bg-gray-50 border-t border-gray-200 px-6 py-4 rounded-b-xl shrink-0">
            <button
              onClick={() => setShowSaveBoardModal(false)}
              className="w-full px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 transition-colors"
              disabled={savingToBoard}
            >
              {savingToBoard ? "Saving..." : "Cancel"}
            </button>
          </div>
        </div>
      </div>
    );
  };

  // Share Modal Component
  const ShareModal = () => {
    if (!showShareModal || !result) return null;

    // Generate shareable URL with image as query parameter
    const baseUrl = typeof window !== 'undefined' ? window.location.origin : '';
    // Pass the image URL as a query parameter so the share page can use it in metadata
    const sharePageUrl = `${baseUrl}/share?img=${encodeURIComponent(result)}`;
    
    const shareText = "Check out my AI-generated fashion try-on!";
    const hashtags = "AI,Fashion,VirtualTryOn,GuEmLaAI";

    // Social sharing URLs - now using the share page URL with OG metadata
    const facebookUrl = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(sharePageUrl)}&quote=${encodeURIComponent(shareText)}`;
    const twitterUrl = `https://twitter.com/intent/tweet?url=${encodeURIComponent(sharePageUrl)}&text=${encodeURIComponent(shareText)}&hashtags=${hashtags}`;
    const linkedInUrl = `https://www.linkedin.com/shareArticle?mini=true&url=${encodeURIComponent(sharePageUrl)}`;
    const pinterestUrl = `https://pinterest.com/pin/create/button/?url=${encodeURIComponent(sharePageUrl)}&media=${encodeURIComponent(result)}&description=${encodeURIComponent(shareText)}`;

    const socialPlatforms = [
      {
        name: 'Facebook',
        url: facebookUrl,
        color: 'bg-blue-600 hover:bg-blue-700',
        icon: (
          <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 24 24">
            <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/>
          </svg>
        )
      },
      {
        name: 'Twitter',
        url: twitterUrl,
        color: 'bg-sky-500 hover:bg-sky-600',
        icon: (
          <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 24 24">
            <path d="M23.953 4.57a10 10 0 01-2.825.775 4.958 4.958 0 002.163-2.723c-.951.555-2.005.959-3.127 1.184a4.92 4.92 0 00-8.384 4.482C7.69 8.095 4.067 6.13 1.64 3.162a4.822 4.822 0 00-.666 2.475c0 1.71.87 3.213 2.188 4.096a4.904 4.904 0 01-2.228-.616v.06a4.923 4.923 0 003.946 4.827 4.996 4.996 0 01-2.212.085 4.936 4.936 0 004.604 3.417 9.867 9.867 0 01-6.102 2.105c-.39 0-.779-.023-1.17-.067a13.995 13.995 0 007.557 2.209c9.053 0 13.998-7.496 13.998-13.985 0-.21 0-.42-.015-.63A9.935 9.935 0 0024 4.59z"/>
          </svg>
        )
      },
      {
        name: 'LinkedIn',
        url: linkedInUrl,
        color: 'bg-blue-700 hover:bg-blue-800',
        icon: (
          <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 24 24">
            <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z"/>
          </svg>
        )
      },
      {
        name: 'Pinterest',
        url: pinterestUrl,
        color: 'bg-red-600 hover:bg-red-700',
        icon: (
          <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 24 24">
            <path d="M12.017 0C5.396 0 .029 5.367.029 11.987c0 5.079 3.158 9.417 7.618 11.162-.105-.949-.199-2.403.041-3.439.219-.937 1.406-5.957 1.406-5.957s-.359-.72-.359-1.781c0-1.663.967-2.911 2.168-2.911 1.024 0 1.518.769 1.518 1.688 0 1.029-.653 2.567-.992 3.992-.285 1.193.6 2.165 1.775 2.165 2.128 0 3.768-2.245 3.768-5.487 0-2.861-2.063-4.869-5.008-4.869-3.41 0-5.409 2.562-5.409 5.199 0 1.033.394 2.143.889 2.741.099.12.112.225.085.345-.09.375-.293 1.199-.334 1.363-.053.225-.172.271-.401.165-1.495-.69-2.433-2.878-2.433-4.646 0-3.776 2.748-7.252 7.92-7.252 4.158 0 7.392 2.967 7.392 6.923 0 4.135-2.607 7.462-6.233 7.462-1.214 0-2.354-.629-2.758-1.379l-.749 2.848c-.269 1.045-1.004 2.352-1.498 3.146 1.123.345 2.306.535 3.55.535 6.607 0 11.985-5.365 11.985-11.987C23.97 5.39 18.592.026 11.985.026L12.017 0z"/>
          </svg>
        )
      }
    ];

    return (
      <div className="fixed inset-0 flex items-center justify-center z-50 p-4 pointer-events-none">
        <div className="bg-white rounded-2xl max-w-md w-full shadow-2xl pointer-events-auto">
          {/* Header */}
          <div className="bg-gradient-to-r from-green-500 to-cyan-500 text-white px-6 py-4 rounded-t-2xl flex justify-between items-center">
            <h3 className="text-xl font-bold">Share Your Creation</h3>
            <button
              onClick={() => setShowShareModal(false)}
              className="text-white hover:bg-white/20 rounded-full p-1 transition-colors"
            >
              <X size={24} />
            </button>
          </div>

          {/* Content */}
          <div className="p-6">
            <p className="text-gray-600 text-center mb-6">
              Share your AI-generated fashion try-on with your friends and followers!
            </p>

            {/* Social Platform Buttons */}
            <div className="grid grid-cols-2 gap-4 mb-6">
              {socialPlatforms.map((platform) => (
                <a
                  key={platform.name}
                  href={platform.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`${platform.color} text-white px-4 py-3 rounded-lg flex items-center justify-center space-x-2 transition-colors shadow-md hover:shadow-lg`}
                >
                  {platform.icon}
                  <span className="font-semibold">{platform.name}</span>
                </a>
              ))}
            </div>

            {/* Copy Share Link Section */}
            <div className="border-t pt-4 space-y-3">
              <div>
                <p className="text-sm text-gray-600 mb-2">Share this link:</p>
                <div className="flex space-x-2">
                  <input
                    type="text"
                    value={sharePageUrl}
                    readOnly
                    className="flex-1 px-3 py-2 border border-gray-300 rounded-lg text-sm bg-gray-50"
                    onClick={(e) => e.currentTarget.select()}
                  />
                  <button
                    onClick={() => {
                      navigator.clipboard.writeText(sharePageUrl);
                      alert('Share link copied to clipboard!');
                    }}
                    className="px-4 py-2 bg-cyan-500 hover:bg-cyan-600 text-white rounded-lg text-sm font-medium transition-colors"
                  >
                    Copy
                  </button>
                </div>
              </div>
              
              <div>
                <p className="text-sm text-gray-600 mb-2">Or copy image URL directly:</p>
                <div className="flex space-x-2">
                  <input
                    type="text"
                    value={result}
                    readOnly
                    className="flex-1 px-3 py-2 border border-gray-300 rounded-lg text-sm bg-gray-50"
                    onClick={(e) => e.currentTarget.select()}
                  />
                  <button
                    onClick={() => {
                      navigator.clipboard.writeText(result);
                      alert('Image URL copied to clipboard!');
                    }}
                    className="px-4 py-2 bg-gray-200 hover:bg-gray-300 rounded-lg text-sm font-medium transition-colors"
                  >
                    Copy
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  };

  return (
    <>
      <ConfirmModal />
      <ZoomModal />
      <SaveToBoardModal />
      <ShareModal />
      <div className="min-h-screen bg-gray-50 p-8">
        <div className="max-w-6xl mx-auto">
          {/* Enhanced Debug Panel */}
          {/* API Selection Panel */}
          <div className="bg-white rounded-xl border border-gray-200 p-6 shadow-sm mb-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">
              🤖 AI Engine Selection
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
              {[
                {
                  key: "FASHN_TRY_ON",
                  label: "FASHN AI",
                  description: "Advanced mode control",
                  inputs: "Model + Garment",
                  features: "Performance modes",
                },
                {
                  key: "GEMINI_TRY_ON",
                  label: "Gemini Basic",
                  description: "Fast & reliable",
                  inputs: "Model + Garment",
                  features: "Standard quality",
                },
                {
                  key: "GEMINI_TRY_ON_BG",
                  label: "Gemini Background",
                  description: "Custom backgrounds",
                  inputs: "Model + Garment + Background",
                  features: "Scene integration",
                },
              ].map((api) => (
                <button
                  key={api.key}
                  onClick={() => setSelectedAPI(api.key as any)}
                  className={`p-4 rounded-lg border-2 transition-all text-left ${
                    selectedAPI === api.key
                      ? "border-cyan-500 bg-cyan-50 text-cyan-900"
                      : "border-gray-300 hover:border-gray-400 bg-white text-gray-700"
                  }`}
                >
                  <div className="font-semibold mb-1">{api.label}</div>
                  <div className="text-xs text-gray-600 mb-2">
                    {api.description}
                  </div>
                  <div className="text-xs">
                    <div>
                      <strong>Inputs:</strong> {api.inputs}
                    </div>
                    <div>
                      <strong>Features:</strong> {api.features}
                    </div>
                  </div>
                </button>
              ))}
            </div>

            <div className="bg-gray-50 rounded-lg p-3 text-sm">
              <strong>Selected:</strong> {selectedAPI} -{" "}
              {selectedAPI === "FASHN_TRY_ON"
                ? "Supports performance modes (Performance/Balanced/Quality)"
                : selectedAPI === "GEMINI_TRY_ON"
                ? "Standard try-on with 2 images"
                : "Background integration with 3 images"}
            </div>
          </div>

          {/* Line 747 omitted */}
          <div className="bg-yellow-100 border border-yellow-400 rounded-lg p-4 mb-6">
            <div className="flex items-center justify-between mb-3">
              <h4 className="font-bold text-yellow-800">
                🔍 Real-Time Debug Panel
              </h4>
              <button
                onClick={() => setDebugLogs([])}
                className="px-2 py-1 bg-yellow-200 hover:bg-yellow-300 rounded text-xs font-medium"
              >
                Clear Logs
              </button>
            </div>

            {/* Current Execution Step */}
            {executionStep && (
              <div className="mb-3 p-2 bg-yellow-200 rounded">
                <div className="font-semibold text-yellow-900">
                  Current Step:
                </div>
                <div className="text-yellow-800">{executionStep}</div>
              </div>
            )}

            {/* State Information */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs mb-3">
              <div>
                <div className="font-semibold mb-1">Images:</div>
                <div>Model: {model ? "✅ Uploaded" : "❌ Missing"}</div>
                <div>Garment: {garment ? "✅ Uploaded" : "❌ Missing"}</div>
                {selectedAPI === "GEMINI_TRY_ON_BG" && (
                  <div>
                    Background: {background ? "✅ Uploaded" : "❌ Missing"}
                  </div>
                )}
                <div className="mt-1 text-blue-600">
                  <strong>Ready to Process:</strong>{" "}
                  {model &&
                  garment &&
                  (selectedAPI !== "GEMINI_TRY_ON_BG" || background)
                    ? "✅ Yes"
                    : "❌ No"}
                </div>
              </div>
              <div>
                <div className="font-semibold mb-1">Settings:</div>
                <div>
                  AI Engine: <strong>{selectedAPI}</strong>
                </div>
                <div>
                  Garment Type: <strong>{activeTab}</strong>
                </div>
                {selectedAPI === "FASHN_TRY_ON" && (
                  <div>Performance: {selectedMode}</div>
                )}
                <div>API: {useRealAPI ? "🔴 Real" : "🟢 Dummy"}</div>
                <div>Auth: {isAuthenticated ? "✅ Yes" : "❌ No"}</div>
              </div>
            </div>

            {/* Live Debug Logs */}
            <div>
              <div className="font-semibold mb-2">Live Execution Log:</div>
              <div className="bg-black text-green-400 p-2 rounded text-xs font-mono max-h-32 overflow-y-auto">
                {debugLogs.length === 0 ? (
                  <div className="text-gray-500">No execution logs yet...</div>
                ) : (
                  debugLogs.map((log, index) => (
                    <div key={index} className="mb-1">
                      {log}
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Token Info */}
            <div className="mt-3 text-xs">
              <div className="font-semibold">Token Status:</div>
              <div className="break-all">
                {typeof window !== "undefined" &&
                localStorage.getItem("accessToken")
                  ? `✅ ${localStorage
                      .getItem("accessToken")
                      ?.substring(0, 50)}...`
                  : "❌ No token found"}
              </div>
            </div>
          </div>

          {/* API Mode Toggle */}
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
            <div className="flex items-center justify-between">
              <div>
                <h4 className="font-semibold text-blue-900 mb-1">API Mode</h4>
                <p className="text-blue-700 text-sm">
                  {useRealAPI
                    ? "Using Real AI API"
                    : "Using Dummy API for Testing"}
                </p>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  checked={useRealAPI}
                  onChange={(e) => setUseRealAPI(e.target.checked)}
                  className="sr-only peer"
                  disabled={loading}
                />
                <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
                <span className="ml-3 text-sm font-medium text-blue-900">
                  {useRealAPI ? "Real API" : "Dummy API"}
                </span>
              </label>
            </div>
            {useRealAPI && (
              <div className="mt-3 p-3 bg-blue-100 rounded-lg">
                <div className="flex items-start justify-between">
                  <div className="flex items-start space-x-2">
                    <span className="text-blue-600">⚠️</span>
                    <div>
                      <p className="text-blue-800 text-sm font-medium">
                        Real API Mode Active
                      </p>
                      <p className="text-blue-700 text-xs mt-1">
                        This will consume actual AI credits and processing time.
                        Selected mode: <strong>{selectedMode}</strong>
                      </p>
                    </div>
                  </div>
                  <button
                    onClick={async () => {
                      const isConnected = await testBackendConnection();
                      alert(
                        isConnected
                          ? "✅ Backend server is reachable!"
                          : `❌ Cannot connect to backend server on ${API.CONFIG.BASE_URLS.BACKEND}`
                      );
                    }}
                    className="px-3 py-1 bg-blue-200 hover:bg-blue-300 text-blue-800 rounded text-xs font-medium transition-colors"
                  >
                    Test Connection
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Image Upload Section - Dynamic Layout */}
          <div
            className={`grid gap-8 mb-8 ${
              selectedAPI === "GEMINI_TRY_ON_BG"
                ? "grid-cols-1 lg:grid-cols-3"
                : "grid-cols-1 lg:grid-cols-2"
            }`}
          >
            <div className="space-y-6">
              <DropZone
                title="Select Model"
                image={model}
                onUpload={(e) => handleUpload(e, "model")}
                type="model"
              />
            </div>

            <div className="space-y-6">
              <DropZone
                title="Select Garment"
                image={garment}
                onUpload={(e) => handleUpload(e, "garment")}
                type="garment"
              />
              <div className="flex space-x-1 bg-gray-100 p-1 rounded-lg">
                {[
                  { key: "auto", label: "Auto" },
                  { key: "top", label: "Top" },
                  { key: "bottom", label: "Bottom" },
                  { key: "full-body", label: "Full-body" },
                ].map((tab) => (
                  <button
                    key={tab.key}
                    onClick={() => setActiveTab(tab.key as any)}
                    className={`flex-1 py-2 px-4 rounded-md text-sm font-medium transition-all ${
                      activeTab === tab.key
                        ? "bg-white text-gray-900 shadow-sm"
                        : "text-gray-600 hover:text-gray-900"
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
              <div className="text-xs text-gray-600 text-center">
                <span className="font-medium">Selected garment type:</span>{" "}
                {activeTab}
                <br />
                <span className="text-gray-500">
                  This tells the AI what kind of clothing to process
                </span>
              </div>
            </div>

            {/* Background Input - Only for GEMINI_TRY_ON_BG */}
            {selectedAPI === "GEMINI_TRY_ON_BG" && (
              <div className="space-y-6">
                <DropZone
                  title="Select Background"
                  image={background}
                  onUpload={(e) => handleUpload(e, "background")}
                  type="background"
                />
                <div className="text-xs text-gray-600 text-center">
                  <span className="font-medium">Background Scene:</span>
                  <br />
                  <span className="text-gray-500">
                    The AI will place the try-on result in this environment
                  </span>
                </div>
              </div>
            )}
          </div>

          <div className="bg-white rounded-xl border border-gray-200 p-8 shadow-sm">
            {/* Authentication Check */}
            {!isAuthenticated && (
              <div className="mb-6 p-4 bg-blue-50 border border-blue-200 rounded-lg">
                <div className="flex items-center space-x-2 text-blue-800">
                  <span>🔒</span>
                  <div>
                    <h4 className="font-semibold">Login Required</h4>
                    <p className="text-sm text-blue-600">
                      Please log in to access the AI Try-On feature.
                    </p>
                    <a
                      href="/login"
                      className="inline-block mt-2 px-4 py-2 bg-blue-600 text-white rounded-lg text-sm hover:bg-blue-700 transition-colors"
                    >
                      Go to Login
                    </a>
                  </div>
                </div>
              </div>
            )}

            <div className="mb-6">
              <button
                onClick={handleTryOn}
                disabled={
                  !isAuthenticated ||
                  !model ||
                  !garment ||
                  (selectedAPI === "GEMINI_TRY_ON_BG" && !background) ||
                  loading
                }
                className={`w-full py-4 px-6 rounded-lg font-semibold text-lg transition-all ${
                  loading
                    ? "bg-yellow-400 text-yellow-900"
                    : !isAuthenticated
                    ? "bg-gray-300 text-gray-500 cursor-not-allowed"
                    : !model ||
                      !garment ||
                      (selectedAPI === "GEMINI_TRY_ON_BG" && !background)
                    ? "bg-gray-300 text-gray-500 cursor-not-allowed"
                    : "bg-cyan-400 text-white-900 hover:bg-cyan-500"
                }`}
              >
                {loading ? (
                  <div className="flex items-center justify-center space-x-2">
                    <div className="animate-spin rounded-full h-5 w-5 border-2 border-yellow-900 border-t-transparent"></div>
                    <span>Processing (10-20s)...</span>
                  </div>
                ) : !isAuthenticated ? (
                  <div className="flex items-center justify-center space-x-2">
                    <span>🔒</span>
                    <span>Login Required</span>
                  </div>
                ) : (
                  <div className="flex items-center justify-center space-x-2">
                    <span>▶</span>
                    <span>Run (~8s)</span>
                  </div>
                )}
              </button>
            </div>

            {/* Performance Mode Selection - Only for FASHN_TRY_ON */}
            {selectedAPI === "FASHN_TRY_ON" && (
              <div className="flex justify-center space-x-3 mb-6">
                {[
                  { key: "performance", label: "Performance", icon: "⚡" },
                  { key: "balanced", label: "Balanced", icon: "⚖️" },
                  { key: "quality", label: "Quality", icon: "💎" },
                ].map((setting) => (
                  <button
                    key={setting.key}
                    onClick={() =>
                      setSelectedMode(
                        setting.key as "performance" | "balanced" | "quality"
                      )
                    }
                    className={`px-6 py-3 rounded-lg text-sm font-medium transition-all flex items-center space-x-2 ${
                      selectedMode === setting.key
                        ? "bg-yellow-100 text-yellow-800 border-2 border-yellow-200 shadow-sm"
                        : "bg-gray-100 text-gray-700 hover:bg-gray-200 border-2 border-transparent hover:shadow-sm"
                    }`}
                  >
                    <span>{setting.icon}</span>
                    <span>{setting.label}</span>
                  </button>
                ))}
              </div>
            )}

            {/* Advanced Settings - Collapsible */}
            <div className="border border-gray-200 rounded-lg">
              <button
                onClick={() => setAdvancedExpanded(!advancedExpanded)}
                className="w-full flex items-center justify-between text-gray-700 hover:text-gray-900 p-4"
              >
                <div className="flex items-center space-x-2">
                  <Settings size={16} />
                  <span>Advanced</span>
                </div>
                <span
                  className={`text-gray-400 transition-transform ${
                    advancedExpanded ? "rotate-180" : ""
                  }`}
                >
                  ▼
                </span>
              </button>

              {advancedExpanded && (
                <div className="border-t border-gray-200 p-4 bg-gray-50">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                    {/* Number of Samples */}
                    <div className="flex items-center space-x-3">
                      <label className="text-gray-600 font-medium flex items-center space-x-2">
                        <span>No. of Samples</span>
                        <span className="text-gray-400">ⓘ</span>
                      </label>
                      <div className="flex-1">
                        <input
                          type="range"
                          min="1"
                          max="4"
                          defaultValue="1"
                          className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer slider"
                        />
                        <span className="text-gray-500 text-xs">1</span>
                      </div>
                    </div>

                    {/* Seed */}
                    <div className="flex items-center space-x-3">
                      <label className="text-gray-600 font-medium flex items-center space-x-2">
                        <span>Seed</span>
                        <span className="text-gray-400">ⓘ</span>
                      </label>
                      <div className="flex-1 flex items-center space-x-2">
                        <input
                          type="text"
                          placeholder="Random"
                          className="px-3 py-2 border border-gray-300 rounded-lg text-sm flex-1"
                        />
                        <button className="px-3 py-2 bg-gray-100 hover:bg-gray-200 rounded-lg transition-colors">
                          🎲
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>

          {(result || error) && (
            <div className="mt-8 bg-white rounded-xl border border-gray-200 p-6 shadow-sm">
              <h3 className="text-lg font-semibold text-gray-900 mb-6 text-center">
                Result
              </h3>

              {error && (
                <div className="bg-gray-50 rounded-lg h-96 flex items-center justify-center">
                  <div className="text-center">
                    <p className="text-red-500 mb-2">Error occurred</p>
                    <p className="text-gray-600 text-sm whitespace-pre-line">
                      {error}
                    </p>
                  </div>
                </div>
              )}

              {result && !error && (
                <div className="space-y-6">
                  {/* Dynamic layout: Model + Garment [+ Background] + Result */}
                  <div
                    className={`grid gap-6 ${
                      processedBackground
                        ? "grid-cols-1 md:grid-cols-4"
                        : "grid-cols-1 md:grid-cols-3"
                    }`}
                  >
                    {/* Original Model Image */}
                    <div className="text-center">
                      <h4 className="text-sm font-medium text-gray-700 mb-3">
                        Original Model
                      </h4>
                      <div className="bg-gray-50 rounded-lg min-h-80 max-h-96 border-2 border-gray-200 overflow-hidden relative">
                        {processedModel ? (
                          <img
                            src={processedModel}
                            alt="Original model"
                            className="w-full h-full object-cover cursor-pointer hover:opacity-80 transition-opacity"
                            onClick={() => setZoomedImage(processedModel)}
                            title="Click to zoom"
                          />
                        ) : (
                          <div className="text-gray-400 text-sm">
                            No model image
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Original Garment Image */}
                    <div className="text-center">
                      <h4 className="text-sm font-medium text-gray-700 mb-3">
                        Original Garment ({activeTab})
                      </h4>
                      <div className="bg-gray-50 rounded-lg min-h-80 max-h-96 border-2 border-cyan-300 shadow-lg overflow-hidden relative">
                        {processedGarment ? (
                          <img
                            src={processedGarment}
                            alt="Original garment"
                            className="w-full h-full object-cover cursor-pointer hover:opacity-80 transition-opacity"
                            onClick={() => setZoomedImage(processedGarment)}
                            title="Click to zoom"
                          />
                        ) : (
                          <div className="text-gray-400 text-sm">
                            No garment image
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Background Image - Only if used */}
                    {processedBackground && (
                      <div className="text-center">
                        <h4 className="text-sm font-medium text-gray-700 mb-3">
                          Background Scene
                        </h4>
                        <div className="bg-gray-50 rounded-lg min-h-64 max-h-80 border-2 border-gray-200 overflow-hidden relative">
                          <img
                            src={processedBackground}
                            alt="Original background"
                            className="w-full h-full object-cover cursor-pointer hover:opacity-80 transition-opacity"
                            onClick={() => setZoomedImage(processedBackground)}
                            title="Click to zoom"
                          />
                        </div>
                      </div>
                    )}

                    {/* Generated Result */}
                    <div className="text-center">
                      <h4 className="text-sm font-medium text-gray-700 mb-3">
                        AI Generated Result
                      </h4>
                      <div className="bg-gray-50 rounded-lg min-h-80 max-h-96 border-2 border-cyan-300 shadow-lg overflow-hidden relative">
                        <img
                          src={result}
                          alt="Generated result"
                          className="w-full h-full object-cover cursor-pointer hover:opacity-80 transition-opacity hover:scale-105"
                          onClick={() => setZoomedImage(result)}
                          title="Click to zoom (AI Result)"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Process Flow Arrow (Optional Visual Enhancement) */}
                  <div className="hidden md:flex items-center justify-center space-x-8 text-gray-400">
                    <span className="text-xs">Model</span>
                    <span>→</span>
                    <span className="text-xs">Garment ({activeTab})</span>
                    {processedBackground && (
                      <>
                        <span>→</span>
                        <span className="text-xs">Background</span>
                      </>
                    )}
                    <span>→</span>
                    <span className="text-xs font-semibold text-cyan-600">
                      AI Result
                    </span>
                  </div>
                </div>
              )}

              {result && (
                <div className="mt-6 flex justify-center space-x-4">
                  <button
                    onClick={handleOpenSaveModal}
                    disabled={loading || !isAuthenticated}
                    className={`px-6 py-2 rounded-lg transition-colors flex items-center space-x-2 ${
                      loading || !isAuthenticated
                        ? "bg-gray-200 text-gray-400 cursor-not-allowed"
                        : "bg-cyan-500 text-white hover:bg-cyan-600"
                    }`}
                  >
                    <Save size={18} />
                    <span>Save to Board</span>
                  </button>
                  <button
                    onClick={() => setShowShareModal(true)}
                    disabled={loading}
                    className={`px-6 py-2 rounded-lg transition-colors flex items-center space-x-2 ${
                      loading
                        ? "bg-gray-200 text-gray-400 cursor-not-allowed"
                        : "bg-green-500 text-white hover:bg-green-600"
                    }`}
                  >
                    <Share2 size={18} />
                    <span>Share</span>
                  </button>
                  <button
                    onClick={resetImages}
                    disabled={loading}
                    className={`px-6 py-2 rounded-lg transition-colors ${
                      loading
                        ? "bg-gray-200 text-gray-400 cursor-not-allowed"
                        : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                    }`}
                  >
                    {loading ? "Processing (10-20s)..." : "Try Another"}
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </>
  );
}
