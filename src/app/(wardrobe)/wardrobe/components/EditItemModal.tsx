"use client";

import React, { useState, useEffect, useRef } from "react";
import { X, Heart, Check } from "lucide-react";
import { Item } from "../../../types";
import { API_ENDPOINTS, getAuthHeaders } from "../../../lib/api/config";
import itemData from "@/../public/item.json";
import { useTheme } from "../../../contexts/ThemeContext";

interface EditItemModalProps {
  item: Item;
  isOpen: boolean;
  onClose: () => void;
  onUpdate: () => void; // Callback to refresh the items list
}

// Flatten category data helper (same as in additem page)
const flattenCategoryData = () => {
  const flattened: {
    name: string;
    subcategories: { name: string; category_code: string }[];
  }[] = [];
  const categories = itemData.category;

  Object.entries(categories).forEach(([mainCategory, items]) => {
    // Use the main category as is (already in Vietnamese from JSON)
    const formattedMainCategory = mainCategory;

    // Items is now an array of {name, category_code} objects
    const subcategories = items as { name: string; category_code: string }[];

    flattened.push({
      name: formattedMainCategory,
      subcategories,
    });
  });

  return flattened;
};

const CATEGORY_DATA = flattenCategoryData();
const COLOR_DATA = itemData.colors.map((c) => c.name);
const SIZE_DATA = itemData.sizes.women;
const SEASON_DATA = itemData.seasons;
// Deduplicate occasions - sometimes the JSON has duplicates
const OCCASION_DATA = Array.from(
  new Set((itemData.occasions as any[]).map((o) => o.name))
).sort();

// Helper function to get hex code for a color name
const getColorHex = (colorName: string): string => {
  const colorObj = itemData.colors.find(
    (c) => c.name.toLowerCase() === colorName.toLowerCase()
  );
  return colorObj?.hex || "#CCCCCC"; // Default gray if not found
};

// Helper function to get Vietnamese color name
const getColorDisplayName = (colorName: string): string => {
  const colorObj = itemData.colors.find(
    (c) => c.name.toLowerCase() === colorName.toLowerCase()
  );
  return colorObj?.name_vn || colorName; // Return Vietnamese name if available, fallback to English
};

