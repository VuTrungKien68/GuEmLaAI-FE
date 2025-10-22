"use client";

import React, { useState } from "react";
import { X, Plus, Trash2 } from "lucide-react";
import { Board } from "../../../types";
import { API_ENDPOINTS, getAuthHeaders } from "../../../lib/api/config";

interface EditBoardModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
  board: Board;
}

const EditBoardModal: React.FC<EditBoardModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
  board,
}) => {
  const [name, setName] = useState(board.title);
  const [description, setDescription] = useState(board.description || "");
  const [coverImage, setCoverImage] = useState<string | null>(
    board.coverImageUrl
  );
  const [coverImageFile, setCoverImageFile] = useState<File | null>(null);
  const [keepSecret, setKeepSecret] = useState(false);
  const [personalization, setPersonalization] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleCoverImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setCoverImageFile(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setCoverImage(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSubmit = async () => {
    if (!name.trim()) {
      setError("Board name is required");
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const token = localStorage.getItem("accessToken");
      if (!token) {
        setError("You must be logged in to edit a board");
        setLoading(false);
        return;
      }

      // TODO: Implement update board API call
      // const response = await fetch(API_ENDPOINTS.BOARD.UPDATE_BOARD(board.id), {
      //   method: "PUT",
      //   headers: getAuthHeaders(token),
      //   body: JSON.stringify({
      //     title: name,
      //     description: description || null,
      //   }),
      // });

      console.log("Board updated ✅", {
        id: board.id,
        title: name,
        description,
        coverImage: coverImageFile?.name,
      });

      // Simulate API call
      await new Promise((resolve) => setTimeout(resolve, 500));

      if (onSuccess) {
        console.log("🔄 Calling onSuccess to refresh boards...");
        await onSuccess();
        console.log("✅ Board list refreshed");
      }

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

  const handleDelete = async () => {
    if (
      !confirm(
        "Are you sure you want to delete this board? You have 7 days to restore it."
      )
    ) {
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const token = localStorage.getItem("accessToken");
      if (!token) {
        setError("You must be logged in to delete a board");
        setLoading(false);
        return;
      }

      const response = await fetch(API_ENDPOINTS.BOARD.REMOVE_BOARD(board.id), {
        method: "GET",
        headers: getAuthHeaders(token),
      });

      if (!response.ok) {
        throw new Error(`Failed to delete board: ${response.statusText}`);
      }

      console.log("Board deleted ✅", board.id);

      if (onSuccess) {
        await onSuccess();
      }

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
    <div className="fixed inset-0 backdrop-blury-sm bg-opacity-50 backdrop-blur-sm flex items-center justify-center z-50">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md mx-4 max-h-[90vh] flex flex-col">
        {/* Header - Fixed at top */}
        <div className="bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between rounded-t-2xl shrink-0 z-10">
          <h2 className="text-xl font-semibold text-gray-900">
            Edit your board
          </h2>
          <button
            onClick={onClose}
            className="p-1 hover:bg-gray-100 rounded-full transition-colors"
            disabled={loading}
          >
            <X size={24} className="text-gray-600" />
          </button>
        </div>

        <div className="overflow-y-auto flex-1">
          {/* Content */}
          <div className="px-6 py-6 space-y-6">
            {error && (
              <div className="p-3 bg-red-50 border border-red-200 rounded-lg">
                <p className="text-sm text-red-600">{error}</p>
              </div>
            )}

            {/* Board Cover */}
            <div>
              <label className="block text-sm font-semibold text-gray-900 mb-2">
                Board cover
              </label>
              <div className="relative">
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleCoverImageChange}
                  className="hidden"
                  id="cover-upload"
                  disabled={loading}
                />
                <label
                  htmlFor="cover-upload"
                  className="block w-32 h-32 bg-gray-100 rounded-xl cursor-pointer hover:bg-gray-200 transition-colors overflow-hidden"
                >
                  {coverImage ? (
                    <img
                      src={coverImage}
                      alt="Board cover"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center">
                      <Plus size={32} className="text-gray-400" />
                    </div>
                  )}
                </label>
              </div>
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-900 mb-2">
                Name
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  setError(null);
                }}
                className="w-full border border-gray-300 rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-transparent transition-all"
                placeholder="Board name"
                disabled={loading}
                maxLength={100}
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-900 mb-2">
                Description
              </label>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full border border-gray-300 rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-transparent transition-all resize-none"
                placeholder="What's your board about?"
                disabled={loading}
                rows={3}
                maxLength={500}
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="text-sm font-semibold text-gray-900">
                  Collaborators
                </label>
                <a
                  href="#"
                  className="text-sm text-gray-600 hover:text-gray-900"
                >
                  Learn more
                </a>
              </div>
              <div className="flex items-center space-x-3">
                <div className="w-12 h-12 bg-gray-200 rounded-full flex items-center justify-center">
                  <span className="text-gray-600 text-sm font-medium">You</span>
                </div>
                <button className="w-12 h-12 bg-gray-100 hover:bg-gray-200 rounded-full flex items-center justify-center transition-colors">
                  <Plus size={24} className="text-gray-600" />
                </button>
              </div>
            </div>

            <div>
              <h3 className="text-sm font-semibold text-gray-900 mb-3">
                Settings
              </h3>

              <div className="mb-4">
                <label className="flex items-start space-x-3 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={keepSecret}
                    onChange={(e) => setKeepSecret(e.target.checked)}
                    className="mt-1 w-5 h-5 text-red-600 border-gray-300 rounded focus:ring-red-500"
                    disabled={loading}
                  />
                  <div>
                    <div className="text-sm font-medium text-gray-900">
                      Keep this board secret
                    </div>
                    <div className="text-sm text-gray-600">
                      So only you and collaborators can see it.{" "}
                      <a href="#" className="text-gray-900 hover:underline">
                        Learn more
                      </a>
                    </div>
                  </div>
                </label>
              </div>

              <div>
                <label className="flex items-start space-x-3 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={personalization}
                    onChange={(e) => setPersonalization(e.target.checked)}
                    className="mt-1 w-5 h-5 text-red-600 border-gray-300 rounded focus:ring-red-500"
                    disabled={loading}
                  />
                  <div>
                    <div className="text-sm font-medium text-gray-900">
                      Personalization
                    </div>
                    <div className="text-sm text-gray-600">
                      Show Pins inspired by this board in your home feed.
                    </div>
                  </div>
                </label>
              </div>
            </div>

            <div className="border-t border-gray-200 pt-6">
              <h3 className="text-sm font-semibold text-gray-900 mb-2">
                Action
              </h3>
              <button
                onClick={handleDelete}
                className="text-sm font-medium text-red-600 hover:text-red-700 flex items-center space-x-2"
                disabled={loading}
              >
                <Trash2 size={16} />
                <span>Delete board</span>
              </button>
              <p className="text-xs text-gray-600 mt-2">
                You have 7 days to restore a deleted Board. After that, it will
                be permanently deleted.
              </p>
            </div>
          </div>
        </div>

        <div className="bg-white border-t border-gray-200 px-6 py-4 rounded-b-2xl shrink-0 z-10">
          <button
            onClick={handleSubmit}
            className="w-full bg-red-600 hover:bg-red-700 text-white px-6 py-3 rounded-full font-semibold transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            disabled={loading || !name.trim()}
          >
            {loading ? "Saving..." : "Done"}
          </button>
        </div>
      </div>
    </div>
  );
};

export default EditBoardModal;
