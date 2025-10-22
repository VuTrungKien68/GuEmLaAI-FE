"use client";

import React, { useState, useEffect, useRef } from "react";
import { X, Heart, Check } from "lucide-react";
import { Item } from "../../../types";
import { API_ENDPOINTS, getAuthHeaders } from "../../../lib/api/config";
import itemData from "@/../public/item.json";

interface EditItemModalProps {
  item: Item;
  isOpen: boolean;
  onClose: () => void;
  onUpdate: () => void; // Callback to refresh the items list
}

// Flatten category data helper (same as in additem page)
const flattenCategoryData = () => {
  const categories: Array<{
    name: string;
    subcategories: string[];
  }> = [];

  Object.entries(itemData.category).forEach(([mainCat, subCats]) => {
    const subcategoryList: string[] = [];
    Object.values(subCats).forEach((items) => {
      if (Array.isArray(items)) {
        subcategoryList.push(...items);
      }
    });
    categories.push({
      name:
        mainCat.charAt(0).toUpperCase() + mainCat.slice(1).replace(/_/g, " "),
      subcategories: subcategoryList,
    });
  });

  return categories;
};

const CATEGORY_DATA = flattenCategoryData();
const COLOR_DATA = itemData.colors;
const SIZE_DATA = itemData.sizes.women;
const SEASON_DATA = itemData.seasons;

