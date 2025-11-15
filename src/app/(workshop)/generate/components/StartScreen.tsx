"use client";

import React, { useState, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Compare } from "./ui/Compare";
import Spinner from "./Spinner";
import { UploadCloudIcon } from "./icons";
import { getFriendlyErrorMessage } from "./utils/errors";

interface StartScreenProps {
  onModelFinalized: (modelUrl: string) => void | Promise<void>;
  onGenerateModel: (file: File) => Promise<string>;
  isAuthenticated: boolean;
}

const StartScreen: React.FC<StartScreenProps> = ({
  onModelFinalized,
  onGenerateModel,
  isAuthenticated,
}) => {
  const [userImageUrl, setUserImageUrl] = useState<string | null>(null);
  const [generatedModelUrl, setGeneratedModelUrl] = useState<string | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);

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

      const reader = new FileReader();
      reader.onload = async (event) => {
        const dataUrl = event.target?.result as string;
        setUserImageUrl(dataUrl);
        try {
          const generated = await onGenerateModel(file);
          setGeneratedModelUrl(generated);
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

  const reset = () => {
    setUserImageUrl(null);
    setGeneratedModelUrl(null);
    setIsGenerating(false);
    setError(null);
  };

  const screenVariants = {
    initial: { opacity: 0, x: -20 },
    animate: { opacity: 1, x: 0 },
    exit: { opacity: 0, x: 20 },
  };

  return (
    <AnimatePresence mode="wait">
      {!userImageUrl ? (
        <motion.div
          key="uploader"
          className="mx-auto flex h-full w-full max-w-7xl flex-col items-center justify-center gap-6 overflow-hidden px-4 py-2 lg:flex-row lg:gap-10"
          variants={screenVariants}
          initial="initial"
          animate="animate"
          exit="exit"
          transition={{ duration: 0.4, ease: "easeInOut" }}
        >
          <div className="flex w-full max-w-lg flex-col items-center text-center lg:w-1/2 lg:items-start lg:text-left">
            <div>
              <h1 className="font-serif text-4xl font-bold leading-tight text-gray-900 md:text-5xl">
                Create Your Model for Any Look.
              </h1>
              <p className="mt-4 text-lg text-gray-600">
                Upload a photo, let AI clean it up, and build a reusable base
                model for your favorite outfits.
              </p>
              <hr className="my-6 border-gray-200" />
              <div className="flex w-full flex-col items-center gap-3 lg:items-start">
                <label
                  htmlFor="image-upload-start"
                  className="group relative flex w-full cursor-pointer items-center justify-center rounded-md bg-gray-900 px-8 py-3 text-base font-semibold text-white transition-colors hover:bg-gray-700 disabled:cursor-not-allowed disabled:bg-gray-400"
                >
                  <UploadCloudIcon className="mr-3 h-5 w-5" />
                  {isAuthenticated ? "Upload Photo" : "Log in to upload"}
                </label>
                <input
                  id="image-upload-start"
                  type="file"
                  className="hidden"
                  accept="image/png, image/jpeg, image/webp, image/avif, image/heic, image/heif"
                  onChange={handleFileChange}
                  disabled={isGenerating || !isAuthenticated}
                />
                <p className="text-sm text-gray-500">
                  Choose a clear, full-body photo for the best results.
                </p>
                <p className="text-xs text-gray-500">
                  Responsible use only. Do not upload harmful or explicit
                  content.
                </p>
                {error && <p className="mt-2 text-sm text-red-500">{error}</p>}
              </div>
            </div>
          </div>
          <div className="flex w-full max-h-full items-center justify-center lg:w-1/2">
            <Compare
              firstImage="https://storage.googleapis.com/gemini-95-icons/asr-tryon.jpg"
              secondImage="https://storage.googleapis.com/gemini-95-icons/asr-tryon-model.png"
              slideMode="drag"
              className="aspect-[2/3] w-56 max-w-full rounded-2xl bg-gray-200 sm:w-64 lg:w-72"
            />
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
          <div className="flex w-full flex-shrink-0 flex-col items-center md:w-1/2 md:items-start">
            <div className="text-center md:text-left">
              <h1 className="font-serif text-4xl font-bold leading-tight text-gray-900 md:text-5xl">
                The New You
              </h1>
              <p className="mt-2 text-md text-gray-600">
                Drag the slider to see your transformation.
              </p>
            </div>

            {isGenerating && (
              <div className="mt-6 flex items-center gap-3 text-lg font-serif text-gray-700">
                <Spinner />
                <span>Generating your model...</span>
              </div>
            )}

            {error && (
              <div className="mt-6 max-w-md text-center text-red-600 md:text-left">
                <p className="font-semibold">Generation Failed</p>
                <p className="mb-4 text-sm">{error}</p>
                <button
                  onClick={reset}
                  className="text-sm font-semibold text-gray-700 hover:underline"
                >
                  Try Again
                </button>
              </div>
            )}

            <AnimatePresence>
              {generatedModelUrl && !isGenerating && !error && (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 10 }}
                  transition={{ duration: 0.5 }}
                  className="mt-8 flex w-full flex-col items-center gap-4 sm:flex-row"
                >
                  <button
                    onClick={reset}
                    className="w-full rounded-md bg-gray-200 px-6 py-3 text-base font-semibold text-gray-700 transition-colors hover:bg-gray-300 sm:w-auto"
                  >
                    Use Different Photo
                  </button>
                  <button
                    onClick={() => onModelFinalized(generatedModelUrl)}
                    className="w-full rounded-md bg-gray-900 px-8 py-3 text-base font-semibold text-white transition-colors hover:bg-gray-700 sm:w-auto"
                  >
                    Proceed to Styling &rarr;
                  </button>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
          <div className="flex w-full items-center justify-center md:w-1/2">
            <div
              className={`relative rounded-[1.25rem] transition-all duration-700 ease-in-out ${
                isGenerating ? "animate-pulse border border-gray-300" : ""
              }`}
            >
              <Compare
                firstImage={userImageUrl}
                secondImage={generatedModelUrl ?? userImageUrl}
                slideMode="drag"
                className="h-[360px] w-[240px] rounded-2xl bg-gray-200 sm:h-[420px] sm:w-[280px] lg:h-[520px] lg:w-[340px]"
              />
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default StartScreen;
