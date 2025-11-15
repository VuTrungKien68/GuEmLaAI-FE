"use client";

import React, { useState } from "react";
import type { WardrobeItem } from "./types";
import { UploadCloudIcon, CheckCircleIcon } from "./icons";

interface WardrobePanelProps {
  onGarmentSelect: (garmentFile: File, garmentInfo: WardrobeItem) => void;
  activeGarmentIds: string[];
  isLoading: boolean;
  wardrobe: WardrobeItem[];
}

const urlToFile = (url: string, filename: string): Promise<File> => {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.crossOrigin = "anonymous";
    image.onload = () => {
      const canvas = document.createElement("canvas");
      canvas.width = image.naturalWidth;
      canvas.height = image.naturalHeight;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        reject(new Error("Unable to create canvas context"));
        return;
      }
      ctx.drawImage(image, 0, 0);
      canvas.toBlob(
        (blob) => {
          if (!blob) {
            reject(new Error("Could not convert image to blob"));
            return;
          }
          resolve(new File([blob], filename, { type: blob.type || "image/png" }));
        },
        "image/png",
        1
      );
    };
    image.onerror = (error) => reject(error);
    image.src = url;
  });
};

const WardrobePanel: React.FC<WardrobePanelProps> = ({
  onGarmentSelect,
  activeGarmentIds,
  isLoading,
  wardrobe,
}) => {
  const [error, setError] = useState<string | null>(null);

  const handleGarmentClick = async (item: WardrobeItem) => {
    if (isLoading || activeGarmentIds.includes(item.id)) return;
    setError(null);
    try {
      const file = await urlToFile(item.url, item.name);
      onGarmentSelect(file, item);
    } catch (err) {
      console.error("Failed to load garment:", err);
      setError(
        "Failed to load wardrobe item. This is usually caused by CORS restrictions on the image URL."
      );
    }
  };

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    if (event.target.files && event.target.files[0]) {
      const file = event.target.files[0];
      if (!file.type.startsWith("image/")) {
        setError("Please select an image file.");
        return;
      }
      const customItem: WardrobeItem = {
        id: `custom-${Date.now()}`,
        name: file.name,
        url: URL.createObjectURL(file),
      };
      onGarmentSelect(file, customItem);
    }
  };

  return (
    <div className="pt-6">
      <h2 className="mb-3 border-b border-gray-400/50 pb-2 font-serif text-xl tracking-wider text-gray-200">
        Wardrobe
      </h2>
      <div className="grid grid-cols-3 gap-3">
        {wardrobe.map((item) => {
          const isActive = activeGarmentIds.includes(item.id);
          return (
            <button
              key={item.id}
              onClick={() => void handleGarmentClick(item)}
              disabled={isLoading || isActive}
              className="group relative aspect-square overflow-hidden rounded-lg border transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-gray-800 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <img
                src={item.url}
                alt={item.name}
                className="h-full w-full object-cover"
              />
              <div className="absolute inset-0 flex items-center justify-center bg-black/40 opacity-0 transition-opacity group-hover:opacity-100">
                <p className="p-1 text-center text-xs font-bold text-white">
                  {item.name}
                </p>
              </div>
              {isActive && (
                <div className="absolute inset-0 flex items-center justify-center bg-gray-900/70">
                  <CheckCircleIcon className="h-8 w-8 text-white" />
                </div>
              )}
            </button>
          );
        })}
        <label
          htmlFor="custom-garment-upload"
          className={`relative flex aspect-square flex-col items-center justify-center rounded-lg border-2 border-dashed text-gray-500 transition ${
            isLoading
              ? "cursor-not-allowed bg-gray-100"
              : "cursor-pointer hover:border-gray-400 hover:text-gray-600"
          }`}
        >
          <UploadCloudIcon className="mb-1 h-6 w-6" />
          <span className="text-xs text-center">Upload</span>
          <input
            id="custom-garment-upload"
            type="file"
            className="hidden"
            accept="image/png, image/jpeg, image/webp, image/avif, image/heic, image/heif"
            onChange={handleFileChange}
            disabled={isLoading}
          />
        </label>
      </div>
      {wardrobe.length === 0 && (
        <p className="mt-4 text-center text-sm text-gray-500">
          Upload garments to build your wardrobe.
        </p>
      )}
      {error && <p className="mt-4 text-sm text-red-500">{error}</p>}
    </div>
  );
};

export default WardrobePanel;
