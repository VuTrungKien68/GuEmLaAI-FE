import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/app/contexts/AuthContext";
import { API_ENDPOINTS, getAuthHeaders } from "@/app/lib/api/config";
import {
  CATEGORY_DATA,
  COLOR_DATA,
  SIZE_DATA,
  SEASON_DATA,
  OCCASION_DATA,
  getColorHex,
  getColorDisplayName,
} from "./itemDataUtils";

interface SaveItemModalProps {
  isOpen: boolean;
  onClose: () => void;
  segmentedOutput: string | null;
  setSegmentedOutput: (value: string | null) => void;
  capturedImage: string | null;
  setCapturedImage: (value: string | null) => void;
  selectedCategory: string;
  setSelectedCategory: (value: string) => void;
  selectedSubCategory: string;
  setSelectedSubCategory: (value: string) => void;
  selectedSubCategoryVn: string;
  setSelectedSubCategoryVn: (value: string) => void;
  selectedCategoryCode: string;
  setSelectedCategoryCode: (value: string) => void;
  selectedSize: string;
  setSelectedSize: (value: string) => void;
  itemName: string;
  setItemName: (value: string) => void;
  itemDescription: string;
  setItemDescription: (value: string) => void;
  selectedColors: string[];
  setSelectedColors: (value: string[]) => void;
  selectedSeasons: string[];
  setSelectedSeasons: (value: string[]) => void;
  selectedSizes: string[];
  setSelectedSizes: (value: string[]) => void;
  selectedOccasions: string[];
  setSelectedOccasions: (value: string[]) => void;
  categoryDropdownOpen: boolean;
  setCategoryDropdownOpen: (value: boolean) => void;
  sizeDropdownOpen: boolean;
  setSizeDropdownOpen: (value: boolean) => void;
  colorDropdownOpen: boolean;
  setColorDropdownOpen: (value: boolean) => void;
  seasonDropdownOpen: boolean;
  setSeasonDropdownOpen: (value: boolean) => void;
  occasionDropdownOpen: boolean;
  setOccasionDropdownOpen: (value: boolean) => void;
  expandedCategories: string[];
  setExpandedCategories: (value: string[]) => void;
  resetForm: () => void;
}

