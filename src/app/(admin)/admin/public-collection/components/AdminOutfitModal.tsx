"use client";

import React, { useState, useEffect } from "react";
import { X, Upload, Image as ImageIcon } from "lucide-react";
import {
  adminCreateOutfit,
  adminUpdateOutfit,
} from "@/app/lib/api/publicCollection";
import { PublicOutfitResponse } from "@/app/types/publicCollection";
import itemData from "@/../public/item.json";

const SEASON_DATA = itemData.seasons;

interface AdminOutfitModalProps {
  isOpen: boolean;
  onClose: () => void;
  outfit: PublicOutfitResponse | null;
  onSaved: () => void;
  token: string;
}

export const AdminOutfitModal: React.FC<AdminOutfitModalProps> = ({
  isOpen,
  onClose,
  outfit,
  onSaved,
  token,
}) => {
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [isActive, setIsActive] = useState(true);
  const [displayOrder, setDisplayOrder] = useState(0);
  const [selectedSeasons, setSelectedSeasons] = useState<string[]>([]);
  const [seasonDropdownOpen, setSeasonDropdownOpen] = useState(false);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (outfit) {
      setName(outfit.name);
      setDescription(outfit.description || "");
      setIsActive(outfit.isActive);
      setDisplayOrder(outfit.displayOrder);
      setSelectedSeasons(outfit.seasons || []);
      setImagePreview(outfit.imageUrl);
    } else {
      resetForm();
    }
  }, [outfit]);

  const resetForm = () => {
    setName("");
    setDescription("");
    setIsActive(true);
    setDisplayOrder(0);
    setSelectedSeasons([]);
    setImageFile(null);
    setImagePreview(null);
  };

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setImageFile(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setImagePreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const toggleSeason = (season: string) => {
    setSelectedSeasons((prev) =>
      prev.includes(season)
        ? prev.filter((s) => s !== season)
        : [...prev, season]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!name.trim()) {
      alert("Please enter outfit name");
      return;
    }

    if (!outfit && !imageFile) {
      alert("Please select an image");
      return;
    }

    setIsSaving(true);

    try {
      if (outfit) {
        // Update existing outfit
        await adminUpdateOutfit(
          outfit.id,
          {
            name,
            description,
            isActive,
            displayOrder,
            seasons: selectedSeasons,
            imageFile: imageFile || undefined,
          },
          token
        );
      } else {
        // Create new outfit
        await adminCreateOutfit(
          {
            name,
            description,
            imageFile: imageFile!,
            isActive,
            displayOrder,
            seasons: selectedSeasons,
          },
          token
        );
      }

      onSaved();
    } catch (error) {
      alert(error instanceof Error ? error.message : "Failed to save outfit");
    } finally {
      setIsSaving(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-base-100 rounded-3xl max-w-2xl w-full max-h-[90vh] overflow-hidden shadow-2xl border border-base-300">
        {/* Header */}
        <div className="sticky top-0 bg-base-100 border-b border-base-300 px-6 py-4 flex items-center justify-between z-10">
          <h2 className="text-2xl font-bold text-base-content">
            {outfit ? "Edit Outfit" : "Create New Outfit"}
          </h2>
          <button onClick={onClose} className="btn btn-ghost btn-circle">
            <X className="w-6 h-6" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-6 overflow-y-auto max-h-[calc(90vh-180px)]">
          {/* Image Upload */}
          <div className="form-control mb-6">
            <label className="label">
              <span className="label-text font-semibold">Outfit Image *</span>
            </label>
            <div className="relative">
              <input
                type="file"
                accept="image/*"
                onChange={handleImageChange}
                className="hidden"
                id="outfit-image"
              />
              <label
                htmlFor="outfit-image"
                className="btn btn-outline w-full h-48 flex flex-col items-center justify-center gap-2 cursor-pointer hover:border-accent"
              >
                {imagePreview ? (
                  <img
                    src={imagePreview}
                    alt="Preview"
                    className="w-full h-full object-contain"
                  />
                ) : (
                  <>
                    <Upload className="w-8 h-8" />
                    <span>Click to upload image</span>
                  </>
                )}
              </label>
            </div>
          </div>

          {/* Name */}
          <div className="form-control mb-4">
            <label className="label">
              <span className="label-text font-semibold">Name *</span>
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="input input-bordered"
              placeholder="e.g., Summer Casual Look"
              required
            />
          </div>

          {/* Description */}
          <div className="form-control mb-4">
            <label className="label">
              <span className="label-text font-semibold">Description</span>
            </label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="textarea textarea-bordered h-24"
              placeholder="Brief description of this outfit..."
            />
          </div>

          {/* Display Order */}
          <div className="form-control mb-4">
            <label className="label">
              <span className="label-text font-semibold">Display Order</span>
            </label>
            <input
              type="number"
              value={displayOrder}
              onChange={(e) => setDisplayOrder(parseInt(e.target.value))}
              className="input input-bordered"
              min="0"
            />
            <label className="label">
              <span className="label-text-alt">Lower numbers appear first</span>
            </label>
          </div>

          {/* Seasons */}
          <div className="form-control mb-4">
            <label className="label">
              <span className="label-text font-semibold">Seasons</span>
            </label>
            
            {selectedSeasons.length > 0 && (
              <div className="flex flex-wrap gap-2 mb-3">
                {selectedSeasons.map((season) => (
                  <span
                    key={season}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-accent/20 text-accent-content text-sm font-semibold rounded-full"
                  >
                    {season}
                    <button
                      type="button"
                      onClick={() => toggleSeason(season)}
                      className="hover:bg-accent/30 rounded-full p-0.5 transition-colors"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </span>
                ))}
              </div>
            )}

            <div className="relative">
              <button
                type="button"
                onClick={() => setSeasonDropdownOpen(!seasonDropdownOpen)}
                className="w-full px-4 py-3 text-left border-2 rounded-xl focus:outline-none focus:ring-2 focus:ring-accent flex justify-between items-center transition-all bg-base-100 border-base-300 hover:border-base-content/30"
              >
                <span className="font-medium">
                  {selectedSeasons.length > 0
                    ? `${selectedSeasons.length} season(s) selected`
                    : "Select seasons"}
                </span>
                <svg
                  className={`w-5 h-5 transition-transform ${
                    seasonDropdownOpen ? "rotate-180" : ""
                  }`}
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M19 9l-7 7-7-7"
                  />
                </svg>
              </button>

              {seasonDropdownOpen && (
                <div className="absolute z-50 w-full mt-2 bg-base-100 border-2 border-base-300 rounded-xl shadow-2xl overflow-hidden">
                  <div className="max-h-64 overflow-y-auto">
                    {SEASON_DATA.map((season) => (
                      <button
                        key={season}
                        type="button"
                        onClick={() => toggleSeason(season)}
                        className={`w-full px-4 py-3 text-left transition-all flex items-center justify-between border-b border-base-300 last:border-b-0 ${
                          selectedSeasons.includes(season)
                            ? "bg-accent/20 text-accent-content font-semibold"
                            : "hover:bg-base-200"
                        }`}
                      >
                        <span>{season}</span>
                        {selectedSeasons.includes(season) && (
                          <svg
                            className="w-5 h-5"
                            fill="none"
                            viewBox="0 0 24 24"
                            stroke="currentColor"
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              strokeWidth={2}
                              d="M5 13l4 4L19 7"
                            />
                          </svg>
                        )}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Is Active */}
          <div className="form-control mb-6">
            <label className="label cursor-pointer justify-start gap-4">
              <input
                type="checkbox"
                checked={isActive}
                onChange={(e) => setIsActive(e.target.checked)}
                className="checkbox checkbox-accent"
              />
              <div>
                <span className="label-text font-semibold">Active</span>
                <p className="text-sm text-base-content/60">
                  Show this outfit on the homepage
                </p>
              </div>
            </label>
          </div>

          {/* Actions */}
          <div className="flex gap-3">
            <button
              type="button"
              onClick={onClose}
              className="btn btn-ghost flex-1"
              disabled={isSaving}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="btn btn-accent flex-1"
              disabled={isSaving}
            >
              {isSaving ? (
                <>
                  <span className="loading loading-spinner loading-sm"></span>
                  Saving...
                </>
              ) : outfit ? (
                "Update Outfit"
              ) : (
                "Create Outfit"
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};