const EditItemModal: React.FC<EditItemModalProps> = ({
  item,
  isOpen,
  onClose,
  onUpdate,
}) => {
  const { theme } = useTheme();
  const modalRef = useRef<HTMLDivElement>(null);

  const getTextColor = (isDark: boolean): string =>
    isDark ? "text-gray-100" : "text-gray-900";

  const getSecondaryTextColor = (isDark: boolean): string =>
    isDark ? "text-gray-300" : "text-gray-600";

  // Form states
  const [selectedCategory, setSelectedCategory] = useState("");
  const [selectedSubCategory, setSelectedSubCategory] = useState(
    item.categoryName
  );
  const [selectedCategoryCode, setSelectedCategoryCode] = useState("");
  const [selectedSubCategoryVn, setSelectedSubCategoryVn] = useState("");
  const [itemName, setItemName] = useState(item.comment || "");
  const [selectedSize, setSelectedSize] = useState(item.size);
  const [selectedColors, setSelectedColors] = useState<string[]>(
    item.itemColors || []
  );
  const [selectedSeasons, setSelectedSeasons] = useState<string[]>(
    item.itemSeasons || []
  );
  const [selectedOccasions, setSelectedOccasions] = useState<string[]>(
    item.itemOccasions || []
  );
  const [isFavorite, setIsFavorite] = useState(item.isFavorite);
  const [comment, setComment] = useState(item.comment || "");
  const [description, setDescription] = useState(item.description || "");

  // Dropdown states
  const [categoryDropdownOpen, setCategoryDropdownOpen] = useState(false);
  const [sizeDropdownOpen, setSizeDropdownOpen] = useState(false);
  const [colorDropdownOpen, setColorDropdownOpen] = useState(false);
  const [seasonDropdownOpen, setSeasonDropdownOpen] = useState(false);
  const [occasionDropdownOpen, setOccasionDropdownOpen] = useState(false);
  const [expandedCategories, setExpandedCategories] = useState<string[]>([]);

  // Loading state
  const [isSaving, setIsSaving] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  // Initialize category based on subcategory and auto-expand it
  useEffect(() => {
    // item.categoryName is actually the category_code (e.g., "bottom_Bodycon skirt")
    const categoryCode = item.categoryName;
    
    // Find the category that contains this category_code
    const category = CATEGORY_DATA.find((cat) =>
      cat.subcategories.some((sub) => sub.category_code === categoryCode)
    );
    
    if (category) {
      setSelectedCategory(category.name);
      // Auto-expand the category that contains the current subcategory
      setExpandedCategories([category.name]);
      
      // Find and set the subcategory
      const subcategory = category.subcategories.find(
        (sub) => sub.category_code === categoryCode
      );
      if (subcategory) {
        setSelectedSubCategory(subcategory.name);
        // Use the subcategory name directly as Vietnamese name (comes from response data)
        setSelectedSubCategoryVn(subcategory.name);
        setSelectedCategoryCode(categoryCode);
      }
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
  const handleCategorySelect = (
    categoryName: string,
    subcategory: string,
    categoryCode: string
  ) => {
    setSelectedCategory(categoryName);
    setSelectedSubCategory(subcategory);
    setSelectedCategoryCode(categoryCode);
    // Use subcategory name directly (comes from response data)
    setSelectedSubCategoryVn(subcategory);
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

  // Occasion handlers
  const toggleOccasionSelection = (occasion: string) => {
    setSelectedOccasions((prev) =>
      prev.includes(occasion)
        ? prev.filter((o) => o !== occasion)
        : [...prev, occasion]
    );
  };

  const removeOccasion = (occasion: string) => {
    setSelectedOccasions((prev) => prev.filter((o) => o !== occasion));
  };

  // Get subcategories for selected category
  const subcategories =
    CATEGORY_DATA.find((cat) => cat.name === selectedCategory)?.subcategories ||
    [];

  // Handle update
  const handleUpdate = async () => {
    if (!selectedSubCategory || !selectedSize || !itemName.trim()) {
      alert("Please fill in all required fields (Category, Size, and Name)");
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

      formData.append("CategoryName", selectedCategoryCode);
      formData.append("Size", selectedSize);
      formData.append("IsFavorite", isFavorite.toString());
      formData.append("ItemName", itemName.trim());
      formData.append("Comment", itemName.trim());

      // Add description if provided
      if (description.trim()) {
        formData.append("Description", description.trim());
      }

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

      // Add occasions if selected
      if (selectedOccasions.length > 0) {
        // Deduplicate occasions before sending to API
        const uniqueOccasions = Array.from(new Set(selectedOccasions));
        uniqueOccasions.forEach((occasion) => {
          formData.append("Occasions", occasion);
        });
      }

      console.log("📦 Updating item:", {
        ItemId: item.id,
        CategoryName: selectedCategoryCode,
        Size: selectedSize,
        ItemName: itemName.trim(),
        Comment: itemName.trim(),
        Description: description.trim(),
        Colors: selectedColors,
        Seasons: selectedSeasons,
        Occasions: selectedOccasions,
        IsFavorite: isFavorite,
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
        className={`rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto ${
          theme === "dark" ? "bg-gray-800" : "bg-white"
        }`}
      >
        {/* Header */}
        <div
          className={`sticky top-0 border-b px-6 py-4 flex items-center justify-between ${
            theme === "dark"
              ? "bg-gray-800 border-gray-700"
              : "bg-white border-gray-200"
          }`}
        >
          <h2
            className={`text-xl font-semibold ${getTextColor(
              theme === "dark"
            )}`}
          >
            Edit Item
          </h2>
          <button
            onClick={onClose}
            className={`transition-colors ${
              theme === "dark"
                ? "text-gray-400 hover:text-gray-300"
                : "text-gray-400 hover:text-gray-600"
            }`}
          >
            <X size={24} />
          </button>
        </div>

        {/* Content */}
        <div
          className={`p-6 space-y-6 ${
            theme === "dark" ? "bg-gray-800" : "bg-white"
          }`}
        >
          {/* Item Preview */}
          <div
            className={`flex items-center gap-4 p-4 rounded-xl ${
              theme === "dark" ? "bg-gray-700" : "bg-gray-50"
            }`}
          >
            {item.imageUrl ? (
              <img
                src={item.imageUrl}
                alt={item.categoryName}
                className="w-20 h-20 object-cover rounded-lg"
              />
            ) : (
              <div
                className={`w-20 h-20 rounded-lg flex items-center justify-center ${
                  theme === "dark" ? "bg-gray-600" : "bg-gray-300"
                }`}
              >
                <span
                  className={`text-xs ${
                    theme === "dark" ? "text-gray-400" : "text-gray-500"
                  }`}
                >
                  No Image
                </span>
              </div>
            )}
            <div className="flex-1">
              <h3 className={`font-semibold ${getTextColor(theme === "dark")}`}>
                {item.categoryName}
              </h3>
              <p
                className={`text-sm ${getSecondaryTextColor(theme === "dark")}`}
              >
                Item ID: {item.id}
              </p>
            </div>
          </div>

          {/* Favorite Toggle */}
          <div
            className={`flex items-center justify-between p-4 rounded-xl ${
              theme === "dark" ? "bg-gray-700" : "bg-gray-50"
            }`}
          >
            <div className="flex items-center gap-3">
              <Heart
                size={20}
                className={
                  isFavorite
                    ? "fill-red-500 text-red-500"
                    : theme === "dark"
                    ? "text-gray-400"
                    : "text-gray-400"
                }
              />
              <span className={`font-medium ${getTextColor(theme === "dark")}`}>
                Mark as Favorite
              </span>
            </div>
            <button
              onClick={() => setIsFavorite(!isFavorite)}
              className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                isFavorite
                  ? "bg-red-500"
                  : theme === "dark"
                  ? "bg-gray-600"
                  : "bg-gray-300"
              }`}
            >
              <span
                className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                  isFavorite ? "translate-x-6" : "translate-x-1"
                }`}
              />
            </button>
          </div>

          {/* Name Field */}
          <div>
            <label
              className={`block text-sm font-medium mb-2 ${getTextColor(
                theme === "dark"
              )}`}
            >
              Item Name *
            </label>
            <input
              type="text"
              value={itemName}
              onChange={(e) => setItemName(e.target.value.trim())}
              placeholder="Enter item name..."
              className={`w-full px-4 py-3 rounded-xl border transition-colors ${
                theme === "dark"
                  ? "bg-gray-700 border-gray-600 text-gray-100 placeholder-gray-400 focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                  : "bg-gray-50 border-gray-200 text-gray-900 placeholder-gray-400 focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
              } focus:outline-none`}
            />
            <div
              className={`text-xs mt-1 ${
                theme === "dark" ? "text-gray-400" : "text-gray-500"
              }`}
            >
              {itemName.length}/100
            </div>
          </div>

          {/* Category Selection with Expandable Subcategories */}
          <div>
            <label
              className={`block text-sm font-medium mb-2 ${getTextColor(
                theme === "dark"
              )}`}
            >
              Category *
            </label>
            <div className="relative">
              <button
                onClick={() => setCategoryDropdownOpen(!categoryDropdownOpen)}
                className={`w-full px-4 py-3 text-left rounded-xl hover:transition-colors flex justify-between items-center ${
                  theme === "dark"
                    ? "bg-gray-700 border border-gray-600 hover:bg-gray-600 text-gray-100"
                    : "bg-gray-50 border border-gray-200 hover:bg-gray-100 text-gray-900"
                }`}
              >
                <span
                  className={
                    selectedSubCategory
                      ? theme === "dark"
                        ? "text-gray-100"
                        : "text-gray-900"
                      : theme === "dark"
                      ? "text-gray-400"
                      : "text-gray-400"
                  }
                >
                  {selectedSubCategoryVn ||
                    selectedSubCategory ||
                    "Select category"}
                </span>
                <svg
                  className={`w-5 h-5 transition-transform ${
                    theme === "dark" ? "text-gray-400" : "text-gray-400"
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
                <div
                  className={`absolute z-10 w-full mt-2 rounded-xl shadow-lg max-h-80 overflow-y-auto ${
                    theme === "dark"
                      ? "bg-gray-700 border border-gray-600"
                      : "bg-white border border-gray-200"
                  }`}
                >
                  {CATEGORY_DATA.map((category) => {
                    const isExpanded = expandedCategories.includes(
                      category.name
                    );
                    return (
                      <div key={category.name}>
                        {/* Parent Category - Clickable to expand/collapse */}
                        <button
                          onClick={() => toggleCategoryExpansion(category.name)}
                          className={`w-full px-4 py-2.5 font-semibold border-b flex justify-between items-center transition-colors ${
                            theme === "dark"
                              ? "text-gray-100 bg-gray-600 border-gray-500 hover:bg-gray-500"
                              : "text-gray-700 bg-gray-50 border-gray-100 hover:bg-gray-100"
                          }`}
                        >
                          <span>{category.name}</span>
                          <svg
                            className={`w-5 h-5 transition-transform ${
                              theme === "dark"
                                ? "text-gray-300"
                                : "text-gray-500"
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
                              key={subcategory.category_code}
                              onClick={() =>
                                handleCategorySelect(
                                  category.name,
                                  subcategory.name,
                                  subcategory.category_code
                                )
                              }
                              className={`w-full px-6 py-2.5 text-left transition-colors ${
                                selectedSubCategory === subcategory.name
                                  ? theme === "dark"
                                    ? "bg-blue-900 text-blue-100 font-medium"
                                    : "bg-blue-50 text-blue-600 font-medium"
                                  : theme === "dark"
                                  ? "text-gray-100 hover:bg-gray-600"
                                  : "text-gray-700 hover:bg-gray-100"
                              }`}
                            >
                              {(subcategory as any).name_vn || subcategory.name}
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
            <label
              className={`block text-sm font-medium mb-2 ${getTextColor(
                theme === "dark"
              )}`}
            >
              Size *
            </label>
            <div className="relative">
              <button
                onClick={() => setSizeDropdownOpen(!sizeDropdownOpen)}
                className={`w-full px-4 py-3 text-left rounded-xl transition-colors ${
                  theme === "dark"
                    ? "bg-gray-700 border border-gray-600 hover:bg-gray-600 text-gray-100"
                    : "bg-gray-50 border border-gray-200 hover:bg-gray-100 text-gray-900"
                }`}
              >
                {selectedSize || "Select size"}
              </button>
              {sizeDropdownOpen && (
                <div
                  className={`absolute z-10 w-full mt-2 rounded-xl shadow-lg max-h-60 overflow-y-auto ${
                    theme === "dark"
                      ? "bg-gray-700 border border-gray-600"
                      : "bg-white border border-gray-200"
                  }`}
                >
                  {SIZE_DATA.map((size) => (
                    <button
                      key={size}
                      onClick={() => {
                        setSelectedSize(size);
                        setSizeDropdownOpen(false);
                      }}
                      className={`w-full px-4 py-3 text-left flex items-center justify-between transition-colors ${
                        theme === "dark"
                          ? "text-gray-100 hover:bg-gray-600"
                          : "text-gray-900 hover:bg-gray-50"
                      }`}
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
            <label
              className={`block text-sm font-medium mb-2 ${getTextColor(
                theme === "dark"
              )}`}
            >
              Colors (Optional)
            </label>
            <div className="relative">
              <button
                onClick={() => setColorDropdownOpen(!colorDropdownOpen)}
                className={`w-full px-4 py-3 text-left rounded-xl transition-colors ${
                  theme === "dark"
                    ? "bg-gray-700 border border-gray-600 hover:bg-gray-600 text-gray-100"
                    : "bg-gray-50 border border-gray-200 hover:bg-gray-100 text-gray-900"
                }`}
              >
                {selectedColors.length > 0
                  ? `${selectedColors.length} color${
                      selectedColors.length > 1 ? "s" : ""
                    } selected`
                  : "Select colors"}
              </button>
              {colorDropdownOpen && (
                <div
                  className={`absolute z-10 w-full mt-2 rounded-xl shadow-lg max-h-60 overflow-y-auto ${
                    theme === "dark"
                      ? "bg-gray-700 border border-gray-600"
                      : "bg-white border border-gray-200"
                  }`}
                >
                  {COLOR_DATA.map((color) => (
                    <button
                      key={color}
                      onClick={() => toggleColorSelection(color)}
                      className={`w-full px-4 py-3 text-left flex items-center justify-between transition-colors ${
                        theme === "dark"
                          ? "text-gray-100 hover:bg-gray-600"
                          : "text-gray-900 hover:bg-gray-50"
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <div
                          className="w-4 h-4 rounded-full border border-gray-400 flex-shrink-0"
                          style={{
                            backgroundColor: getColorHex(color),
                            borderColor:
                              getColorHex(color) === "transparent"
                                ? "#999"
                                : undefined,
                          }}
                        />
                        <span>{getColorDisplayName(color)}</span>
                      </div>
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
                    className={`inline-flex items-center gap-2 px-3 py-1 rounded-full text-sm ${
                      theme === "dark"
                        ? "bg-blue-900 text-blue-100"
                        : "bg-blue-100 text-blue-700"
                    }`}
                  >
                    <div
                      className="w-3 h-3 rounded-full border border-gray-400 flex-shrink-0"
                      style={{
                        backgroundColor: getColorHex(color),
                        borderColor:
                          getColorHex(color) === "transparent"
                            ? "#999"
                            : undefined,
                      }}
                    />
                    {getColorDisplayName(color)}
                    <button
                      onClick={() => removeColor(color)}
                      className={
                        theme === "dark"
                          ? "hover:text-blue-300"
                          : "hover:text-blue-900"
                      }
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
            <label
              className={`block text-sm font-medium mb-2 ${getTextColor(
                theme === "dark"
              )}`}
            >
              Seasons (Optional)
            </label>
            <div className="relative">
              <button
                onClick={() => setSeasonDropdownOpen(!seasonDropdownOpen)}
                className={`w-full px-4 py-3 text-left rounded-xl transition-colors ${
                  theme === "dark"
                    ? "bg-gray-700 border border-gray-600 hover:bg-gray-600 text-gray-100"
                    : "bg-gray-50 border border-gray-200 hover:bg-gray-100 text-gray-900"
                }`}
              >
                {selectedSeasons.length > 0
                  ? `${selectedSeasons.length} season${
                      selectedSeasons.length > 1 ? "s" : ""
                    } selected`
                  : "Select seasons"}
              </button>
              {seasonDropdownOpen && (
                <div
                  className={`absolute z-10 w-full mt-2 rounded-xl shadow-lg max-h-60 overflow-y-auto ${
                    theme === "dark"
                      ? "bg-gray-700 border border-gray-600"
                      : "bg-white border border-gray-200"
                  }`}
                >
                  {SEASON_DATA.map((season) => (
                    <button
                      key={season}
                      onClick={() => toggleSeasonSelection(season)}
                      className={`w-full px-4 py-3 text-left flex items-center justify-between transition-colors ${
                        theme === "dark"
                          ? "text-gray-100 hover:bg-gray-600"
                          : "text-gray-900 hover:bg-gray-50"
                      }`}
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
                    className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-sm ${
                      theme === "dark"
                        ? "bg-green-900 text-green-100"
                        : "bg-green-100 text-green-700"
                    }`}
                  >
                    {season}
                    <button
                      onClick={() => removeSeason(season)}
                      className={
                        theme === "dark"
                          ? "hover:text-green-300"
                          : "hover:text-green-900"
                      }
                    >
                      <X size={14} />
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* Description */}
          <div>
            <label
              className={`block text-sm font-medium mb-2 ${getTextColor(
                theme === "dark"
              )}`}
            >
              Description (Optional)
            </label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className={`w-full px-4 py-3 border rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none ${
                theme === "dark"
                  ? "bg-gray-700 border-gray-600 text-gray-100 placeholder-gray-400"
                  : "bg-gray-50 border-gray-200 text-gray-900 placeholder-gray-400"
              }`}
              rows={3}
              placeholder="Enter item description"
            />
          </div>

          {/* Occasions Selection */}
          <div>
            <label
              className={`block text-sm font-medium mb-2 ${getTextColor(
                theme === "dark"
              )}`}
            >
              Occasions (Optional)
            </label>
            <div className="relative">
              <button
                onClick={() => setOccasionDropdownOpen(!occasionDropdownOpen)}
                className={`w-full px-4 py-3 text-left rounded-xl transition-colors ${
                  theme === "dark"
                    ? "bg-gray-700 border border-gray-600 hover:bg-gray-600 text-gray-100"
                    : "bg-gray-50 border border-gray-200 hover:bg-gray-100 text-gray-900"
                }`}
              >
                {selectedOccasions.length > 0
                  ? `${selectedOccasions.length} occasion${
                      selectedOccasions.length > 1 ? "s" : ""
                    } selected`
                  : "Select occasions"}
              </button>
              {occasionDropdownOpen && (
                <div
                  className={`absolute z-10 w-full mt-2 rounded-xl shadow-lg max-h-60 overflow-y-auto ${
                    theme === "dark"
                      ? "bg-gray-700 border border-gray-600"
                      : "bg-white border border-gray-200"
                  }`}
                >
                  {OCCASION_DATA.map((occasion) => (
                    <button
                      key={occasion}
                      onClick={() => toggleOccasionSelection(occasion)}
                      className={`w-full px-4 py-3 text-left flex items-center justify-between transition-colors ${
                        theme === "dark"
                          ? "text-gray-100 hover:bg-gray-600"
                          : "text-gray-900 hover:bg-gray-50"
                      }`}
                    >
                      <span>{occasion}</span>
                      {selectedOccasions.includes(occasion) && (
                        <Check size={16} className="text-purple-500" />
                      )}
                    </button>
                  ))}
                </div>
              )}
            </div>
            {/* Selected Occasions Tags */}
            {selectedOccasions.length > 0 && (
              <div className="flex flex-wrap gap-2 mt-2">
                {selectedOccasions.map((occasion) => (
                  <span
                    key={occasion}
                    className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-sm ${
                      theme === "dark"
                        ? "bg-purple-900 text-purple-100"
                        : "bg-purple-100 text-purple-700"
                    }`}
                  >
                    {occasion}
                    <button
                      onClick={() => removeOccasion(occasion)}
                      className={
                        theme === "dark"
                          ? "hover:text-purple-300"
                          : "hover:text-purple-900"
                      }
                    >
                      <X size={14} />
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div
          className={`sticky bottom-0 border-t px-6 py-4 flex items-center justify-between gap-3 ${
            theme === "dark"
              ? "bg-gray-800 border-gray-700"
              : "bg-white border-gray-200"
          }`}
        >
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
              className={`px-6 py-2.5 rounded-xl transition-colors disabled:opacity-50 ${
                theme === "dark"
                  ? "text-gray-300 hover:bg-gray-700"
                  : "text-gray-700 hover:bg-gray-100"
              }`}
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
            <div
              className={`rounded-2xl p-6 max-w-md mx-4 shadow-2xl ${
                theme === "dark" ? "bg-gray-800" : "bg-white"
              }`}
            >
              <div className="flex items-center gap-3 mb-4">
                <div
                  className={`w-12 h-12 rounded-full flex items-center justify-center ${
                    theme === "dark" ? "bg-red-900" : "bg-red-100"
                  }`}
                >
                  <svg
                    className={`w-6 h-6 ${
                      theme === "dark" ? "text-red-400" : "text-red-600"
                    }`}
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
                  <h3
                    className={`text-lg font-semibold ${getTextColor(
                      theme === "dark"
                    )}`}
                  >
                    Delete Item
                  </h3>
                  <p
                    className={`text-sm ${getSecondaryTextColor(
                      theme === "dark"
                    )}`}
                  >
                    This action cannot be undone
                  </p>
                </div>
              </div>

              <p className={`mb-6 ${getSecondaryTextColor(theme === "dark")}`}>
                Are you sure you want to delete this item? All associated data
                (colors, seasons, sizes) will be permanently removed.
              </p>

              <div className="flex items-center justify-end gap-3">
                <button
                  onClick={() => setShowDeleteConfirm(false)}
                  disabled={isDeleting}
                  className={`px-4 py-2 rounded-lg transition-colors disabled:opacity-50 ${
                    theme === "dark"
                      ? "text-gray-300 hover:bg-gray-700"
                      : "text-gray-700 hover:bg-gray-100"
                  }`}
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
