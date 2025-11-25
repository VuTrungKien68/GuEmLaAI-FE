"use client";

import React, { useState, useEffect } from "react";
import { X, Search, Loader } from "lucide-react";
import API_ENDPOINTS from "@/app/lib/api/config";
import { getAuthHeaders } from "@/app/lib/api/config";

type SelectType = "item" | "outfit";

interface Item {
  id: number;
  categoryName: string;
  imagePreview: string;
  imageUrl?: string;
  [key: string]: any;
}

interface OutfitItem {
  id: number;
  name: string;
  imagePreview: string;
  src?: string;
  [key: string]: any;
}

interface SelectGarmentModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelect: (type: SelectType, item: Item | OutfitItem) => void;
  eventName?: string;
}

const SelectGarmentModal: React.FC<SelectGarmentModalProps> = ({
  isOpen,
  onClose,
  onSelect,
  eventName = "Event",
}) => {
  // Tab state
  const [selectType, setSelectType] = useState<SelectType>("item");

  // Database items state
  const [dbItems, setDbItems] = useState<Item[]>([]);
  const [isLoadingItems, setIsLoadingItems] = useState(false);
  const [itemSearchQuery, setItemSearchQuery] = useState("");

  // Database outfits state
  const [dbOutfits, setDbOutfits] = useState<OutfitItem[]>([]);
  const [isLoadingOutfits, setIsLoadingOutfits] = useState(false);
  const [outfitSearchQuery, setOutfitSearchQuery] = useState("");

  // Fetch user items from database
  const fetchUserItems = async () => {
    try {
      setIsLoadingItems(true);
      const token = localStorage.getItem("accessToken");
      const user = localStorage.getItem("user");

      if (!token || !user) {
        alert("Please login to load items");
        return;
      }

      const userData = JSON.parse(user);
      const endpoint = API_ENDPOINTS.ITEM.GET_USER_ITEMS(userData.id);

      const response = await fetch(endpoint, {
        headers: getAuthHeaders(token),
      });

      if (!response.ok) {
        throw new Error("Failed to load items");
      }

      const data: any = await response.json();

      // Handle paginated response
      let items = [];
      if (data.data && Array.isArray(data.data)) {
        items = data.data;
      } else if (Array.isArray(data)) {
        items = data;
      } else {
        items = [];
      }

      // Fetch presigned URLs for each item (similar to outfits)
      const itemsWithUrls = await Promise.all(
        items.map(async (item: any) => {
          try {
            const imageEndpoint = API_ENDPOINTS.ITEM.GET_ITEM_IMAGE(item.id);
            const imageResponse = await fetch(imageEndpoint, {
              headers: getAuthHeaders(token),
            });

            if (imageResponse.ok) {
              const imageData = await imageResponse.json();
              return {
                ...item,
                imageUrl: imageData.src, // Presigned URL from GET_ITEM_IMAGE
                imagePreview: imageData.name || item.imagePreview, // Filename for reference
              };
            }
            return item;
          } catch (error) {
            console.error(`Failed to fetch image for item ${item.id}:`, error);
            return item;
          }
        })
      );

      setDbItems(itemsWithUrls);
    } catch (error) {
      console.error("Error fetching items:", error);
      alert("Failed to load items. Please try again.");
      setDbItems([]);
    } finally {
      setIsLoadingItems(false);
    }
  };

  // Fetch user outfits from database
  const fetchUserOutfits = async () => {
    try {
      setIsLoadingOutfits(true);
      const token = localStorage.getItem("accessToken");
      const user = localStorage.getItem("user");

      if (!token || !user) {
        alert("Please login to load outfits");
        return;
      }

      const userData = JSON.parse(user);
      const endpoint = API_ENDPOINTS.OUTFIT.GET_USER_OUTFITS(userData.id);

      const response = await fetch(endpoint, {
        headers: getAuthHeaders(token),
      });

      if (!response.ok) {
        throw new Error("Failed to load outfits");
      }

      const data: any = await response.json();

      // Handle paginated response
      let outfits = [];
      if (data.data && Array.isArray(data.data)) {
        outfits = data.data;
      } else if (Array.isArray(data)) {
        outfits = data;
      }

      // Fetch presigned URLs for each outfit
      const outfitsWithUrls = await Promise.all(
        outfits.map(async (outfit: any) => {
          try {
            const imageEndpoint = API_ENDPOINTS.OUTFIT.GET_OUTFIT_IMAGE(
              outfit.id
            );
            const imageResponse = await fetch(imageEndpoint, {
              headers: getAuthHeaders(token),
            });

            if (imageResponse.ok) {
              const imageData = await imageResponse.json();
              return {
                ...outfit,
                src: imageData.src,
                imagePreview: imageData.name,
              };
            }
            return outfit;
          } catch (error) {
            console.error(
              `Failed to fetch image for outfit ${outfit.id}:`,
              error
            );
            return outfit;
          }
        })
      );

      setDbOutfits(outfitsWithUrls);
    } catch (error) {
      console.error("Error fetching outfits:", error);
      alert("Failed to load outfits. Please try again.");
      setDbOutfits([]);
    } finally {
      setIsLoadingOutfits(false);
    }
  };

  // Load data when modal opens
  useEffect(() => {
    if (isOpen) {
      if (selectType === "item" && dbItems.length === 0) {
        fetchUserItems();
      } else if (selectType === "outfit" && dbOutfits.length === 0) {
        fetchUserOutfits();
      }
    }
  }, [isOpen, selectType]);

  if (!isOpen) return null;

  const renderForm = () => {
    switch (selectType) {
      case "item":
        return (
          <div className="space-y-4">
            {/* Search Bar */}
            <div>
              <label className="block text-sm font-medium text-base-content mb-2">
                Search Items
              </label>
              <div className="relative">
                <Search
                  size={18}
                  className="absolute left-3 top-3 text-base-content/40"
                />
                <input
                  type="text"
                  placeholder="Search by category name..."
                  value={itemSearchQuery}
                  onChange={(e) => setItemSearchQuery(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 border border-base-300 rounded-lg focus:outline-none focus:border-accent"
                />
              </div>
            </div>

            {/* Items Grid */}
            <div>
              {isLoadingItems ? (
                <div className="flex items-center justify-center h-32">
                  <div className="text-center">
                    <Loader className="animate-spin h-8 w-8 text-accent mx-auto mb-2" />
                    <p className="text-sm text-base-content/60">
                      Loading items...
                    </p>
                  </div>
                </div>
              ) : dbItems.filter((item) =>
                  item.categoryName
                    ?.toLowerCase()
                    .includes(itemSearchQuery.toLowerCase())
                ).length === 0 ? (
                <div className="text-center py-8 text-base-content/60">
                  No items found
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 max-h-64 overflow-y-auto">
                  {dbItems
                    .filter((item) =>
                      item.categoryName
                        ?.toLowerCase()
                        .includes(itemSearchQuery.toLowerCase())
                    )
                    .map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          onSelect("item", item);
                          onClose();
                        }}
                        className="overflow-hidden rounded-lg border-2 border-base-300 hover:border-accent/50 transition flex flex-col h-full cursor-pointer group"
                      >
                        <div className="relative flex-1 bg-base-100 overflow-hidden">
                          {item.imageUrl ? (
                            <img
                              src={item.imageUrl}
                              alt={item.categoryName}
                              className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-200"
                            />
                          ) : (
                            <div className="w-full h-full bg-base-200 flex items-center justify-center">
                              <span className="text-xs text-base-content/40">
                                No image
                              </span>
                            </div>
                          )}
                        </div>
                        <div className="p-2 bg-base-100 border-t border-base-300">
                          <p className="text-xs font-medium text-base-content truncate">
                            {item.categoryName}
                          </p>
                        </div>
                      </button>
                    ))}
                </div>
              )}
            </div>
          </div>
        );

      case "outfit":
        return (
          <div className="space-y-4">
            {/* Search Bar */}
            <div>
              <label className="block text-sm font-medium text-base-content mb-2">
                Search Outfits
              </label>
              <div className="relative">
                <Search
                  size={18}
                  className="absolute left-3 top-3 text-base-content/40"
                />
                <input
                  type="text"
                  placeholder="Search by outfit name..."
                  value={outfitSearchQuery}
                  onChange={(e) => setOutfitSearchQuery(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 border border-base-300 rounded-lg focus:outline-none focus:border-accent"
                />
              </div>
            </div>

            {/* Outfits Grid */}
            <div>
              {isLoadingOutfits ? (
                <div className="flex items-center justify-center h-32">
                  <div className="text-center">
                    <Loader className="animate-spin h-8 w-8 text-accent mx-auto mb-2" />
                    <p className="text-sm text-base-content/60">
                      Loading outfits...
                    </p>
                  </div>
                </div>
              ) : dbOutfits.filter((outfit) =>
                  (outfit.name || outfit.imagePreview)
                    ?.toLowerCase()
                    .includes(outfitSearchQuery.toLowerCase())
                ).length === 0 ? (
                <div className="text-center py-8 text-base-content/60">
                  No outfits found
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 max-h-64 overflow-y-auto">
                  {dbOutfits
                    .filter((outfit) =>
                      (outfit.name || outfit.imagePreview)
                        ?.toLowerCase()
                        .includes(outfitSearchQuery.toLowerCase())
                    )
                    .map((outfit) => (
                      <button
                        key={outfit.id}
                        type="button"
                        onClick={() => {
                          onSelect("outfit", outfit);
                          onClose();
                        }}
                        className="overflow-hidden rounded-lg border-2 border-base-300 hover:border-accent/50 transition flex flex-col h-full cursor-pointer group"
                      >
                        <div className="relative flex-1 bg-base-100 overflow-hidden">
                          {outfit.src ? (
                            <img
                              src={outfit.src}
                              alt={outfit.name || "Outfit"}
                              className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-200"
                            />
                          ) : (
                            <div className="w-full h-full bg-base-200 flex items-center justify-center">
                              <span className="text-xs text-base-content/40">
                                No image
                              </span>
                            </div>
                          )}
                        </div>
                        <div className="p-2 bg-base-100 border-t border-base-300">
                          <p className="text-xs font-medium text-base-content truncate">
                            {outfit.name || outfit.imagePreview}
                          </p>
                        </div>
                      </button>
                    ))}
                </div>
              )}
            </div>
          </div>
        );

      default:
        return null;
    }
  };

  return (
    <div className="fixed inset-0 backdrop-blur-sm bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-base-100 rounded-xl shadow-2xl w-full max-w-lg transform transition-all border border-base-300">
        <div className="p-6">
          <div className="flex justify-between items-start">
            <div>
              <h2 className="text-2xl font-bold text-base-content">
                Select Garment
              </h2>
              <p className="text-sm text-base-content/60">For {eventName}</p>
            </div>
            <button
              onClick={onClose}
              className="text-base-content/40 hover:text-base-content/60 transition-colors"
            >
              <X size={24} />
            </button>
          </div>
        </div>

        <div className="border-b border-base-300">
          <nav className="flex space-x-1 px-6" aria-label="Tabs">
            {(["item", "outfit"] as SelectType[]).map((tab) => (
              <button
                key={tab}
                onClick={() => setSelectType(tab)}
                className={`capitalize shrink-0 px-4 py-3 font-medium text-sm rounded-t-lg border-b-2 transition-colors
                  ${
                    selectType === tab
                      ? "border-accent text-accent"
                      : "border-transparent text-base-content/60 hover:text-base-content hover:border-base-300"
                  }`}
              >
                {tab}
              </button>
            ))}
          </nav>
        </div>

        <div className="p-6">{renderForm()}</div>
      </div>
    </div>
  );
};

export default SelectGarmentModal;
