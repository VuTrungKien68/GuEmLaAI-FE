"use client";

import { useState } from "react";
import { X, Upload, Image as ImageIcon } from "lucide-react";
import { API_ENDPOINTS } from "../../../../lib/api/config";

interface UploadImageModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  boardId: number;
}

export default function UploadImageModal({
  isOpen,
  onClose,
  onSuccess,
  boardId,
}: UploadImageModalProps) {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [dragActive, setDragActive] = useState(false);
  const [originalSize, setOriginalSize] = useState<number>(0);
  const [compressing, setCompressing] = useState(false);

  if (!isOpen) return null;

  const compressImage = async (
    file: File,
    maxSizeMB: number = 1,
    quality: number = 0.8
  ): Promise<File> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        const img = new Image();
        img.onload = () => {
          const canvas = document.createElement("canvas");
          let width = img.width;
          let height = img.height;

          // Calculate new dimensions while maintaining aspect ratio
          const maxDimension = 2048;
          if (width > maxDimension || height > maxDimension) {
            if (width > height) {
              height = (height / width) * maxDimension;
              width = maxDimension;
            } else {
              width = (width / height) * maxDimension;
              height = maxDimension;
            }
          }

          canvas.width = width;
          canvas.height = height;

          const ctx = canvas.getContext("2d");
          if (!ctx) {
            reject(new Error("Failed to get canvas context"));
            return;
          }

          // Draw image on canvas
          ctx.drawImage(img, 0, 0, width, height);

          // Try WebP first (better compression, good browser support)
          canvas.toBlob(
            (blob) => {
              if (blob && blob.size < file.size) {
                const compressedFile = new File(
                  [blob],
                  file.name.replace(/\.[^.]+$/, ".webp"),
                  {
                    type: "image/webp",
                    lastModified: Date.now(),
                  }
                );
                console.log(
                  `📉 Compressed: ${(file.size / 1024).toFixed(2)}KB → ${(
                    blob.size / 1024
                  ).toFixed(2)}KB (${(
                    (1 - blob.size / file.size) *
                    100
                  ).toFixed(1)}% reduction)`
                );
                resolve(compressedFile);
              } else {
                // If WebP is larger or conversion failed, use JPEG
                canvas.toBlob(
                  (jpegBlob) => {
                    if (jpegBlob) {
                      const jpegFile = new File(
                        [jpegBlob],
                        file.name.replace(/\.[^.]+$/, ".jpg"),
                        {
                          type: "image/jpeg",
                          lastModified: Date.now(),
                        }
                      );
                      console.log(
                        `📉 Compressed to JPEG: ${(file.size / 1024).toFixed(
                          2
                        )}KB → ${(jpegBlob.size / 1024).toFixed(2)}KB`
                      );
                      resolve(jpegFile);
                    } else {
                      resolve(file); // Fallback to original
                    }
                  },
                  "image/jpeg",
                  quality
                );
              }
            },
            "image/webp",
            quality
          );
        };
        img.onerror = () => reject(new Error("Failed to load image"));
        img.src = e.target?.result as string;
      };
      reader.onerror = () => reject(new Error("Failed to read file"));
      reader.readAsDataURL(file);
    });
  };

  const handleFileSelect = async (file: File) => {
    if (!file.type.startsWith("image/")) {
      setError("Please select a valid image file");
      return;
    }

    // Check file size (max 10MB for original)
    if (file.size > 10 * 1024 * 1024) {
      setError("File size must be less than 10MB");
      return;
    }

    setError(null);
    setOriginalSize(file.size);
    setCompressing(true);

    try {
      // Compress image
      const compressedFile = await compressImage(file);
      setSelectedFile(compressedFile);

      // Create preview
      const reader = new FileReader();
      reader.onloadend = () => {
        setPreview(reader.result as string);
      };
      reader.readAsDataURL(compressedFile);
    } catch (err) {
      console.error("Error processing image:", err);
      setError("Failed to process image. Please try again.");
    } finally {
      setCompressing(false);
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      handleFileSelect(file);
    }
  };

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    const file = e.dataTransfer.files?.[0];
    if (file) {
      handleFileSelect(file);
    }
  };

  const handleUpload = async () => {
    if (!selectedFile) {
      setError("Please select a file first");
      return;
    }

    setUploading(true);
    setError(null);

    try {
      const token = localStorage.getItem("accessToken");
      if (!token) {
        throw new Error("Authentication token not found. Please log in again.");
      }

      const formData = new FormData();
      formData.append("file", selectedFile);

      const endpoint = API_ENDPOINTS.BOARD.SAVE_IMAGE_TO_BOARD(boardId);
      console.log("📤 Uploading image to:", endpoint);

      const response = await fetch(endpoint, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
        },
        body: formData,
      });

      if (!response.ok) {
        const errorText = await response.text();
        console.error("Upload error:", errorText);
        throw new Error(`Failed to upload image: ${response.status}`);
      }

      const data = await response.json();
      console.log("✅ Image uploaded successfully:", data);

      // Reset form
      setSelectedFile(null);
      setPreview(null);

      // Call success callback to refresh board images
      onSuccess();

      // Close modal
      onClose();
    } catch (err) {
      console.error("Error uploading image:", err);
      setError(err instanceof Error ? err.message : "Failed to upload image");
    } finally {
      setUploading(false);
    }
  };

  const handleClose = () => {
    if (!uploading && !compressing) {
      setSelectedFile(null);
      setPreview(null);
      setError(null);
      setOriginalSize(0);
      onClose();
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center backdrop-filter backdrop-blur-sm bg-opacity-50">
      <div className="bg-white rounded-2xl shadow-xl max-w-lg w-full mx-4 max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-200">
          <h2 className="text-2xl font-bold text-gray-900">Upload Image</h2>
          <button
            onClick={handleClose}
            disabled={uploading}
            className="p-2 hover:bg-gray-100 rounded-full transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <X size={20} />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-4">
          {/* File Upload Area */}
          {!preview ? (
            <div
              className={`border-2 border-dashed rounded-xl p-8 text-center transition-colors ${
                dragActive
                  ? "border-blue-500 bg-blue-50"
                  : "border-gray-300 hover:border-gray-400"
              }`}
              onDragEnter={handleDrag}
              onDragLeave={handleDrag}
              onDragOver={handleDrag}
              onDrop={handleDrop}
            >
              <div className="flex flex-col items-center space-y-4">
                <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center">
                  <Upload size={32} className="text-gray-400" />
                </div>
                <div>
                  <p className="text-base font-medium text-gray-900 mb-1">
                    Drop your image here, or{" "}
                    <label className="text-blue-600 hover:text-blue-700 cursor-pointer">
                      browse
                      <input
                        type="file"
                        className="hidden"
                        accept="image/*"
                        onChange={handleInputChange}
                        disabled={uploading}
                      />
                    </label>
                  </p>
                  <p className="text-sm text-gray-500">
                    Supports: JPG, PNG, GIF (max 10MB)
                    <br />
                    <span className="text-xs text-blue-600">
                      ✨ Auto-compressed to WebP/JPEG for faster loading
                    </span>
                  </p>
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              {/* Image Preview */}
              <div className="relative aspect-square rounded-xl overflow-hidden bg-gray-100">
                <img
                  src={preview}
                  alt="Preview"
                  className="w-full h-full object-contain"
                />
              </div>

              {/* File Info */}
              <div className="flex items-center space-x-3 p-3 bg-gray-50 rounded-lg">
                <div className="flex-shrink-0">
                  <ImageIcon size={20} className="text-gray-500" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-gray-900 truncate">
                    {selectedFile?.name}
                  </p>
                  {compressing ? (
                    <p className="text-xs text-blue-600 mt-1">
                      Compressing image...
                    </p>
                  ) : selectedFile && originalSize > 0 ? (
                    <p className="text-xs text-gray-500 mt-1">
                      {(originalSize / 1024).toFixed(2)}KB →{" "}
                      {(selectedFile.size / 1024).toFixed(2)}KB
                      {originalSize > selectedFile.size && (
                        <span className="text-green-600 ml-1">
                          (
                          {(
                            (1 - selectedFile.size / originalSize) *
                            100
                          ).toFixed(0)}
                          % smaller)
                        </span>
                      )}
                    </p>
                  ) : (
                    <p className="text-xs text-gray-500">
                      {(selectedFile!.size / 1024 / 1024).toFixed(2)} MB
                    </p>
                  )}
                </div>
                <button
                  onClick={() => {
                    setSelectedFile(null);
                    setPreview(null);
                  }}
                  disabled={uploading}
                  className="flex-shrink-0 p-1 hover:bg-gray-200 rounded transition-colors disabled:opacity-50"
                >
                  <X size={16} className="text-gray-500" />
                </button>
              </div>
            </div>
          )}

          {/* Error Message */}
          {error && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-lg">
              <p className="text-sm text-red-600">{error}</p>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end space-x-3 p-6 border-t border-gray-200">
          <button
            onClick={handleClose}
            disabled={uploading}
            className="px-4 py-2 text-gray-700 hover:bg-gray-100 rounded-lg font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Cancel
          </button>
          <button
            onClick={handleUpload}
            disabled={!selectedFile || uploading}
            className="px-6 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center space-x-2"
          >
            {uploading ? (
              <>
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                <span>Uploading...</span>
              </>
            ) : (
              <>
                <Upload size={18} />
                <span>Upload</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