export const SaveItemModal: React.FC<SaveItemModalProps> = ({
  isOpen,
  onClose,
  segmentedOutput,
  setSegmentedOutput,
  capturedImage,
  setCapturedImage,
  selectedCategory,
  setSelectedCategory,
  selectedSubCategory,
  setSelectedSubCategory,
  selectedSubCategoryVn,
  setSelectedSubCategoryVn,
  selectedCategoryCode,
  setSelectedCategoryCode,
  selectedSize,
  setSelectedSize,
  itemName,
  setItemName,
  itemDescription,
  setItemDescription,
  selectedColors,
  setSelectedColors,
  selectedSeasons,
  setSelectedSeasons,
  selectedSizes,
  setSelectedSizes,
  selectedOccasions,
  setSelectedOccasions,
  categoryDropdownOpen,
  setCategoryDropdownOpen,
  sizeDropdownOpen,
  setSizeDropdownOpen,
  colorDropdownOpen,
  setColorDropdownOpen,
  seasonDropdownOpen,
  setSeasonDropdownOpen,
  occasionDropdownOpen,
  setOccasionDropdownOpen,
  expandedCategories,
  setExpandedCategories,
  resetForm,
}) => {
  const { user } = useAuth();
  const router = useRouter();
  const [isSaving, setIsSaving] = useState(false);

  if (!isOpen) return null;

  const handleSave = async () => {
    if (
      !selectedCategory ||
      !selectedSubCategory ||
      !itemName.trim() ||
      !itemDescription.trim() ||
      selectedColors.length === 0 ||
      selectedSeasons.length === 0 ||
      selectedOccasions.length === 0
    ) {
      alert("Please fill in all required fields (Category, Name, Description, Colors, Seasons, and Occasions)");
      return;
    }

    if (!user?.id) {
      alert("Please login to save items to wardrobe");
      return;
    }

    if (!segmentedOutput) {
      alert("No image to save");
      return;
    }

    setIsSaving(true);

    try {
      const token = localStorage.getItem("accessToken");
      if (!token) {
        throw new Error("Authentication token not found. Please login again.");
      }

      const response = await fetch(segmentedOutput);
      const blob = await response.blob();

      const formData = new FormData();
      formData.append("UserId", user.id.toString());
      formData.append("CategoryName", selectedCategoryCode);
      formData.append("ImageFile", blob, `segmented-${Date.now()}.png`);
      formData.append("IsFavorite", "false");
      if (selectedSize) {
        formData.append("Size", selectedSize);
      }
      formData.append("ItemName", itemName.trim());
      formData.append("Comment", itemName.trim());

      if (itemDescription.trim()) {
        formData.append("Description", itemDescription.trim());
      }

      if (selectedColors.length > 0) {
        selectedColors.forEach((color) => {
          formData.append("Colors", color);
        });
      }

      if (selectedSizes.length > 0) {
        selectedSizes.forEach((size) => {
          formData.append("Sizes", size);
        });
      }

      if (selectedSeasons.length > 0) {
        selectedSeasons.forEach((season) => {
          formData.append("Seasons", season);
        });
      }

      if (selectedOccasions.length > 0) {
        // Deduplicate occasions before sending to API
        const uniqueOccasions = Array.from(new Set(selectedOccasions));
        uniqueOccasions.forEach((occasion) => {
          formData.append("Occasions", occasion);
        });
      }

      const apiResponse = await fetch(API_ENDPOINTS.ITEM.CREATE_ITEM, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
        },
        body: formData,
      });

      if (!apiResponse.ok) {
        const errorText = await apiResponse.text();
        throw new Error(errorText || "Failed to save item");
      }

      resetForm();
      setSegmentedOutput(null);
      setCapturedImage(null);
      alert("Item saved to wardrobe successfully!");
      router.push("/wardrobe?tab=Items");
    } catch (error) {
      console.error("Error saving to wardrobe:", error);
      alert(
        error instanceof Error
          ? error.message
          : "Failed to save item to wardrobe. Please try again."
      );
    } finally {
      setIsSaving(false);
    }
  };

  const closeModal = () => {
    onClose();
    setCategoryDropdownOpen(false);
    setSizeDropdownOpen(false);
    setColorDropdownOpen(false);
    setSeasonDropdownOpen(false);
    setOccasionDropdownOpen(false);
    setExpandedCategories([]);
  };

  const toggleCategory = (categoryName: string) => {
    setExpandedCategories(
      expandedCategories.includes(categoryName)
        ? expandedCategories.filter((c: string) => c !== categoryName)
        : [...expandedCategories, categoryName]
    );
  };

  const selectCategory = (mainCat: string, subCat: { name: string; category_code: string }) => {
    setSelectedCategory(mainCat);
    setSelectedSubCategory(subCat.name);
    setSelectedSubCategoryVn(subCat.name);
    setSelectedCategoryCode(subCat.category_code);
    setCategoryDropdownOpen(false);
  };

  const toggleColor = (color: string) => {
    setSelectedColors(
      selectedColors.includes(color)
        ? selectedColors.filter((c: string) => c !== color)
        : [...selectedColors, color]
    );
  };

  const toggleSeason = (season: string) => {
    setSelectedSeasons(
      selectedSeasons.includes(season)
        ? selectedSeasons.filter((s: string) => s !== season)
        : [...selectedSeasons, season]
    );
  };

  const toggleSize = (size: string) => {
    setSelectedSizes(
      selectedSizes.includes(size)
        ? selectedSizes.filter((s: string) => s !== size)
        : [...selectedSizes, size]
    );
  };

  const toggleOccasion = (occasion: string) => {
    setSelectedOccasions(
      selectedOccasions.includes(occasion)
        ? selectedOccasions.filter((o: string) => o !== occasion)
        : [...selectedOccasions, occasion]
    );
  };

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-base-100 rounded-2xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex justify-between items-center p-4 sm:p-6 border-b border-base-300">
          <h2 className="text-xl sm:text-2xl font-bold text-base-content">
            Save to Wardrobe
          </h2>
          <button
            onClick={closeModal}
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

        {/* Form */}
        <div className="p-4 sm:p-6 space-y-4">
          {/* Item Name */}
          <div>
            <label className="block text-sm font-medium text-base-content mb-2">
              Item Name *
            </label>
            <input
              type="text"
              value={itemName}
              onChange={(e) => setItemName(e.target.value)}
              className="w-full p-3 border border-base-300 rounded-lg bg-base-100 focus:outline-none focus:ring-2 focus:ring-accent"
              placeholder="Enter item name"
            />
          </div>

          {/* Description */}
          <div>
            <label className="block text-sm font-medium text-base-content mb-2">
              Description *
            </label>
            <textarea
              value={itemDescription}
              onChange={(e) => setItemDescription(e.target.value)}
              className="w-full p-3 border border-base-300 rounded-lg bg-base-100 focus:outline-none focus:ring-2 focus:ring-accent resize-none"
              rows={3}
              placeholder="Optional description"
            />
          </div>

          {/* Category Selection */}
          <div className="relative">
            <label className="block text-sm font-medium text-base-content mb-2">
              Category *
            </label>
            <button
              onClick={() => setCategoryDropdownOpen(!categoryDropdownOpen)}
              className="w-full p-3 border border-base-300 rounded-lg bg-base-100 hover:bg-base-200 transition-colors text-left flex justify-between items-center"
            >
              <span className={selectedCategory ? "text-base-content" : "text-base-content/60"}>
                {selectedCategory && selectedSubCategory
                  ? `${selectedCategory} - ${selectedSubCategory}`
                  : "Select category"}
              </span>
              <svg
                className={`w-5 h-5 transition-transform ${categoryDropdownOpen ? "rotate-180" : ""}`}
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
              </svg>
            </button>

            {categoryDropdownOpen && (
              <div className="absolute z-10 w-full mt-1 bg-base-100 border border-base-300 rounded-lg shadow-lg max-h-60 overflow-y-auto">
                {CATEGORY_DATA.map((cat) => (
                  <div key={cat.name}>
                    <button
                      onClick={() => toggleCategory(cat.name)}
                      className="w-full p-3 text-left hover:bg-base-200 transition-colors flex justify-between items-center border-b border-base-200 last:border-b-0"
                    >
                      <span className="font-medium">{cat.name}</span>
                      <svg
                        className={`w-4 h-4 transition-transform ${expandedCategories.includes(cat.name) ? "rotate-180" : ""}`}
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                      >
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                      </svg>
                    </button>

                    {expandedCategories.includes(cat.name) && (
                      <div className="bg-base-50">
                        {cat.subcategories.map((sub) => (
                          <button
                            key={sub.category_code}
                            onClick={() => selectCategory(cat.name, sub)}
                            className="w-full p-3 pl-6 text-left hover:bg-base-200 transition-colors text-sm"
                          >
                            {sub.name}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Size Selection */}
          <div className="relative">
            <label className="block text-sm font-medium text-base-content mb-2">
              Size (Optional)
            </label>
            <button
              onClick={() => setSizeDropdownOpen(!sizeDropdownOpen)}
              className="w-full p-3 border border-base-300 rounded-lg bg-base-100 hover:bg-base-200 transition-colors text-left flex justify-between items-center"
            >
              <span className={selectedSize ? "text-base-content" : "text-base-content/60"}>
                {selectedSize || "Select size"}
              </span>
              <svg
                className={`w-5 h-5 transition-transform ${sizeDropdownOpen ? "rotate-180" : ""}`}
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
              </svg>
            </button>

            {sizeDropdownOpen && (
              <div className="absolute z-10 w-full mt-1 bg-base-100 border border-base-300 rounded-lg shadow-lg max-h-40 overflow-y-auto">
                {SIZE_DATA.map((size) => (
                  <button
                    key={size}
                    onClick={() => {
                      setSelectedSize(size);
                      setSizeDropdownOpen(false);
                    }}
                    className="w-full p-3 text-left hover:bg-base-200 transition-colors"
                  >
                    {size}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Colors */}
          <div className="relative">
            <label className="block text-sm font-medium text-base-content mb-2">
              Colors *
            </label>
            {/* Selected Colors Chips */}
            {selectedColors.length > 0 && (
              <div className="flex flex-wrap gap-2 mb-2">
                {selectedColors.map((color) => (
                  <div
                    key={color}
                    className="flex items-center gap-1 px-2 py-1 bg-accent/10 border border-accent/20 rounded-full text-xs"
                  >
                    <div
                      className="w-3 h-3 rounded-full border border-base-300"
                      style={{ backgroundColor: getColorHex(color) }}
                    />
                    <span>{getColorDisplayName(color)}</span>
                    <button
                      onClick={() => toggleColor(color)}
                      className="ml-1 text-accent hover:text-accent/80"
                    >
                      ×
                    </button>
                  </div>
                ))}
              </div>
            )}
            <button
              onClick={() => setColorDropdownOpen(!colorDropdownOpen)}
              className="w-full p-3 border border-base-300 rounded-lg bg-base-100 hover:bg-base-200 transition-colors text-left flex justify-between items-center"
            >
              <span className={selectedColors.length > 0 ? "text-base-content" : "text-base-content/60"}>
                {selectedColors.length > 0
                  ? `${selectedColors.length} color${selectedColors.length > 1 ? 's' : ''} selected`
                  : "Select colors"}
              </span>
              <svg
                className={`w-5 h-5 transition-transform ${colorDropdownOpen ? "rotate-180" : ""}`}
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
              </svg>
            </button>

            {colorDropdownOpen && (
              <div className="absolute z-10 w-full mt-1 bg-base-100 border border-base-300 rounded-lg shadow-lg max-h-40 overflow-y-auto">
                {COLOR_DATA.map((color) => (
                  <button
                    key={color}
                    onClick={() => toggleColor(color)}
                    className="w-full p-3 text-left hover:bg-base-200 transition-colors flex items-center gap-3"
                  >
                    <div
                      className="w-4 h-4 rounded-full border border-base-300"
                      style={{ backgroundColor: getColorHex(color) }}
                    />
                    <span>{getColorDisplayName(color)}</span>
                    {selectedColors.includes(color) && (
                      <svg className="w-4 h-4 text-accent ml-auto" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                      </svg>
                    )}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Seasons */}
          <div className="relative">
            <label className="block text-sm font-medium text-base-content mb-2">
              Seasons *
            </label>
            {/* Selected Seasons Chips */}
            {selectedSeasons.length > 0 && (
              <div className="flex flex-wrap gap-2 mb-2">
                {selectedSeasons.map((season) => (
                  <div
                    key={season}
                    className="flex items-center gap-1 px-2 py-1 bg-success/10 border border-success/20 rounded-full text-xs"
                  >
                    <span>{season}</span>
                    <button
                      onClick={() => toggleSeason(season)}
                      className="ml-1 text-success hover:text-success/80"
                    >
                      ×
                    </button>
                  </div>
                ))}
              </div>
            )}
            <button
              onClick={() => setSeasonDropdownOpen(!seasonDropdownOpen)}
              className="w-full p-3 border border-base-300 rounded-lg bg-base-100 hover:bg-base-200 transition-colors text-left flex justify-between items-center"
            >
              <span className={selectedSeasons.length > 0 ? "text-base-content" : "text-base-content/60"}>
                {selectedSeasons.length > 0 ? `${selectedSeasons.length} season${selectedSeasons.length > 1 ? 's' : ''} selected` : "Select seasons"}
              </span>
              <svg
                className={`w-5 h-5 transition-transform ${seasonDropdownOpen ? "rotate-180" : ""}`}
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
              </svg>
            </button>

            {seasonDropdownOpen && (
              <div className="absolute z-10 w-full mt-1 bg-base-100 border border-base-300 rounded-lg shadow-lg max-h-40 overflow-y-auto">
                {SEASON_DATA.map((season) => (
                  <button
                    key={season}
                    onClick={() => toggleSeason(season)}
                    className="w-full p-3 text-left hover:bg-base-200 transition-colors flex items-center justify-between"
                  >
                    <span>{season}</span>
                    {selectedSeasons.includes(season) && (
                      <svg className="w-4 h-4 text-accent" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                      </svg>
                    )}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Occasions */}
          <div className="relative">
            <label className="block text-sm font-medium text-base-content mb-2">
              Occasions *
            </label>
            {/* Selected Occasions Chips */}
            {selectedOccasions.length > 0 && (
              <div className="flex flex-wrap gap-2 mb-2">
                {selectedOccasions.map((occasion) => (
                  <div
                    key={occasion}
                    className="flex items-center gap-1 px-2 py-1 bg-warning/10 border border-warning/20 rounded-full text-xs"
                  >
                    <span>{occasion}</span>
                    <button
                      onClick={() => toggleOccasion(occasion)}
                      className="ml-1 text-warning hover:text-warning/80"
                    >
                      ×
                    </button>
                  </div>
                ))}
              </div>
            )}
            <button
              onClick={() => setOccasionDropdownOpen(!occasionDropdownOpen)}
              className="w-full p-3 border border-base-300 rounded-lg bg-base-100 hover:bg-base-200 transition-colors text-left flex justify-between items-center"
            >
              <span className={selectedOccasions.length > 0 ? "text-base-content" : "text-base-content/60"}>
                {selectedOccasions.length > 0 ? `${selectedOccasions.length} occasion${selectedOccasions.length > 1 ? 's' : ''} selected` : "Select occasions"}
              </span>
              <svg
                className={`w-5 h-5 transition-transform ${occasionDropdownOpen ? "rotate-180" : ""}`}
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
              </svg>
            </button>

            {occasionDropdownOpen && (
              <div className="absolute z-10 w-full mt-1 bg-base-100 border border-base-300 rounded-lg shadow-lg max-h-40 overflow-y-auto">
                {OCCASION_DATA.map((occasion) => (
                  <button
                    key={occasion}
                    onClick={() => toggleOccasion(occasion)}
                    className="w-full p-3 text-left hover:bg-base-200 transition-colors flex items-center justify-between"
                  >
                    <span>{occasion}</span>
                    {selectedOccasions.includes(occasion) && (
                      <svg className="w-4 h-4 text-accent" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                      </svg>
                    )}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Actions */}
        <div className="flex gap-3 p-4 sm:p-6 border-t border-base-300">
          <button
            onClick={closeModal}
            className="flex-1 px-4 py-3 bg-base-300 hover:bg-base-300/80 text-base-content rounded-lg transition-colors font-semibold"
          >
            Cancel
          </button>
          <button
            onClick={handleSave}
            disabled={isSaving}
            className="flex-1 px-4 py-3 bg-gradient-to-r from-accent to-error hover:from-accent/90 hover:to-error/90 text-accent-content rounded-lg disabled:opacity-50 disabled:cursor-not-allowed transition-all font-semibold flex items-center justify-center gap-2"
          >
            {isSaving ? (
              <>
                <svg className="animate-spin h-5 w-5" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                </svg>
                Saving...
              </>
            ) : (
              "Save Item"
            )}
          </button>
        </div>
      </div>
    </div>
  );
};