const EditItemModal: React.FC<EditItemModalProps> = ({
  item,
  isOpen,
  onClose,
  onUpdate,
}) => {
  const modalRef = useRef<HTMLDivElement>(null);

  // Form states
  const [selectedCategory, setSelectedCategory] = useState("");
  const [selectedSubCategory, setSelectedSubCategory] = useState(
    item.categoryName
  );
  const [selectedSize, setSelectedSize] = useState(item.size);
  const [selectedColors, setSelectedColors] = useState<string[]>(
    item.itemColors || []
  );
  const [selectedSeasons, setSelectedSeasons] = useState<string[]>(
    item.itemSeasons || []
  );
  const [isFavorite, setIsFavorite] = useState(item.isFavorite);
  const [comment, setComment] = useState(item.comment || "");

  // Dropdown states
  const [categoryDropdownOpen, setCategoryDropdownOpen] = useState(false);
  const [sizeDropdownOpen, setSizeDropdownOpen] = useState(false);
  const [colorDropdownOpen, setColorDropdownOpen] = useState(false);
  const [seasonDropdownOpen, setSeasonDropdownOpen] = useState(false);
  const [expandedCategories, setExpandedCategories] = useState<string[]>([]);

  // Loading state
  const [isSaving, setIsSaving] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  // Initialize category based on subcategory and auto-expand it
  useEffect(() => {
    const category = CATEGORY_DATA.find((cat) =>
      cat.subcategories.includes(item.categoryName)
    );
    if (category) {
      setSelectedCategory(category.name);
      // Auto-expand the category that contains the current subcategory
      setExpandedCategories([category.name]);
    }
  }, [item.categoryName]);

  // Toggle category expansion
  const toggleCategoryExpansion = (categoryName: string) => {
    setExpandedCategories((prev) =>
      prev.includes(categoryName)
        ? prev.filter((name) => name !== categoryName)
        : [...prev, categoryName]
    );
  };

  // Handle category selection
  const handleCategorySelect = (categoryName: string, subcategory: string) => {
    setSelectedCategory(categoryName);
    setSelectedSubCategory(subcategory);
    setCategoryDropdownOpen(false);
  };

  // Close modal on Escape key
  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    if (isOpen) {
      document.addEventListener("keydown", handleEscape);
      document.body.style.overflow = "hidden";
    }
    return () => {
      document.removeEventListener("keydown", handleEscape);
      document.body.style.overflow = "unset";
    };
  }, [isOpen, onClose]);

  // Handle click outside modal
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (modalRef.current && !modalRef.current.contains(e.target as Node)) {
        onClose();
      }
    };
    if (isOpen) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [isOpen, onClose]);

  // Color handlers
  const toggleColorSelection = (color: string) => {
    setSelectedColors((prev) =>
      prev.includes(color) ? prev.filter((c) => c !== color) : [...prev, color]
    );
  };

  const removeColor = (color: string) => {
    setSelectedColors((prev) => prev.filter((c) => c !== color));
  };

  // Season handlers
  const toggleSeasonSelection = (season: string) => {
    setSelectedSeasons((prev) =>
      prev.includes(season)
        ? prev.filter((s) => s !== season)
        : [...prev, season]
    );
  };

  const removeSeason = (season: string) => {
    setSelectedSeasons((prev) => prev.filter((s) => s !== season));
  };

  // Get subcategories for selected category
  const subcategories =
    CATEGORY_DATA.find((cat) => cat.name === selectedCategory)?.subcategories ||
    [];

  // Handle update
  const handleUpdate = async () => {
    if (!selectedSubCategory || !selectedSize) {
      alert("Please select category and size");
      return;
    }

    setIsSaving(true);

    try {
      const token = localStorage.getItem("accessToken");
      if (!token) {
        throw new Error("Authentication token not found. Please login again.");
      }

      // Create FormData for the update request
      const formData = new FormData();

      formData.append("CategoryName", selectedSubCategory);
      formData.append("Size", selectedSize);
      formData.append("IsFavorite", isFavorite.toString());
      formData.append("Comment", comment);

      // Add colors if selected
      if (selectedColors.length > 0) {
        selectedColors.forEach((color) => {
          formData.append("Colors", color);
        });
      }

      // Add seasons if selected
      if (selectedSeasons.length > 0) {
        selectedSeasons.forEach((season) => {
          formData.append("Seasons", season);
        });
      }

      console.log("📦 Updating item:", {
        ItemId: item.id,
        CategoryName: selectedSubCategory,
        Size: selectedSize,
        Colors: selectedColors,
        Seasons: selectedSeasons,
        IsFavorite: isFavorite,
        Comment: comment,
      });

      // Call update API
      const response = await fetch(API_ENDPOINTS.ITEM.UPDATE_ITEM(item.id), {
        method: "PUT",
        headers: {
          Authorization: `Bearer ${token}`,
        },
        body: formData,
      });

      if (!response.ok) {
        const errorText = await response.text();
        console.error("Update error:", errorText);
        throw new Error(`Failed to update item: ${response.statusText}`);
      }

      alert("Item updated successfully!");
      onUpdate(); // Refresh the items list
      onClose();
    } catch (error) {
      console.error("Error updating item:", error);
      alert(error instanceof Error ? error.message : "Failed to update item");
    } finally {
      setIsSaving(false);
    }
  };

  // Handle delete
  const handleDelete = async () => {
    setIsDeleting(true);

    try {
      const token = localStorage.getItem("accessToken");
      if (!token) {
        throw new Error("Authentication token not found. Please login again.");
      }

      console.log("🗑️ Deleting item:", item.id);

      // Call delete API
      const response = await fetch(API_ENDPOINTS.ITEM.DELETE_ITEM(item.id), {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (!response.ok) {
        const errorText = await response.text();
        console.error("Delete error:", errorText);
        throw new Error(`Failed to delete item: ${response.statusText}`);
      }

      alert("Item deleted successfully!");
      onUpdate(); // Refresh the items list
      onClose();
    } catch (error) {
      console.error("Error deleting item:", error);
      alert(error instanceof Error ? error.message : "Failed to delete item");
    } finally {
      setIsDeleting(false);
      setShowDeleteConfirm(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 backdrop-blur-sm bg-opacity-50 z-50 flex items-center justify-center p-4">
      <div
        ref={modalRef}
        className="bg-white rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto"
      >
        {/* Header */}
        <div className="sticky top-0 bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between">
          <h2 className="text-xl font-semibold text-gray-900">Edit Item</h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 transition-colors"
          >
            <X size={24} />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-6">
          {/* Item Preview */}
          <div className="flex items-center gap-4 p-4 bg-gray-50 rounded-xl">
            {item.imageUrl ? (
              <img
                src={item.imageUrl}
                alt={item.categoryName}
                className="w-20 h-20 object-cover rounded-lg"
              />
            ) : (
              <div className="w-20 h-20 bg-gray-300 rounded-lg flex items-center justify-center">
                <span className="text-gray-500 text-xs">No Image</span>
              </div>
            )}
            <div className="flex-1">
              <h3 className="font-semibold text-gray-900">
                {item.categoryName}
              </h3>
              <p className="text-sm text-gray-500">Item ID: {item.id}</p>
            </div>
          </div>

          {/* Favorite Toggle */}
          <div className="flex items-center justify-between p-4 bg-gray-50 rounded-xl">
            <div className="flex items-center gap-3">
              <Heart
                size={20}
                className={
                  isFavorite ? "fill-red-500 text-red-500" : "text-gray-400"
                }
              />
              <span className="font-medium text-gray-900">
                Mark as Favorite
              </span>
            </div>
            <button
              onClick={() => setIsFavorite(!isFavorite)}
              className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                isFavorite ? "bg-red-500" : "bg-gray-300"
              }`}
            >
              <span
                className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                  isFavorite ? "translate-x-6" : "translate-x-1"
                }`}
              />
            </button>
          </div>

          {/* Category Selection with Expandable Subcategories */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Category *
            </label>
            <div className="relative">
              <button
                onClick={() => setCategoryDropdownOpen(!categoryDropdownOpen)}
                className="w-full px-4 py-3 text-left bg-gray-50 border border-gray-200 rounded-xl hover:bg-gray-100 transition-colors flex justify-between items-center"
              >
                <span
                  className={
                    selectedSubCategory ? "text-gray-900" : "text-gray-400"
                  }
                >
                  {selectedSubCategory || "Select category"}
                </span>
                <svg
                  className={`w-5 h-5 text-gray-400 transition-transform ${
                    categoryDropdownOpen ? "rotate-180" : ""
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

              {/* Category Dropdown Menu with Expandable Subcategories */}
              {categoryDropdownOpen && (
                <div className="absolute z-10 w-full mt-2 bg-white border border-gray-200 rounded-xl shadow-lg max-h-80 overflow-y-auto">
                  {CATEGORY_DATA.map((category) => {
                    const isExpanded = expandedCategories.includes(
                      category.name
                    );
                    return (
                      <div key={category.name}>
                        {/* Parent Category - Clickable to expand/collapse */}
                        <button
                          onClick={() => toggleCategoryExpansion(category.name)}
                          className="w-full px-4 py-2.5 font-semibold text-gray-700 bg-gray-50 border-b hover:bg-gray-100 transition-colors flex justify-between items-center"
                        >
                          <span>{category.name}</span>
                          <svg
                            className={`w-5 h-5 text-gray-500 transition-transform ${
                              isExpanded ? "rotate-180" : ""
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

                        {/* Subcategories - Only shown when expanded */}
                        {isExpanded &&
                          category.subcategories.map((subcategory) => (
                            <button
                              key={subcategory}
                              onClick={() =>
                                handleCategorySelect(category.name, subcategory)
                              }
                              className={`w-full px-6 py-2.5 text-left hover:bg-gray-100 transition-colors ${
                                selectedSubCategory === subcategory
                                  ? "bg-blue-50 text-blue-600 font-medium"
                                  : "text-gray-700"
                              }`}
                            >
                              {subcategory}
                            </button>
                          ))}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Size Selection */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Size *
            </label>
            <div className="relative">
              <button
                onClick={() => setSizeDropdownOpen(!sizeDropdownOpen)}
                className="w-full px-4 py-3 text-left bg-gray-50 border border-gray-200 rounded-xl hover:bg-gray-100 transition-colors"
              >
                {selectedSize || "Select size"}
              </button>
              {sizeDropdownOpen && (
                <div className="absolute z-10 w-full mt-2 bg-white border border-gray-200 rounded-xl shadow-lg max-h-60 overflow-y-auto">
                  {SIZE_DATA.map((size) => (
                    <button
                      key={size}
                      onClick={() => {
                        setSelectedSize(size);
                        setSizeDropdownOpen(false);
                      }}
                      className="w-full px-4 py-3 text-left hover:bg-gray-50 transition-colors flex items-center justify-between"
                    >
                      <span>{size}</span>
                      {selectedSize === size && (
                        <Check size={16} className="text-blue-500" />
                      )}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Color Selection */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Colors (Optional)
            </label>
            <div className="relative">
              <button
                onClick={() => setColorDropdownOpen(!colorDropdownOpen)}
                className="w-full px-4 py-3 text-left bg-gray-50 border border-gray-200 rounded-xl hover:bg-gray-100 transition-colors"
              >
                {selectedColors.length > 0
                  ? `${selectedColors.length} color${
                      selectedColors.length > 1 ? "s" : ""
                    } selected`
                  : "Select colors"}
              </button>
              {colorDropdownOpen && (
                <div className="absolute z-10 w-full mt-2 bg-white border border-gray-200 rounded-xl shadow-lg max-h-60 overflow-y-auto">
                  {COLOR_DATA.map((color) => (
                    <button
                      key={color}
                      onClick={() => toggleColorSelection(color)}
                      className="w-full px-4 py-3 text-left hover:bg-gray-50 transition-colors flex items-center justify-between"
                    >
                      <span>{color}</span>
                      {selectedColors.includes(color) && (
                        <Check size={16} className="text-blue-500" />
                      )}
                    </button>
                  ))}
                </div>
              )}
            </div>
            {/* Selected Colors Tags */}
            {selectedColors.length > 0 && (
              <div className="flex flex-wrap gap-2 mt-2">
                {selectedColors.map((color) => (
                  <span
                    key={color}
                    className="inline-flex items-center gap-1 px-3 py-1 bg-blue-100 text-blue-700 rounded-full text-sm"
                  >
                    {color}
                    <button
                      onClick={() => removeColor(color)}
                      className="hover:text-blue-900"
                    >
                      <X size={14} />
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* Season Selection */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Seasons (Optional)
            </label>
            <div className="relative">
              <button
                onClick={() => setSeasonDropdownOpen(!seasonDropdownOpen)}
                className="w-full px-4 py-3 text-left bg-gray-50 border border-gray-200 rounded-xl hover:bg-gray-100 transition-colors"
              >
                {selectedSeasons.length > 0
                  ? `${selectedSeasons.length} season${
                      selectedSeasons.length > 1 ? "s" : ""
                    } selected`
                  : "Select seasons"}
              </button>
              {seasonDropdownOpen && (
                <div className="absolute z-10 w-full mt-2 bg-white border border-gray-200 rounded-xl shadow-lg max-h-60 overflow-y-auto">
                  {SEASON_DATA.map((season) => (
                    <button
                      key={season}
                      onClick={() => toggleSeasonSelection(season)}
                      className="w-full px-4 py-3 text-left hover:bg-gray-50 transition-colors flex items-center justify-between"
                    >
                      <span>{season}</span>
                      {selectedSeasons.includes(season) && (
                        <Check size={16} className="text-green-500" />
                      )}
                    </button>
                  ))}
                </div>
              )}
            </div>
            {/* Selected Seasons Tags */}
            {selectedSeasons.length > 0 && (
              <div className="flex flex-wrap gap-2 mt-2">
                {selectedSeasons.map((season) => (
                  <span
                    key={season}
                    className="inline-flex items-center gap-1 px-3 py-1 bg-green-100 text-green-700 rounded-full text-sm"
                  >
                    {season}
                    <button
                      onClick={() => removeSeason(season)}
                      className="hover:text-green-900"
                    >
                      <X size={14} />
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* Comment */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Comment (Optional)
            </label>
            <textarea
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Add any notes or description..."
              rows={3}
              className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
            />
          </div>
        </div>

        {/* Footer */}
        <div className="sticky bottom-0 bg-white border-t border-gray-200 px-6 py-4 flex items-center justify-between gap-3">
          {/* Delete Button - Left side */}
          <button
            onClick={() => setShowDeleteConfirm(true)}
            disabled={isSaving || isDeleting}
            className="px-6 py-2.5 bg-red-500 text-white rounded-xl hover:bg-red-600 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
          >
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
                d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
              />
            </svg>
            Delete
          </button>

          {/* Cancel & Save - Right side */}
          <div className="flex items-center gap-3">
            <button
              onClick={onClose}
              disabled={isSaving || isDeleting}
              className="px-6 py-2.5 text-gray-700 hover:bg-gray-100 rounded-xl transition-colors disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              onClick={handleUpdate}
              disabled={
                isSaving || isDeleting || !selectedSubCategory || !selectedSize
              }
              className="px-6 py-2.5 bg-blue-500 text-white rounded-xl hover:bg-blue-600 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isSaving ? "Saving..." : "Save Changes"}
            </button>
          </div>
        </div>

        {/* Delete Confirmation Modal */}
        {showDeleteConfirm && (
          <div className="absolute inset-0 backdrop-blur-sm bg-opacity-50 flex items-center justify-center z-10 rounded-2xl">
            <div className="bg-white rounded-2xl p-6 max-w-md mx-4 shadow-2xl">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-12 h-12 bg-red-100 rounded-full flex items-center justify-center">
                  <svg
                    className="w-6 h-6 text-red-600"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
                    />
                  </svg>
                </div>
                <div>
                  <h3 className="text-lg font-semibold text-gray-900">
                    Delete Item
                  </h3>
                  <p className="text-sm text-gray-600">
                    This action cannot be undone
                  </p>
                </div>
              </div>

              <p className="text-gray-700 mb-6">
                Are you sure you want to delete this item? All associated data
                (colors, seasons, sizes) will be permanently removed.
              </p>

              <div className="flex items-center justify-end gap-3">
                <button
                  onClick={() => setShowDeleteConfirm(false)}
                  disabled={isDeleting}
                  className="px-4 py-2 text-gray-700 hover:bg-gray-100 rounded-lg transition-colors disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  onClick={handleDelete}
                  disabled={isDeleting}
                  className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
                >
                  {isDeleting ? (
                    <>
                      <svg
                        className="animate-spin h-4 w-4"
                        xmlns="http://www.w3.org/2000/svg"
                        fill="none"
                        viewBox="0 0 24 24"
                      >
                        <circle
                          className="opacity-25"
                          cx="12"
                          cy="12"
                          r="10"
                          stroke="currentColor"
                          strokeWidth="4"
                        ></circle>
                        <path
                          className="opacity-75"
                          fill="currentColor"
                          d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                        ></path>
                      </svg>
                      Deleting...
                    </>
                  ) : (
                    "Delete Item"
                  )}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default EditItemModal;
