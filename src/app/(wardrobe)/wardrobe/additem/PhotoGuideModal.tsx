import React, { useState } from "react";

interface PhotoGuideImage {
  id: number;
  url: string;
  label: string;
  description: string;
}

interface PhotoGuideModalProps {
  isOpen: boolean;
  onClose: () => void;
  images: PhotoGuideImage[];
}

export const PhotoGuideModal: React.FC<PhotoGuideModalProps> = ({
  isOpen,
  onClose,
  images,
}) => {
  const [currentIndex, setCurrentIndex] = useState(0);

  if (!isOpen) return null;

  const nextImage = () => {
    setCurrentIndex((prev) => (prev + 1) % images.length);
  };

  const prevImage = () => {
    setCurrentIndex((prev) =>
      prev === 0 ? images.length - 1 : prev - 1
    );
  };

  const goToImage = (index: number) => {
    setCurrentIndex(index);
  };

  const currentImage = images[currentIndex];

  return (
    <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-base-100 rounded-2xl shadow-2xl max-w-4xl w-full max-h-[90vh] overflow-hidden">
        {/* Header */}
        <div className="flex justify-between items-center p-4 sm:p-6 border-b border-base-300">
          <h2 className="text-xl sm:text-2xl font-bold text-base-content">
            Photo Guide
          </h2>
          <button
            onClick={onClose}
            className="p-2 hover:bg-base-200 rounded-lg transition-colors"
          >
            <svg
              className="w-6 h-6 text-base-content"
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

        {/* Image Carousel */}
        <div className="relative aspect-video bg-base-200">
          <div className="relative w-full h-full">
            <img
              src={currentImage.url}
              alt={currentImage.label}
              className="absolute inset-0 w-full h-full object-contain bg-base-200"
              onError={(e) => {
                const target = e.currentTarget as HTMLImageElement;
                target.style.display = "none";
                const fallback = target.nextElementSibling as HTMLElement;
                if (fallback) fallback.classList.remove("hidden");
              }}
            />

            {/* Overlay with description */}
            <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/80 via-black/60 to-transparent p-4 sm:p-5">
              <p className="text-white font-bold text-base sm:text-lg mb-1.5">
                {currentImage.label}
              </p>
              <p className="text-white/95 text-sm sm:text-base leading-snug">
                {currentImage.description}
              </p>
            </div>

            {/* Fallback placeholder */}
            <div className="hidden absolute inset-0 w-full h-full flex flex-col items-center justify-center bg-base-300 p-6">
              <div className="w-24 h-24 bg-accent/20 rounded-full flex items-center justify-center mb-4">
                <svg
                  className="w-12 h-12 text-accent"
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
              <p className="text-lg font-bold text-base-content mb-2 text-center">
                {currentImage.label}
              </p>
              <p className="text-sm text-base-content/60 text-center max-w-xs">
                {currentImage.description}
              </p>
            </div>
          </div>

          {/* Navigation Arrows */}
          <button
            onClick={prevImage}
            className="absolute left-2 sm:left-3 top-1/2 -translate-y-1/2 w-8 h-8 sm:w-10 sm:h-10 bg-base-100/90 hover:bg-base-100 rounded-full shadow-lg flex items-center justify-center transition-all hover:scale-110 z-10 border border-base-300"
            aria-label="Previous image"
          >
            <svg
              className="w-5 h-5 sm:w-6 sm:h-6 text-base-content"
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
            onClick={nextImage}
            className="absolute right-2 sm:right-3 top-1/2 -translate-y-1/2 w-8 h-8 sm:w-10 sm:h-10 bg-base-100/90 hover:bg-base-100 rounded-full shadow-lg flex items-center justify-center transition-all hover:scale-110 z-10 border border-base-300"
            aria-label="Next image"
          >
            <svg
              className="w-5 h-5 sm:w-6 sm:h-6 text-base-content"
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
        <div className="flex justify-center items-center gap-2 p-4">
          {images.map((_, index) => (
            <button
              key={index}
              onClick={() => goToImage(index)}
              className={`transition-all duration-300 rounded-full ${
                index === currentIndex
                  ? "w-8 sm:w-10 h-2 sm:h-2.5 bg-accent"
                  : "w-2 sm:w-2.5 h-2 sm:h-2.5 bg-base-300 hover:bg-base-300/80"
              }`}
              aria-label={`Go to image ${index + 1}`}
            />
          ))}
        </div>

        {/* Counter */}
        <div className="text-center pb-4">
          <span className="text-xs sm:text-sm text-base-content/60 font-medium">
            {currentIndex + 1} / {images.length}
          </span>
        </div>
      </div>
    </div>
  );
};