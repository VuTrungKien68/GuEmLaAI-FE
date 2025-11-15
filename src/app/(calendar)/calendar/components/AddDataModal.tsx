"use client";

import React, { useState, useCallback, useEffect } from "react";
import { GarmentItem, Outfit, Event as CalendarEvent } from "../types";
import { X, Search, Loader } from "lucide-react";
import API_ENDPOINTS from "@/app/lib/api/config";
import { getAuthHeaders } from "@/app/lib/api/config";

type AddType = "item" | "outfit" | "event";

interface Item {
  id: number;
  categoryName: string;
  imagePreview: string;
  imageUrl?: string; // Presigned URL from API
  [key: string]: any;
}

interface OutfitItem {
  id: number;
  name: string;
  imagePreview: string;
  src?: string; // Image URL from API
  [key: string]: any;
}

interface AddDataModalProps {
  onClose: () => void;
  onAdd: (type: AddType, data: GarmentItem[] | Outfit | CalendarEvent) => void;
  selectedDate: Date;
}

const AddDataModal: React.FC<AddDataModalProps> = ({
  onClose,
  onAdd,
  selectedDate,
}) => {
  const [addType, setAddType] = useState<AddType>("item");
  const [eventName, setEventName] = useState("");
  const [isAllDay, setIsAllDay] = useState(false);
  const [eventStartDate, setEventStartDate] = useState(
    selectedDate.toISOString().split("T")[0]
  );
  const [eventStartTime, setEventStartTime] = useState("09:00");
  const [eventEndDate, setEventEndDate] = useState(
    selectedDate.toISOString().split("T")[0]
  );
  const [eventEndTime, setEventEndTime] = useState("17:00");

  // Database items state
  const [dbItems, setDbItems] = useState<Item[]>([]);
  const [isLoadingItems, setIsLoadingItems] = useState(false);
  const [itemSearchQuery, setItemSearchQuery] = useState("");
  const [selectedItemId, setSelectedItemId] = useState<number | null>(null);

  // Database outfits state
  const [dbOutfits, setDbOutfits] = useState<OutfitItem[]>([]);
  const [isLoadingOutfits, setIsLoadingOutfits] = useState(false);
  const [outfitSearchQuery, setOutfitSearchQuery] = useState("");
  const [selectedOutfitId, setSelectedOutfitId] = useState<number | null>(null);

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
      console.log("📦 Raw items API response:", data);

      // Handle paginated response
      let items = [];
      if (data.data && Array.isArray(data.data)) {
        items = data.data;
      } else if (Array.isArray(data)) {
        items = data;
      }

      console.log("📋 Items after parsing:", items);

      // Fetch presigned URLs for each item
      const itemsWithUrls = await Promise.all(
        items.map(async (item: any) => {
          try {
            console.log(`🔍 Processing item:`, item);
            const imageEndpoint = API_ENDPOINTS.ITEM.GET_ITEM_IMAGE(item.id);
            const imageResponse = await fetch(imageEndpoint, {
              headers: getAuthHeaders(token),
            });

            if (imageResponse.ok) {
              const imageData = await imageResponse.json();
              const finalItem = {
                ...item,
                imageUrl: imageData.src, // Presigned URL from GET_ITEM_IMAGE
                imagePreview: imageData.name, // Filename for reference
              };
              console.log(`✅ Item with URL:`, finalItem);
              return finalItem;
            }
            console.log(`⚠️ Image response not ok for item ${item.id}`);
            return item;
          } catch (error) {
            console.error(`Failed to fetch image for item ${item.id}:`, error);
            return item;
          }
        })
      );

      console.log("🎯 Final items with URLs:", itemsWithUrls);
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
      console.log("📦 Raw outfits API response:", data);

      // Handle paginated response
      let outfits = [];
      if (data.data && Array.isArray(data.data)) {
        outfits = data.data;
      } else if (Array.isArray(data)) {
        outfits = data;
      }

      console.log("📋 Outfits after parsing:", outfits);

      // Fetch presigned URLs for each outfit
      const outfitsWithUrls = await Promise.all(
        outfits.map(async (outfit: any) => {
          try {
            console.log(`🔍 Processing outfit:`, outfit);
            const imageEndpoint = API_ENDPOINTS.OUTFIT.GET_OUTFIT_IMAGE(
              outfit.id
            );
            const imageResponse = await fetch(imageEndpoint, {
              headers: getAuthHeaders(token),
            });

            if (imageResponse.ok) {
              const imageData = await imageResponse.json();
              const finalOutfit = {
                ...outfit,
                src: imageData.src, // Presigned URL from GET_OUTFIT_IMAGE
                imagePreview: imageData.name, // Filename for reference
              };
              console.log(`✅ Outfit with URL:`, finalOutfit);
              return finalOutfit;
            }
            console.log(`⚠️ Image response not ok for outfit ${outfit.id}`);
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

      console.log("🎯 Final outfits with URLs:", outfitsWithUrls);
      setDbOutfits(outfitsWithUrls);
    } catch (error) {
      console.error("Error fetching outfits:", error);
      alert("Failed to load outfits. Please try again.");
      setDbOutfits([]);
    } finally {
      setIsLoadingOutfits(false);
    }
  };

  // Fetch items when item tab is selected
  useEffect(() => {
    if (addType === "item" && dbItems.length === 0) {
      fetchUserItems();
    }
  }, [addType]);

  // Fetch outfits when outfit tab is selected
  useEffect(() => {
    if (addType === "outfit" && dbOutfits.length === 0) {
      fetchUserOutfits();
    }
  }, [addType]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const id = Math.floor(Math.random() * 1000000) + Date.now();

    switch (addType) {
      case "item":
        // Database mode: add selected database item
        const selectedItem = dbItems.find((item) => item.id === selectedItemId);
        console.log("🎬 Selected item for submission:", selectedItem);
        if (selectedItem) {
          const garmentItem: GarmentItem = {
            id: selectedItem.id,
            imageFilename: selectedItem.imagePreview, // Store only the filename
            imageUrl: selectedItem.imageUrl || selectedItem.imagePreview, // Runtime presigned URL for display
            categoryName: selectedItem.categoryName, // Map from API response
          };
          console.log("📤 GarmentItem being sent:", garmentItem);
          onAdd("item", [garmentItem]);
        }
        break;
      case "outfit":
        // Database mode: add selected database outfit
        const selectedOutfit = dbOutfits.find(
          (outfit) => outfit.id === selectedOutfitId
        );
        console.log("🎬 Selected outfit for submission:", selectedOutfit);
        if (selectedOutfit) {
          const newOutfit: Outfit = {
            id: selectedOutfit.id,
            imageFilename: selectedOutfit.imagePreview, // Store only the filename (like items do)
            imageUrl: selectedOutfit.src || selectedOutfit.imagePreview, // Runtime presigned URL for display
            name: selectedOutfit.name, // Map from API response
          };
          console.log("📤 Outfit being sent:", newOutfit);
          onAdd("outfit", newOutfit);
        }
        break;
      case "event":
        if (eventName) {
          const newEvent: CalendarEvent = {
            id,
            name: eventName,
            time: isAllDay ? "All Day" : eventStartTime,
            startDate: eventStartDate,
            startTime: eventStartTime,
            endDate: eventEndDate,
            endTime: eventEndTime,
            isAllDay: isAllDay,
            associatedGarments: {},
          };
          console.log("📤 Event being sent:", newEvent);
          onAdd("event", newEvent);
        }
        break;
    }
    resetForm();
  };

  const resetForm = () => {
    setEventName("");
    setIsAllDay(false);
    setEventStartTime("09:00");
    setEventEndTime("17:00");
    setEventStartDate(selectedDate.toISOString().split("T")[0]);
    setEventEndDate(selectedDate.toISOString().split("T")[0]);
    setItemSearchQuery("");
    setSelectedItemId(null);
    setOutfitSearchQuery("");
    setSelectedOutfitId(null);
  };

  const onTabChange = (type: AddType) => {
    setAddType(type);
    resetForm();
  };

  const renderForm = () => {
    switch (addType) {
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
                    <p className="text-base-content/60">Loading items...</p>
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
                        <div className="p-2 bg-base-200 flex-1 flex flex-col justify-between">
                          <div className="text-left">
                            <p className="font-semibold text-base-content truncate text-xs">
                              {item.categoryName}
                            </p>
                            <p className="text-xs text-base-content/40 truncate mt-0.5">
                              ID: {item.id}
                            </p>
                          </div>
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
                    <p className="text-base-content/60">Loading outfits...</p>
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
                        onClick={() => setSelectedOutfitId(outfit.id)}
                        className={`overflow-hidden rounded-lg border-2 transition flex flex-col ${
                          selectedOutfitId === outfit.id
                            ? "border-accent"
                            : "border-base-300 hover:border-accent/50"
                        }`}
                      >
                        {/* Image Container */}
                        <div className="relative w-full aspect-square bg-base-300 overflow-hidden">
                          {outfit.src || outfit.imagePreview ? (
                            <img
                              src={outfit.src || outfit.imagePreview}
                              alt={outfit.name || "Outfit"}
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
                          {selectedOutfitId === outfit.id && (
                            <div className="absolute inset-0 bg-accent/20"></div>
                          )}
                        </div>

                        {/* Info Container */}
                        <div className="p-2 bg-base-200 flex-1 flex flex-col justify-between">
                          <div className="text-left">
                            <p className="font-semibold text-base-content truncate text-xs">
                              {outfit.name || "Outfit"}
                            </p>
                            <p className="text-xs text-base-content/40 truncate mt-0.5">
                              ID: {outfit.id}
                            </p>
                          </div>
                        </div>
                      </button>
                    ))}
                </div>
              )}
            </div>
          </div>
        );
      case "event":
        return (
          <div className="space-y-4">
            <div>
              <label
                htmlFor="eventName"
                className="block text-sm font-medium text-base-content"
              >
                Event Name
              </label>
              <input
                type="text"
                id="eventName"
                value={eventName}
                onChange={(e) => setEventName(e.target.value)}
                className="mt-1 block w-full px-3 py-2 bg-base-100 border border-base-300 rounded-md shadow-sm focus:outline-none focus:ring-accent focus:border-accent sm:text-sm"
              />
            </div>

            {/* All Day Toggle */}
            <div className="flex items-center gap-4">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="radio"
                  name="eventType"
                  checked={!isAllDay}
                  onChange={() => setIsAllDay(false)}
                  className="radio radio-sm"
                />
                <span className="text-sm font-medium text-base-content">
                  Specific Time
                </span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="radio"
                  name="eventType"
                  checked={isAllDay}
                  onChange={() => setIsAllDay(true)}
                  className="radio radio-sm"
                />
                <span className="text-sm font-medium text-base-content">
                  All Day
                </span>
              </label>
            </div>

            {/* Start Date and Time */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="eventStartDate"
                  className="block text-sm font-medium text-base-content"
                >
                  Start Date
                </label>
                <input
                  type="date"
                  id="eventStartDate"
                  value={eventStartDate}
                  onChange={(e) => setEventStartDate(e.target.value)}
                  className="mt-1 block w-full px-3 py-2 bg-base-100 border border-base-300 rounded-md shadow-sm focus:outline-none focus:ring-accent focus:border-accent sm:text-sm"
                />
              </div>
              {!isAllDay && (
                <div>
                  <label
                    htmlFor="eventStartTime"
                    className="block text-sm font-medium text-base-content"
                  >
                    Start Time
                  </label>
                  <input
                    type="time"
                    id="eventStartTime"
                    value={eventStartTime}
                    onChange={(e) => setEventStartTime(e.target.value)}
                    className="mt-1 block w-full px-3 py-2 bg-base-100 border border-base-300 rounded-md shadow-sm focus:outline-none focus:ring-accent focus:border-accent sm:text-sm"
                  />
                </div>
              )}
            </div>

            {/* End Date and Time */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="eventEndDate"
                  className="block text-sm font-medium text-base-content"
                >
                  End Date
                </label>
                <input
                  type="date"
                  id="eventEndDate"
                  value={eventEndDate}
                  onChange={(e) => setEventEndDate(e.target.value)}
                  className="mt-1 block w-full px-3 py-2 bg-base-100 border border-base-300 rounded-md shadow-sm focus:outline-none focus:ring-accent focus:border-accent sm:text-sm"
                />
              </div>
              {!isAllDay && (
                <div>
                  <label
                    htmlFor="eventEndTime"
                    className="block text-sm font-medium text-base-content"
                  >
                    End Time
                  </label>
                  <input
                    type="time"
                    id="eventEndTime"
                    value={eventEndTime}
                    onChange={(e) => setEventEndTime(e.target.value)}
                    className="mt-1 block w-full px-3 py-2 bg-base-100 border border-base-300 rounded-md shadow-sm focus:outline-none focus:ring-accent focus:border-accent sm:text-sm"
                  />
                </div>
              )}
            </div>
          </div>
        );
    }
  };

  return (
    <div className="fixed inset-0 backdrop-blur-sm bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-base-100 rounded-xl shadow-2xl w-full max-w-lg transform transition-all border border-base-300">
        <div className="p-6">
          <div className="flex justify-between items-start">
            <div>
              <h2 className="text-2xl font-bold text-base-content">
                Add to Calendar
              </h2>
              <p className="text-sm text-base-content/60">
                For{" "}
                {selectedDate.toLocaleDateString("en-US", {
                  weekday: "long",
                  year: "numeric",
                  month: "long",
                  day: "numeric",
                })}
              </p>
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
            {(["item", "outfit", "event"] as AddType[]).map((tab) => (
              <button
                key={tab}
                onClick={() => onTabChange(tab)}
                className={`capitalize shrink-0 px-4 py-3 font-medium text-sm rounded-t-lg border-b-2 transition-colors
                  ${
                    addType === tab
                      ? "border-accent text-accent"
                      : "border-transparent text-base-content/60 hover:text-base-content hover:border-base-300"
                  }`}
              >
                {tab}
              </button>
            ))}
          </nav>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="p-6">{renderForm()}</div>
          <div className="bg-base-200 px-6 py-4 rounded-b-xl text-right border-t border-base-300">
            <button
              type="submit"
              disabled={
                addType === "item" && selectedItemId === null
                  ? true
                  : addType === "outfit" && selectedOutfitId === null
                  ? true
                  : addType === "event" && eventName === ""
                  ? true
                  : false
              }
              className={`inline-flex justify-center py-2 px-6 border border-transparent shadow-sm text-sm font-medium rounded-md text-accent-content bg-gradient-to-r from-accent to-error hover:shadow-lg focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-accent transition-all ${
                (addType === "item" && selectedItemId === null) ||
                (addType === "outfit" && selectedOutfitId === null) ||
                (addType === "event" && eventName === "")
                  ? "opacity-50 cursor-not-allowed"
                  : ""
              }`}
            >
              Add to Day
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default AddDataModal;
