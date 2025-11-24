"use client";

import React, { useState, useCallback, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Compare } from "./ui/Compare";
import Spinner from "./Spinner";
import { UploadCloudIcon } from "./icons";
import { getFriendlyErrorMessage } from "./utils/errors";
import { useRouter } from "next/navigation";
import { Sparkles, Camera } from "lucide-react";
import { useCountdownToMidnight } from "../../../hooks/useCountdownToMidnight";
import { ModelUserResponse } from "../../../lib/api/user";
import WebcamModal from "./WebcamModal";
import { useResponsive } from "../../../hooks";

interface StartScreenProps {
  onModelFinalized: (
    modelUrl: string,
    options?: {
      originalFile?: File;
      persist?: boolean;
      presignedUrl?: string;
      fileName?: string;
    }
  ) => void | Promise<void>;
  onGenerateModel: (file: File) => Promise<{
    displayUrl: string;
    presignedUrl?: string;
    fileName?: string;
  }>;
  isAuthenticated: boolean;
  modelUserData?: ModelUserResponse | null;
  isRestarting?: boolean; // Flag to indicate user clicked "Start Over" and wants to upload new model
}

const StartScreen: React.FC<StartScreenProps> = ({
  onModelFinalized,
  onGenerateModel,
  isAuthenticated,
  modelUserData,
  isRestarting = false,
}) => {
  const router = useRouter();
  const { isMobile } = useResponsive();
  const countdown = useCountdownToMidnight();
  const [userImageUrl, setUserImageUrl] = useState<string | null>(null);
  const [generatedModelUrl, setGeneratedModelUrl] = useState<string | null>(
    null
  );
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [originalFile, setOriginalFile] = useState<File | null>(null);
  const [modelPresignedUrl, setModelPresignedUrl] = useState<string | null>(
    null
  );
  const [modelFileName, setModelFileName] = useState<string | null>(null);
  const [isWebcamModalOpen, setIsWebcamModalOpen] = useState(false);

  // Check if user already has a model picture and skip to try-on page
  // BUT: Skip this if user intentionally clicked "Start Over"
  useEffect(() => {
    if (modelUserData?.modelPictureUrl && isAuthenticated && !isRestarting) {
      console.log(
        "🔄 START_SCREEN: User already has a model picture, skipping to try-on..."
      );
      console.log("📊 Model User Data:", {
        hasModelPicture: !!modelUserData.modelPicture,
        hasModelPictureUrl: !!modelUserData.modelPictureUrl,
        todayImageGeneratedCount: modelUserData.todayImageGeneratedCount,
        todayModelPictureCreatedCount:
          modelUserData.todayModelPictureCreatedCount,
      });
      // Automatically proceed to try-on page with existing model
      void onModelFinalized(modelUserData.modelPictureUrl, {
        originalFile: undefined,
        persist: false,
        fileName: modelUserData.modelPicture,
      });
    }
  }, [
    modelUserData?.modelPictureUrl,
    isAuthenticated,
    onModelFinalized,
    isRestarting,
  ]);

  const handleFileSelect = useCallback(
    async (file: File) => {
      if (!file.type.startsWith("image/")) {
        setError("Please select an image file.");
        return;
      }

      if (!isAuthenticated) {
        setError("Please log in to start generating your model.");
        return;
      }

      setIsGenerating(true);
      setGeneratedModelUrl(null);
      setError(null);
      setOriginalFile(file);

      const reader = new FileReader();
      reader.onload = async (event) => {
        const dataUrl = event.target?.result as string;
        setUserImageUrl(dataUrl);
        try {
          const generated = await onGenerateModel(file);
          setGeneratedModelUrl(generated.displayUrl);
          setModelPresignedUrl(generated.presignedUrl || null);
          setModelFileName(generated.fileName || null);
        } catch (err) {
          setError(getFriendlyErrorMessage(err, "Failed to create model"));
          setUserImageUrl(null);
        } finally {
          setIsGenerating(false);
        }
      };
      reader.onerror = () => {
        setError("Could not read the selected file. Please try another image.");
        setIsGenerating(false);
      };
      reader.readAsDataURL(file);
    },
    [isAuthenticated, onGenerateModel]
  );

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    if (event.target.files && event.target.files[0]) {
      void handleFileSelect(event.target.files[0]);
    }
  };

  const handleWebcamCapture = useCallback(
    async (file: File) => {
      await handleFileSelect(file);
      setIsWebcamModalOpen(false);
    },
    [handleFileSelect]
  );

  const reset = () => {
    setUserImageUrl(null);
    setGeneratedModelUrl(null);
    setIsGenerating(false);
    setError(null);
    setOriginalFile(null);
    setModelPresignedUrl(null);
    setModelFileName(null);
  };

  const screenVariants = {
    initial: { opacity: 0, x: -20 },
    animate: { opacity: 1, x: 0 },
    exit: { opacity: 0, x: 20 },
  };

  return (
    <>
    <AnimatePresence mode="wait">
      {!userImageUrl ? (
        <motion.div
          key="uploader"
          className="mx-auto flex h-full w-full max-w-7xl flex-col items-center justify-center gap-6 overflow-hidden px-4 py-8 lg:flex-row lg:gap-10"
          variants={screenVariants}
          initial="initial"
          animate="animate"
          exit="exit"
          transition={{ duration: 0.4, ease: "easeInOut" }}
        >
          {/* Text Content */}
          <div className="flex w-full max-w-lg flex-col items-center text-center lg:w-1/2 lg:items-start lg:text-left space-y-6">
            <div className="space-y-4">
              <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-accent/10 border border-accent/20">
                <Sparkles className="w-4 h-4 text-accent" />
                <span className="text-sm font-semibold text-accent">
                  AI-Powered Try-On
                </span>
              </div>

              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight">
                <span className="bg-gradient-to-r from-accent via-error to-warning bg-clip-text text-transparent">
                  Create Your Model
                </span>
                <br />
                <span className="text-base-content">for Any Look</span>
              </h1>

              <p className="text-lg text-base-content/60 leading-relaxed">
                Upload a photo, let AI clean it up, and build a reusable base
                model for your favorite outfits.
              </p>
            </div>

            <div className="w-full space-y-4">
              {isAuthenticated ? (
                <>
                  <div className="flex flex-col sm:flex-row gap-3">
                    <label
                      htmlFor="image-upload-start"
                      className="btn btn-lg flex-1 bg-gradient-to-r from-accent to-error hover:from-accent/90 hover:to-error/90 border-0 text-accent-content font-semibold group rounded-full"
                    >
                      <UploadCloudIcon className="w-5 h-5 mr-2 group-hover:scale-110 transition-transform" />
                      <span className="flex items-center gap-2">
                        Upload Photo
                        <span className="text-xs opacity-75">
                          {countdown.formattedString}
                        </span>
                      </span>
                    </label>
                    <button
                      onClick={() => setIsWebcamModalOpen(true)}
                      className="btn btn-lg bg-blue-600 hover:bg-blue-700 border-0 text-white font-semibold group rounded-full"
                    >
                      <Camera className="w-5 h-5 mr-2 group-hover:scale-110 transition-transform" />
                      {isMobile ? "Mobile Camera" : "Webcam"}
                    </button>
                  </div>
                  <input
                    id="image-upload-start"
                    type="file"
                    className="hidden"
                    accept="image/png, image/jpeg, image/webp, image/avif, image/heic, image/heif"
                    onChange={handleFileChange}
                    disabled={isGenerating}
                  />
                </>
              ) : (
                <button
                  onClick={() => router.push("/login")}
                  className="btn btn-lg w-full bg-gradient-to-r from-accent to-error hover:from-accent/90 hover:to-error/90 border-0 text-accent-content font-semibold rounded-full"
                >
                  Log in to Upload
                </button>
              )}

              <div className="space-y-2">
                <p className="text-sm text-base-content/60">
                  Choose a clear, full-body photo for the best results.
                </p>
                <p className="text-xs text-base-content/50">
                  Responsible use only. Do not upload harmful or explicit
                  content.
                </p>
              </div>

              {error && (
                <div className="alert alert-error">
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    className="stroke-current shrink-0 h-6 w-6"
                    fill="none"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth="2"
                      d="M10 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2m7-2a9 9 0 11-18 0 9 9 0 0118 0z"
                    />
                  </svg>
                  <span>{error}</span>
                </div>
              )}
            </div>
          </div>

          {/* Preview Image */}
          <div className="flex w-full max-h-full items-center justify-center lg:w-1/2">
            <div className="relative">
              <div className="absolute -inset-4 bg-gradient-to-r from-accent/20 to-error/20 rounded-3xl blur-xl"></div>
              <Compare
                firstImage="https://storage.googleapis.com/gemini-95-icons/asr-tryon.jpg"
                secondImage="https://storage.googleapis.com/gemini-95-icons/asr-tryon-model.png"
                slideMode="drag"
                className="relative aspect-[2/3] w-56 max-w-full rounded-2xl bg-base-200 border border-base-300 sm:w-64 lg:w-72"
              />
            </div>
          </div>
        </motion.div>
      ) : (
        <motion.div
          key="compare"
          className="mx-auto flex h-full w-full max-w-6xl flex-col items-center justify-center gap-6 overflow-hidden p-4 md:flex-row md:gap-10"
          variants={screenVariants}
          initial="initial"
          animate="animate"
          exit="exit"
          transition={{ duration: 0.4, ease: "easeInOut" }}
        >
          {/* Text Content */}
          <div className="flex w-full flex-shrink-0 flex-col items-center md:w-1/2 md:items-start space-y-6">
            <div className="text-center md:text-left space-y-4">
              <h1 className="text-4xl sm:text-5xl font-bold tracking-tight">
                <span className="bg-gradient-to-r from-accent via-error to-warning bg-clip-text text-transparent">
                  The New You
                </span>
              </h1>
              <p className="text-lg text-base-content/60">
                Drag the slider to see your transformation.
              </p>
            </div>

            {isGenerating && (
              <div className="flex items-center gap-3 text-lg text-base-content">
                <Spinner />
                <span className="font-medium">Generating your model...</span>
              </div>
            )}

            {error && (
              <div className="alert alert-error max-w-md">
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  className="stroke-current shrink-0 h-6 w-6"
                  fill="none"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="2"
                    d="M10 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2m7-2a9 9 0 11-18 0 9 9 0 0118 0z"
                  />
                </svg>
                <div>
                  <div className="font-semibold">Generation Failed</div>
                  <div className="text-sm">{error}</div>
                </div>
              </div>
            )}

            {error && (
              <button
                onClick={reset}
                className="btn btn-outline btn-sm rounded-lg"
              >
                Try Again
              </button>
            )}

            <AnimatePresence>
              {generatedModelUrl && !isGenerating && !error && (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 10 }}
                  transition={{ duration: 0.5 }}
                  className="flex w-full flex-col items-center gap-4 sm:flex-row"
                >
                  <button
                    onClick={reset}
                    className="btn btn-outline w-full sm:w-auto rounded-lg"
                  >
                    Use Different Photo
                  </button>
                  <button
                    onClick={() =>
                      onModelFinalized(generatedModelUrl, {
                        originalFile: originalFile || undefined,
                        persist: true,
                        presignedUrl: modelPresignedUrl || undefined,
                        fileName: modelFileName || undefined,
                      })
                    }
                    className="btn bg-gradient-to-r from-accent to-error hover:from-accent/90 hover:to-error/90 border-0 text-accent-content w-full sm:w-auto rounded-lg"
                  >
                    Proceed to Styling →
                  </button>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Comparison Image */}
          <div className="flex w-full items-center justify-center md:w-1/2">
            <div className="relative">
              <div
                className={`absolute -inset-4 bg-gradient-to-r from-accent/20 to-error/20 rounded-3xl blur-xl ${
                  isGenerating ? "animate-pulse" : ""
                }`}
              ></div>
              <Compare
                firstImage={userImageUrl}
                secondImage={generatedModelUrl ?? userImageUrl}
                slideMode="drag"
                className="relative h-[360px] w-[240px] rounded-2xl bg-base-200 border border-base-300 sm:h-[420px] sm:w-[280px] lg:h-[520px] lg:w-[340px]"
              />
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>

    {/* Webcam Modal */}
    <WebcamModal
      isOpen={isWebcamModalOpen}
      onClose={() => setIsWebcamModalOpen(false)}
      onImageCapture={handleWebcamCapture}
      isMobile={isMobile}
    />
    </>
  );
};

export default StartScreen;
