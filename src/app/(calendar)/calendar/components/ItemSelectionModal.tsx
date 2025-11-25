"use client";

import React, { useState, useEffect } from "react";
import { GarmentItem } from "../types";
import { X, Search, Loader } from "lucide-react";
import API_ENDPOINTS from "@/app/lib/api/config";
import { getAuthHeaders } from "@/app/lib/api/config";

interface Item {
  id: number;
  categoryName: string;
  imagePreview: string;
  imageUrl?: string; // Presigned URL from API
  [key: string]: any;
}

interface ItemSelectionModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectItem: (item: GarmentItem) => void;
}

const ItemSelectionModal: React.FC<ItemSelectionModalProps> = ({
  isOpen,
  onClose,
  onSelectItem,
}) => {
  const [items, setItems] = useState<Item[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedItemId, setSelectedItemId] = useState<number | null>(null);

  // Fetch user items
  useEffect(() => {
    if (isOpen) {
      fetchUserItems();
    }
  }, [isOpen]);

  const fetchUserItems = async () => {
    try {
      setIsLoading(true);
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
      if (data.data && Array.isArray(data.data)) {
        setItems(data.data);
      } else if (Array.isArray(data)) {
        setItems(data);
      } else {
        setItems([]);
      }
    } catch (error) {
      console.error("Error fetching items:", error);
      alert("Failed to load items. Please try again.");
      setItems([]);
    } finally {
      setIsLoading(false);
    }
  };

  // Filter items based on search query
  const filteredItems = items.filter((item) =>
    item.categoryName?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleConfirm = () => {
    const selectedItem = items.find((item) => item.id === selectedItemId);
    if (selectedItem) {
      const garmentItem: GarmentItem = {
        id: selectedItem.id,
        imageFilename: selectedItem.imagePreview, // Store only the filename
        imageUrl: selectedItem.imageUrl || selectedItem.imagePreview, // Runtime presigned URL for display
      };
      onSelectItem(garmentItem);
      setSelectedItemId(null);
      setSearchQuery("");
      onClose();
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 backdrop-blur-sm bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-base-100 rounded-2xl shadow-xl max-w-2xl w-full mx-4 max-h-[80vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-base-300">
          <h2 className="text-2xl font-bold text-base-content">
            Select Item from Database
          </h2>
          <button
            onClick={onClose}
            className="p-2 hover:bg-base-200 rounded-lg transition"
          >
            <X size={24} />
          </button>
        </div>

        {/* Search Bar */}
        <div className="p-4 border-b border-base-300">
          <div className="relative">
            <Search
              size={20}
              className="absolute left-3 top-3 text-base-content/40"
            />
            <input
              type="text"
              placeholder="Search by category name..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-base-300 rounded-lg focus:outline-none focus:border-accent"
            />
          </div>
        </div>

        {/* Items List */}
        <div className="flex-1 overflow-y-auto p-4">
          {isLoading ? (
            <div className="flex items-center justify-center h-32">
              <div className="text-center">
                <Loader className="animate-spin h-8 w-8 text-accent mx-auto mb-2" />
                <p className="text-base-content/60">Loading items...</p>
              </div>
            </div>
          ) : filteredItems.length === 0 ? (
            <div className="text-center py-8 text-base-content/60">
              No items found
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
              {filteredItems.map((item) => (
                <button
                  key={item.id}
                  onClick={() => setSelectedItemId(item.id)}
                  className={`overflow-hidden rounded-lg border-2 transition flex flex-col ${
                    selectedItemId === item.id
                      ? "border-accent"
                      : "border-base-300 hover:border-accent/50"
                  }`}
                >
                  {/* Image Container */}
                  <div className="relative w-full aspect-square bg-base-300 overflow-hidden">
                    {item.imageUrl ? (
                      <img
                        src={item.imageUrl}
                        alt={item.categoryName}
                        className="w-full h-full object-cover"
                        onError={(e) => {
                          (e.target as HTMLImageElement).src =
                            'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24"%3E%3Crect fill="%23374151" width="24" height="24"/%3E%3Ctext fill="%23d1d5db" x="6" y="14" font-size="8"%3ENo Image%3C/text%3E%3C/svg%3E';
                        }}
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-base-content/40 text-xs">
                        No Image
                      </div>
                    )}
                    {selectedItemId === item.id && (
                      <div className="absolute inset-0 bg-accent/20"></div>
                    )}
                  </div>

                  {/* Info Container */}
                  <div className="p-3 bg-base-200 flex-1 flex flex-col justify-between">
                    <div className="text-left">
                      <p className="font-semibold text-base-content truncate text-sm">
                        {item.categoryName}
                      </p>
                      <p className="text-xs text-base-content/60 truncate mt-1">
                        {item.imagePreview}
                      </p>
                      <p className="text-xs text-base-content/40 mt-1">
                        ID: {item.id}
                      </p>
                    </div>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="p-4 border-t border-base-300 flex gap-3 justify-end">
          <button
            onClick={onClose}
            className="px-6 py-2 border border-base-300 rounded-lg text-base-content hover:bg-base-200 transition"
          >
            Cancel
          </button>
          <button
            onClick={handleConfirm}
            disabled={selectedItemId === null}
            className={`px-6 py-2 rounded-lg text-white transition ${
              selectedItemId === null
                ? "bg-base-300 cursor-not-allowed"
                : "bg-accent hover:bg-accent/90"
            }`}
          >
            Confirm
          </button>
        </div>
      </div>
    </div>
  );
};

export default ItemSelectionModal;
