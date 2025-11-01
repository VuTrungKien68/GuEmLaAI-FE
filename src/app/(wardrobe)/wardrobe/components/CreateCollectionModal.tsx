"use client";

import React, { useState, useRef } from "react";
import { X, Upload, Image as ImageIcon } from "lucide-react";
import { API_ENDPOINTS, getAuthHeaders } from "../../../lib/api/config";

interface CreateCollectionModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
}

const CreateCollectionModal: React.FC<CreateCollectionModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
}) => {
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [isPublic, setIsPublic] = useState(false);
  const [imageCoverFile, setImageCoverFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  if (!isOpen) return null;

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      // Validate file type
      if (!file.type.startsWith("image/")) {
        setError("Please select a valid image file");
        return;
      }

      // Validate file size (max 5MB)
      if (file.size > 5 * 1024 * 1024) {
        setError("Image size must be less than 5MB");
        return;
      }

      setImageCoverFile(file);
      setError(null);

      // Create preview
      const reader = new FileReader();
      reader.onloadend = () => {
        setImagePreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleRemoveImage = () => {
    setImageCoverFile(null);
    setImagePreview(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const handleSubmit = async () => {
    if (!name.trim()) {
      setError("Collection name is required");
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const token = localStorage.getItem("accessToken");
      if (!token) {
        setError("You must be logged in to create a collection");
        setLoading(false);
        return;
      }

      // Create FormData for multipart/form-data
      const formData = new FormData();
      formData.append("Name", name.trim());
      if (description.trim()) {
        formData.append("Description", description.trim());
      }
      formData.append("IsPublic", isPublic.toString());
      if (imageCoverFile) {
        formData.append("ImageCoverFile", imageCoverFile);
      }

      const response = await fetch(API_ENDPOINTS.COLLECTION.CREATE_COLLECTION, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          // Don't set Content-Type - browser will set it with boundary for FormData
        },
        body: formData,
      });

      if (!response.ok) {
        let errorMessage;
        try {
          const errorData = await response.json();
          errorMessage =
            errorData?.error ||
            errorData?.message ||
            "Failed to create collection";
        } catch {
          errorMessage = `Failed to create collection: ${response.statusText}`;
        }
        setError(errorMessage);
        console.error("Error creating collection:", errorMessage);
        return;
      }

      const data = await response.json();
      console.log("Collection created ✅", data);

      // Call onSuccess callback to refresh collection list BEFORE closing
      if (onSuccess) {
        console.log("🔄 Calling onSuccess to refresh collections...");
        await onSuccess();
        console.log("✅ Collection list refreshed");
      }

      // Clear form and close modal on success
      setName("");
      setDescription("");
      setIsPublic(false);
      setImageCoverFile(null);
      setImagePreview(null);
      setError(null);
      onClose();
    } catch (err) {
      const errorMessage =
        err instanceof Error ? err.message : "Network error occurred";
      setError(errorMessage);
      console.error("Request failed:", err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
        {/* Modal Header */}
        <div className="sticky top-0 bg-gradient-to-r from-purple-50 to-pink-50 px-6 py-5 border-b border-gray-200 flex items-center justify-between rounded-t-2xl z-10">
          <h2 className="text-2xl font-bold text-gray-900">Create Collection</h2>
          <button
            onClick={() => {
              if (!loading) {
                setName("");
                setDescription("");
                setIsPublic(false);
                setImageCoverFile(null);
                setImagePreview(null);
                setError(null);
                onClose();
              }
            }}
            disabled={loading}
            className="p-2 hover:bg-white/50 rounded-lg transition-all disabled:opacity-50"
          >
            <X size={24} className="text-gray-600" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 space-y-5">
          {/* Error Message */}
          {error && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-lg">
              <p className="text-sm text-red-600">{error}</p>
            </div>
          )}

          {/* Name Input */}
          <div>
            <label className="block mb-2 text-sm font-semibold text-gray-700">
              Collection Name <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                setError(null);
              }}
              className="w-full border-2 border-gray-300 rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all"
              placeholder="e.g., Summer Outfits 2024"
              disabled={loading}
              maxLength={100}
            />
            <p className="text-xs text-gray-500 mt-1">
              {name.length}/100 characters
            </p>
          </div>

          {/* Description Input */}
          <div>
            <label className="block mb-2 text-sm font-semibold text-gray-700">
              Description <span className="text-gray-400">(optional)</span>
            </label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full border-2 border-gray-300 rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all resize-none"
              placeholder="Describe your collection..."
              disabled={loading}
              rows={3}
              maxLength={500}
            />
            <p className="text-xs text-gray-500 mt-1">
              {description.length}/500 characters
            </p>
          </div>

          {/* Cover Image Upload */}
          <div>
            <label className="block mb-2 text-sm font-semibold text-gray-700">
              Cover Image <span className="text-gray-400">(optional)</span>
            </label>

            {imagePreview ? (
              <div className="relative">
                <img
                  src={imagePreview}
                  alt="Cover preview"
                  className="w-full aspect-video object-cover rounded-xl border-2 border-gray-300"
                />
                <button
                  onClick={handleRemoveImage}
                  disabled={loading}
                  className="absolute top-2 right-2 p-2 bg-red-500 hover:bg-red-600 text-white rounded-full shadow-lg transition-colors disabled:opacity-50"
                >
                  <X size={18} />
                </button>
              </div>
            ) : (
              <div
                onClick={() => !loading && fileInputRef.current?.click()}
                className="border-2 border-dashed border-gray-300 rounded-xl p-8 text-center cursor-pointer hover:border-purple-400 hover:bg-purple-50 transition-all"
              >
                <Upload size={40} className="mx-auto text-gray-400 mb-3" />
                <p className="text-sm text-gray-600 mb-1">
                  Click to upload cover image
                </p>
                <p className="text-xs text-gray-500">
                  PNG, JPG up to 5MB
                </p>
              </div>
            )}
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleImageChange}
              className="hidden"
              disabled={loading}
            />
          </div>

          {/* Public Toggle */}
          <label className="flex items-center justify-between p-4 bg-gradient-to-r from-blue-50 to-cyan-50 rounded-xl cursor-pointer hover:from-blue-100 hover:to-cyan-100 transition-all border-2 border-blue-200">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-cyan-600 rounded-lg flex items-center justify-center">
                <svg
                  className="w-5 h-5 text-white"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M3.055 11H5a2 2 0 012 2v1a2 2 0 002 2 2 2 0 012 2v2.945M8 3.935V5.5A2.5 2.5 0 0010.5 8h.5a2 2 0 012 2 2 2 0 104 0 2 2 0 012-2h1.064M15 20.488V18a2 2 0 012-2h3.064M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                  />
                </svg>
              </div>
              <span className="font-semibold text-gray-900">Make Public</span>
            </div>
            <input
              type="checkbox"
              checked={isPublic}
              onChange={(e) => setIsPublic(e.target.checked)}
              className="w-6 h-6 text-purple-600 rounded-lg focus:ring-purple-500 cursor-pointer"
              disabled={loading}
            />
          </label>
        </div>

        {/* Modal Footer */}
        <div className="p-6 border-t bg-gray-50 rounded-b-2xl flex justify-end space-x-3">
          <button
            onClick={() => {
              if (!loading) {
                setName("");
                setDescription("");
                setIsPublic(false);
                setImageCoverFile(null);
                setImagePreview(null);
                setError(null);
                onClose();
              }
            }}
            disabled={loading}
            className="px-6 py-3 bg-white border-2 border-gray-300 text-gray-700 rounded-xl hover:bg-gray-50 transition-colors font-semibold disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Cancel
          </button>
          <button
            onClick={handleSubmit}
            disabled={loading || !name.trim()}
            className="px-6 py-3 bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white rounded-xl transition-all font-semibold disabled:opacity-50 disabled:cursor-not-allowed flex items-center space-x-2 shadow-lg hover:shadow-xl"
          >
            {loading ? (
              <>
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                <span>Creating...</span>
              </>
            ) : (
              <span>Create Collection</span>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};

export default CreateCollectionModal;
