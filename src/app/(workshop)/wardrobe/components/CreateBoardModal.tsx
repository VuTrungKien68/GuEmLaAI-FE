"use client";

import React from "react";
import { API_ENDPOINTS, getAuthHeaders } from "../../../lib/api/config";

interface CreateBoardModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
}

const CreateBoardModal: React.FC<CreateBoardModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
}) => {
  const [name, setName] = React.useState("");
  const [description, setDescription] = React.useState("");
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  if (!isOpen) return null;

  const handleSubmit = async () => {
    if (!name.trim()) {
      setError("Board name is required");
      return;
    }

    setLoading(true);
    setError(null);

    try {
      // Get token from localStorage
      const token = localStorage.getItem("accessToken");

      if (!token) {
        setError("You must be logged in to create a board");
        setLoading(false);
        return;
      }

      const response = await fetch(API_ENDPOINTS.BOARD.CREATE_BOARD, {
        method: "POST",
        headers: getAuthHeaders(token),
        body: JSON.stringify({
          title: name,
          description: description || null,
        }),
      });

      if (!response.ok) {
        let errorMessage;
        try {
          const errorData = await response.json();
          errorMessage =
            errorData?.error || errorData?.message || "Failed to create board";
        } catch {
          errorMessage = `Failed to create board: ${response.statusText}`;
        }
        setError(errorMessage);
        console.error("Error creating board:", errorMessage);
        return;
      }

      const data = await response.json();
      console.log("Board created ✅", data);

      // Call onSuccess callback to refresh board list BEFORE closing
      if (onSuccess) {
        console.log("🔄 Calling onSuccess to refresh boards...");
        await onSuccess();
        console.log("✅ Board list refreshed");
      }

      // Clear form and close modal on success
      setName("");
      setDescription("");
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
    <div className="fixed inset-0 backdrop-blur-sm bg-opacity-50 flex items-center justify-center z-50 backdrop-blur-sm">
      <div className="bg-white rounded-xl shadow-2xl p-6 w-96 max-w-full mx-4">
        <h2 className="text-xl font-bold mb-4 text-gray-900">Create Board</h2>

        {/* Error Message */}
        {error && (
          <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg">
            <p className="text-sm text-red-600">{error}</p>
          </div>
        )}

        {/* Name Input */}
        <div className="mb-4">
          <label className="block mb-2 text-sm font-medium text-gray-700">
            Name <span className="text-red-500">*</span>
          </label>
          <input
            type="text"
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              setError(null); // Clear error when user types
            }}
            className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-cyan-500 focus:border-transparent transition-all"
            placeholder="e.g., Summer Fashion 2025"
            disabled={loading}
            maxLength={100}
          />
          <p className="text-xs text-gray-500 mt-1">
            {name.length}/100 characters
          </p>
        </div>

        {/* Description Input */}
        <div className="mb-6">
          <label className="block mb-2 text-sm font-medium text-gray-700">
            Description <span className="text-gray-400">(optional)</span>
          </label>
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-cyan-500 focus:border-transparent transition-all resize-none"
            placeholder="Add a description to help organize your ideas..."
            disabled={loading}
            rows={3}
            maxLength={500}
          />
          <p className="text-xs text-gray-500 mt-1">
            {description.length}/500 characters
          </p>
        </div>

        {/* Action Buttons */}
        <div className="flex justify-end space-x-3">
          <button
            className="px-5 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors font-medium disabled:opacity-50 disabled:cursor-not-allowed"
            onClick={() => {
              if (!loading) {
                setName("");
                setDescription("");
                setError(null);
                onClose();
              }
            }}
            disabled={loading}
          >
            Cancel
          </button>
          <button
            className="px-5 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors font-medium disabled:opacity-50 disabled:cursor-not-allowed flex items-center space-x-2"
            onClick={handleSubmit}
            disabled={loading || !name.trim()}
          >
            {loading ? (
              <>
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                <span>Creating...</span>
              </>
            ) : (
              <span>Create Board</span>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};

export default CreateBoardModal;
