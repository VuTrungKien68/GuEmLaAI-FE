"use client";

import React, { useRef, useState, useEffect } from "react";
import { X } from "lucide-react";

interface WebcamModalProps {
  isOpen: boolean;
  onClose: () => void;
  onImageCapture: (file: File) => void;
  isMobile: boolean;
}

export const WebcamModal: React.FC<WebcamModalProps> = ({
  isOpen,
  onClose,
  onImageCapture,
  isMobile,
}) => {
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

      // Constraints for 1080x1320 output on both desktop and mobile
      const constraints = {
        video: {
          facingMode: { ideal: facingMode },
          width: { ideal: 1080 },
          height: { ideal: 1320 },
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

      // Force canvas dimensions to 1080x1320
      canvas.width = 1080;
      canvas.height = 1320;

      // Draw video frame to canvas with scaling
      const context = canvas.getContext("2d");
      if (context) {
        // Calculate scaling to fit video into 1080x1320 canvas
        const videoAspect = video.videoWidth / video.videoHeight;
        const canvasAspect = 1080 / 1320;
        
        let drawWidth = canvas.width;
        let drawHeight = canvas.height;
        let offsetX = 0;
        let offsetY = 0;

        if (videoAspect > canvasAspect) {
          // Video is wider, fit to height
          drawHeight = canvas.height;
          drawWidth = drawHeight * videoAspect;
          offsetX = (canvas.width - drawWidth) / 2;
        } else {
          // Video is taller, fit to width
          drawWidth = canvas.width;
          drawHeight = drawWidth / videoAspect;
          offsetY = (canvas.height - drawHeight) / 2;
        }

        context.drawImage(video, offsetX, offsetY, drawWidth, drawHeight);

        // Convert canvas to data URL
        const imageDataUrl = canvas.toDataURL("image/jpeg");
        setCapturedImage(imageDataUrl);

        // Show flash effect
        setShowFlash(true);
        setTimeout(() => setShowFlash(false), 200);

        stopVideoStream();
      }
    }
  };

  // Function to clear captured photo
  const clearPhoto = () => {
    setCapturedImage(null);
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

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
      <div className="relative bg-white rounded-2xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-hidden flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-4 sm:p-6 border-b border-gray-200 flex-shrink-0">
          <h2 className="text-xl sm:text-2xl font-bold text-gray-900">
            {capturedImage ? "Review Photo" : "Capture Photo"}
          </h2>
          <button
            onClick={() => {
              stopVideoStream();
              setCapturedImage(null);
              setCameraFacing("user");
              setError("");
              onClose();
            }}
            className="rounded-full p-2 hover:bg-gray-100 transition-colors"
          >
            <X className="w-6 h-6 text-gray-600" />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto">
          {/* Error message */}
          {error && (
            <div className="m-4 p-4 bg-red-50 border-2 border-red-200 rounded-lg">
              <p className="text-sm text-red-700 font-medium">{error}</p>
              <button
                onClick={() => enableVideoStream(cameraFacing)}
                className="mt-3 px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg text-sm font-semibold transition-colors"
              >
                Retry
              </button>
            </div>
          )}

          {/* Video display - Kept in DOM, hidden with CSS when photo is captured */}
          <div
            className={`flex justify-center w-full p-4 sm:p-6 ${
              capturedImage ? "hidden" : ""
            }`}
          >
            <div className="relative bg-gray-900 rounded-xl overflow-hidden w-full shadow-xl border border-gray-700">
              {isStreamActive ? (
                <>
                  <video
                    ref={videoRef}
                    autoPlay
                    playsInline
                    muted
                    className="w-full h-auto"
                    style={{ maxHeight: "600px", minHeight: "450px" }}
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

                    {/* Capture Photo - Large center button */}
                    <button
                      onClick={capturePhoto}
                      disabled={isLoading}
                      className="p-4 sm:p-5 bg-gradient-to-br from-green-500 to-emerald-600 hover:from-green-600 hover:to-emerald-700 text-white rounded-full shadow-2xl transition-all hover:scale-110 hover:shadow-green-500/50 border-2 border-white/20 disabled:opacity-50 disabled:cursor-not-allowed"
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
                          strokeWidth={2.5}
                          d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0118.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z"
                        />
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2.5}
                          d="M15 13a3 3 0 11-6 0 3 3 0 016 0z"
                        />
                      </svg>
                    </button>

                    {/* Stop Camera */}
                    <button
                      onClick={stopVideoStream}
                      className="p-3 sm:p-3.5 bg-red-500/95 hover:bg-red-600 text-white rounded-full shadow-xl transition-all hover:scale-110 hover:shadow-2xl backdrop-blur-sm border border-red-400/20"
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
                <div className="h-96 flex flex-col items-center justify-center bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900">
                  <svg
                    className="w-16 h-16 sm:w-20 sm:h-20 text-gray-600 mb-4"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={1.5}
                      d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0118.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z"
                    />
                  </svg>
                  <button
                    onClick={() => enableVideoStream(cameraFacing)}
                    disabled={isLoading}
                    className="px-6 sm:px-8 py-3 sm:py-3.5 bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 text-white font-semibold rounded-lg shadow-lg hover:shadow-xl transition-all disabled:opacity-50 disabled:cursor-not-allowed transform hover:scale-105"
                  >
                    {isLoading ? "Opening Camera..." : "Start Camera"}
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Captured photo display */}
          {capturedImage && (
            <div className="flex justify-center w-full p-4 sm:p-6">
              <div className="relative bg-gray-900 rounded-xl overflow-hidden w-full shadow-xl border border-gray-700">
                <img
                  src={capturedImage}
                  alt="Captured"
                  className="w-full h-auto"
                  style={{ maxHeight: "600px" }}
                />
              </div>
            </div>
          )}

          {/* Action buttons */}
          {capturedImage && (
            <div className="flex gap-3 justify-center flex-wrap p-4 sm:p-6">
              <button
                onClick={() => {
                  const canvas = canvasRef.current;
                  if (canvas) {
                    canvas.toBlob((blob) => {
                      if (blob) {
                        const file = new File([blob], "webcam-capture.jpg", {
                          type: "image/jpeg",
                        });
                        onImageCapture(file);
                        stopVideoStream();
                        setCapturedImage(null);
                        setCameraFacing("user");
                        setError("");
                        onClose();
                      }
                    }, "image/jpeg");
                  }
                }}
                className="px-6 py-2.5 bg-green-600 hover:bg-green-700 text-white font-semibold rounded-lg transition-colors shadow-lg hover:shadow-xl"
              >
                Use This Photo
              </button>
              <button
                onClick={() => {
                  clearPhoto();
                  enableVideoStream(cameraFacing);
                }}
                className="px-6 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-lg transition-colors shadow-lg hover:shadow-xl"
              >
                Retake Photo
              </button>
            </div>
          )}
        </div>
      </div>

      <canvas ref={canvasRef} className="hidden" />
    </div>
  );
};

export default WebcamModal;
