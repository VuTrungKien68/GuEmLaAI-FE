"use client";

import { useState } from "react";
import { Upload, Sparkles, RotateCcw, Settings } from "lucide-react";
import { useAuth } from "../../../contexts/AuthContext";

export default function TryOnComponent() {
  const { user, isAuthenticated } = useAuth();
  const [result, setResult] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [model, setModel] = useState<string | null>(null);
  const [garment, setGarment] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<
    "auto" | "top" | "bottom" | "full-body"
  >("auto");
  const [advancedExpanded, setAdvancedExpanded] = useState(false);
  const [showConfirmModal, setShowConfirmModal] = useState(false);

  // Store processed images for result display
  const [processedModel, setProcessedModel] = useState<string | null>(null);
  const [processedGarment, setProcessedGarment] = useState<string | null>(null);

  // Zoom functionality
  const [zoomedImage, setZoomedImage] = useState<string | null>(null);

  // Performance mode selection
  const [selectedMode, setSelectedMode] = useState<
    "performance" | "balanced" | "quality"
  >("balanced");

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

  // Test backend connectivity
  const testBackendConnection = async () => {
    try {
      const response = await fetch("https://localhost:7016", { method: "GET" });
      console.log("Backend connectivity test:", response.status);
      return response.ok;
    } catch (err) {
      console.log("Backend connectivity test failed:", err);
      return false;
    }
  };

  const handleUpload = (
    e: React.ChangeEvent<HTMLInputElement>,
    type: "model" | "garment"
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

    // Check if required images are uploaded
    if (!model || !garment) {
      setError("Please upload both model and garment images");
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

        addDebugLog(`📸 Final data URLs ready for FASHN API:`);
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
        addDebugLog(`🏷️ Garment type: ${activeTab}`);

        setStep("Preparing API request");

        // Add option to test different payload formats
        const useOldApiFormat = false; // Change to true to test old format

        let requestPayload;
        let apiEndpoint;

        if (useOldApiFormat) {
          // Old format from working prototype
          addDebugLog("🔄 Using OLD API format (from working prototype)");
          requestPayload = {
            images: [modelDataUrl, garmentDataUrl], // Use full data URLs
            prompt:
              "Make the person wear the clothes. Keep the background unchanged.",
          };
          apiEndpoint = "https://localhost:7016/api/Workshop/multiTryOn";
        } else {
          // Current format - FASHN API expects full data URLs, not just base64
          addDebugLog("🔄 Using CURRENT API format with full data URLs");
          requestPayload = {
            ModelBase64: modelDataUrl, // Send full data URL as required by FASHN
            GarmentBase64: garmentDataUrl, // Send full data URL as required by FASHN
            Mode: selectedMode,
            GarmentType: activeTab,
          };
          apiEndpoint = "https://localhost:7016/api/Workshop/fashnTryOn";
        }

        addDebugLog(`🌐 API Endpoint: ${apiEndpoint}`);
        addDebugLog(
          `📦 Payload keys: ${Object.keys(requestPayload).join(", ")}`
        );
        if (useOldApiFormat) {
          addDebugLog(
            `📦 Payload: images array length=${
              (requestPayload as any).images.length
            }, prompt="${(requestPayload as any).prompt}"`
          );
          addDebugLog(
            `📦 Image formats: ${(requestPayload as any).images
              .map((img: string) => img.substring(0, 30) + "...")
              .join(", ")}`
          );
        } else {
          addDebugLog(
            `📦 Model format: ${modelDataUrl.substring(0, 30)}... (${
              modelDataUrl.length
            } chars)`
          );
          addDebugLog(
            `📦 Garment format: ${garmentDataUrl.substring(0, 30)}... (${
              garmentDataUrl.length
            } chars)`
          );
          addDebugLog(`📦 Mode: ${selectedMode}, GarmentType: ${activeTab}`);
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

        if (data.imageUrl) {
          // Store the processed images for result display before clearing
          setProcessedModel(model);
          setProcessedGarment(garment);

          // Set the result from real API - backend returns imageUrl (could be URL or base64)
          // Check if it's already a data URL or just base64
          const resultImage = data.imageUrl.startsWith("data:")
            ? data.imageUrl
            : data.imageUrl.startsWith("http")
            ? data.imageUrl
            : `data:image/png;base64,${data.imageUrl}`;

          setResult(resultImage);

          // Clear the uploaded images after successful processing
          setModel(null);
          setGarment(null);
          setError(null);

          console.log("Real API processing completed successfully");
        } else {
          throw new Error(
            data.error || data.message || "Try-on processing failed"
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

        setStep("Generating dummy result");
        addDebugLog("Creating dummy canvas result");

        // Create a dummy colored rectangle as the result
        const canvas = document.createElement("canvas");
        canvas.width = 400;
        canvas.height = 600;
        const ctx = canvas.getContext("2d");

        // Create a gradient background
        const gradient = ctx!.createLinearGradient(0, 0, 400, 600);
        gradient.addColorStop(0, "#FF6B6B");
        gradient.addColorStop(0.5, "#4ECDC4");
        gradient.addColorStop(1, "#45B7D1");

        ctx!.fillStyle = gradient;
        ctx!.fillRect(0, 0, 400, 600);

        // Add some text
        ctx!.fillStyle = "white";
        ctx!.font = "bold 24px Arial";
        ctx!.textAlign = "center";
        ctx!.fillText("DUMMY RESULT", 200, 280);
        ctx!.font = "16px Arial";
        ctx!.fillText(`Mode: ${selectedMode.toUpperCase()}`, 200, 320);
        ctx!.fillText(`Type: ${activeTab.toUpperCase()}`, 200, 340);
        ctx!.fillText("(Test Mode)", 200, 360);

        const dummyResultBase64 = canvas
          .toDataURL("image/png")
          .replace(/^data:image\/png;base64,/, "");

        // Store the processed images for result display before clearing
        setProcessedModel(model);
        setProcessedGarment(garment);

        // Set the dummy result
        setResult(`data:image/png;base64,${dummyResultBase64}`);

        // Clear the uploaded images after successful processing
        setModel(null);
        setGarment(null);
        setError(null);

        console.log("Dummy API processing completed");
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
    setResult(null);
    setError(null);
    // Clear processed images for result display
    setProcessedModel(null);
    setProcessedGarment(null);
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
    type: "model" | "garment";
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
              <div className="grid grid-cols-2 gap-4 text-xs">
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

  return (
    <>
      <ConfirmModal />
      <ZoomModal />
      <div className="min-h-screen bg-gray-50 p-8">
        <div className="max-w-6xl mx-auto">
          {/* Enhanced Debug Panel */}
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
                <div className="mt-1 text-blue-600">
                  <strong>Ready to Process:</strong>{" "}
                  {model && garment ? "✅ Yes" : "❌ No"}
                </div>
              </div>
              <div>
                <div className="font-semibold mb-1">Settings:</div>
                <div>
                  Garment Type: <strong>{activeTab}</strong>
                </div>
                <div>Performance: {selectedMode}</div>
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
                {localStorage.getItem("accessToken")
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
                          : "❌ Cannot connect to backend server on localhost:7016"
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

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-8">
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
                disabled={!isAuthenticated || !model || !garment || loading}
                className={`w-full py-4 px-6 rounded-lg font-semibold text-lg transition-all ${
                  loading
                    ? "bg-yellow-400 text-yellow-900"
                    : !isAuthenticated
                    ? "bg-gray-300 text-gray-500 cursor-not-allowed"
                    : !model || !garment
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
                  {/* Three-column layout: Model + Garment + Result */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    {/* Original Model Image */}
                    <div className="text-center">
                      <h4 className="text-sm font-medium text-gray-700 mb-3">
                        Original Model
                      </h4>
                      <div className="bg-gray-50 rounded-lg h-64 flex items-center justify-center border-2 border-gray-200">
                        {processedModel ? (
                          <img
                            src={processedModel}
                            alt="Original model"
                            className="max-h-full max-w-full object-contain rounded-lg cursor-pointer hover:opacity-80 transition-opacity"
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
                      <div className="bg-gray-50 rounded-lg h-64 flex items-center justify-center border-2 border-gray-200">
                        {processedGarment ? (
                          <img
                            src={processedGarment}
                            alt="Original garment"
                            className="max-h-full max-w-full object-contain rounded-lg cursor-pointer hover:opacity-80 transition-opacity"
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

                    {/* Generated Result */}
                    <div className="text-center">
                      <h4 className="text-sm font-medium text-gray-700 mb-3">
                        AI Generated Result
                      </h4>
                      <div className="bg-gray-50 rounded-lg h-64 flex items-center justify-center border-2 border-cyan-300 shadow-lg">
                        <img
                          src={result}
                          alt="Generated result"
                          className="max-h-full max-w-full object-contain rounded-lg cursor-pointer hover:opacity-80 transition-opacity hover:scale-105"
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
                    <span>→</span>
                    <span className="text-xs font-semibold text-cyan-600">
                      AI Result
                    </span>
                  </div>
                </div>
              )}

              {result && (
                <div className="mt-6 flex justify-center">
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
