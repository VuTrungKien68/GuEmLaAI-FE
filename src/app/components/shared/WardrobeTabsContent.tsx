"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Plus, Search } from "lucide-react";
import { Button, Input, Grid } from "../ui";
import ItemCard from "../../(wardrobe)/wardrobe/components/ItemCard";
import { Item, Outfit } from "../../types";
import { API_ENDPOINTS, getAuthHeaders } from "../../lib/api/config";
import { useResponsive } from "../../hooks";

interface WardrobeTabsContentProps {
  userId?: number;
  onItemSelect?: (item: Item) => void;
  onOutfitSelect?: (outfit: Outfit) => void;
  showUploadButton?: boolean;
  compactMode?: boolean;
  selectedItems?: Item[];
  selectedOutfit?: Outfit | null;
    maxSelectable?: number;
}

export default function WardrobeTabsContent({
  userId,
  onItemSelect,
  onOutfitSelect,
  showUploadButton = false,
  compactMode = false,
  selectedItems = [],
  selectedOutfit = null,
  maxSelectable = 4,
}: WardrobeTabsContentProps) {
  const router = useRouter();
  const { isMobile } = useResponsive();

  const [activeTab, setActiveTab] = useState<"Items" | "Outfits">("Items");
  const [filterType, setFilterType] = useState<"all" | "favorite" | "public">(
    "all"
  );
  const [searchQuery, setSearchQuery] = useState("");

  const [items, setItems] = useState<Item[]>([]);
  const [outfits, setOutfits] = useState<Outfit[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Pagination states for Items
  const [itemsPageNumber, setItemsPageNumber] = useState(1);
  const [itemsTotalPages, setItemsTotalPages] = useState(1);
  const [itemsTotalItems, setItemsTotalItems] = useState(0);
  const [itemsPageSize] = useState(24);

  // Pagination states for Outfits
  const [outfitsPageNumber, setOutfitsPageNumber] = useState(1);
  const [outfitsTotalPages, setOutfitsTotalPages] = useState(1);
  const [outfitsTotalItems, setOutfitsTotalItems] = useState(0);
  const [outfitsPageSize] = useState(12);

  // Fetch user's items
  const fetchItems = async (pageNumber: number = 1) => {
    if (!userId) {
      setLoading(false);
      return;
    }

    try {
      const token = localStorage.getItem("accessToken");
      if (!token) {
        throw new Error("Authentication token not found. Please log in again.");
      }

      const endpoint = `${API_ENDPOINTS.ITEM.GET_USER_ITEMS(
        userId
      )}?pageNumber=${pageNumber}&pageSize=${itemsPageSize}`;
      const response = await fetch(endpoint, {
        headers: getAuthHeaders(token),
      });

      if (!response.ok) {
        throw new Error(
          `Failed to fetch items: ${response.status} ${response.statusText}`
        );
      }

      const data: any = await response.json();

      if (data.data && data.pagination) {
        setItems(data.data);
        setItemsPageNumber(data.pagination.currentPage);
        setItemsTotalPages(data.pagination.totalPages);
        setItemsTotalItems(data.pagination.totalItems);
      } else {
        setItems(data);
        setItemsPageNumber(1);
        setItemsTotalPages(1);
        setItemsTotalItems(data.length || 0);
      }
    } catch (err) {
      console.error("Error fetching items:", err);
      setItems([]);
    } finally {
      setLoading(false);
    }
  };

  // Fetch user's outfits
  const fetchOutfits = async (pageNumber: number = 1) => {
    if (!userId) {
      return;
    }

    try {
      const token = localStorage.getItem("accessToken");
      if (!token) {
        throw new Error("Authentication token not found. Please log in again.");
      }

      const endpoint = `${API_ENDPOINTS.OUTFIT.GET_USER_OUTFITS(
        userId
      )}?pageNumber=${pageNumber}&pageSize=${outfitsPageSize}`;
      const response = await fetch(endpoint, {
        headers: getAuthHeaders(token),
      });

      if (!response.ok) {
        throw new Error(
          `Failed to fetch outfits: ${response.status} ${response.statusText}`
        );
      }

      const data: any = await response.json();

      if (data.data && data.pagination) {
        setOutfits(data.data);
        setOutfitsPageNumber(data.pagination.currentPage);
        setOutfitsTotalPages(data.pagination.totalPages);
        setOutfitsTotalItems(data.pagination.totalItems);
      } else {
        setOutfits(data || []);
        setOutfitsPageNumber(1);
        setOutfitsTotalPages(1);
        setOutfitsTotalItems(data?.length || 0);
      }
    } catch (err) {
      console.error("Error fetching outfits:", err);
      setOutfits([]);
    }
  };

  // Fetch items on mount
  useEffect(() => {
    if (userId) {
      fetchItems();
      fetchOutfits();
    }
  }, [userId]);

  const handleItemClick = (item: Item) => {
     // Prevent selecting more items if limit is reached
    if (selectedItems.length >= maxSelectable) {
      alert(`You can select a maximum of ${maxSelectable} items for one try-on.`);
      return;
    }
    
    // Prevent selecting items when an outfit is already selected
    if (selectedOutfit) {
      alert("You cannot select individual items when an outfit is already selected. Please remove the outfit first.");
      return;
    }
    if (onItemSelect) {
      onItemSelect(item);
    }
  };

  const handleOutfitClick = (outfit: Outfit) => {
    if (onOutfitSelect) {
      onOutfitSelect(outfit);
    }
  };

  const handleUploadItem = () => {
    router.push("/wardrobe/additem");
  };

  const getTimeAgo = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
    const diffWeeks = Math.floor(diffDays / 7);

    if (diffDays === 0) return "Today";
    if (diffDays === 1) return "1d";
    if (diffDays < 7) return `${diffDays}d`;
    if (diffWeeks === 1) return "1w";
    if (diffWeeks < 4) return `${diffWeeks}w`;

    const diffMonths = Math.floor(diffDays / 30);
    if (diffMonths === 1) return "1mo";
    if (diffMonths < 12) return `${diffMonths}mo`;

    const diffYears = Math.floor(diffDays / 365);
    return `${diffYears}y`;
  };

  const filteredItems = items
    .filter((item) => {
      if (filterType === "favorite") return item.isFavorite;
      if (filterType === "public") return item.isPublic;
      return true;
    })
    .filter((item) => {
      if (!searchQuery) return true;
      return (
        item.categoryName?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.comment?.toLowerCase().includes(searchQuery.toLowerCase())
      );
    });

  const filteredOutfits = outfits
    .filter((outfit) => {
      if (filterType === "favorite") return outfit.isFavorite;
      if (filterType === "public") return outfit.isPublic;
      return true;
    })
    .filter((outfit) => {
      if (!searchQuery.trim()) return true;
      return outfit.name?.toLowerCase().includes(searchQuery.toLowerCase());
    });

  return (
    <div className="w-full h-full flex flex-col overflow-hidden">
      {/* Tabs */}
      <div className="flex items-center justify-between border-b border-base-300 mb-4 flex-shrink-0">
        <div className="flex space-x-1 flex-shrink-0">
          <button
            onClick={() => setActiveTab("Items")}
            className={`px-4 py-2 font-medium transition-colors whitespace-nowrap ${
              activeTab === "Items"
                ? "text-accent border-b-2 border-accent"
                : "text-base-content/60 hover:text-base-content"
            }`}
          >
            Items
          </button>
          <button
            onClick={() => setActiveTab("Outfits")}
            className={`px-4 py-2 font-medium transition-colors whitespace-nowrap ${
              activeTab === "Outfits"
                ? "text-accent border-b-2 border-accent"
                : "text-base-content/60 hover:text-base-content"
            }`}
          >
            Outfits
          </button>
        </div>
        {showUploadButton && (
          <Button
            variant="primary"
            size="sm"
            icon={Plus}
            onClick={handleUploadItem}
            className="flex-shrink-0"
          >
            Upload
          </Button>
        )}
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col gap-3 mb-4 flex-shrink-0">
        <div className="flex items-center space-x-2 flex-shrink-0 overflow-x-auto whitespace-nowrap">
          <Button
            variant={filterType === "all" ? "primary" : "secondary"}
            size="sm"
            onClick={() => setFilterType("all")}
            className="whitespace-nowrap flex-shrink-0"
          >
            All
          </Button>
          <Button
            variant={filterType === "favorite" ? "primary" : "secondary"}
            size="sm"
            onClick={() => setFilterType("favorite")}
            className="whitespace-nowrap flex-shrink-0"
          >
            Favorite
          </Button>
          <Button
            variant={filterType === "public" ? "primary" : "secondary"}
            size="sm"
            onClick={() => setFilterType("public")}
            className="whitespace-nowrap flex-shrink-0"
          >
            Public
          </Button>
        </div>

        <Input
          type="text"
          placeholder="Search..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          icon={Search}
          iconPosition="left"
          fullWidth
          className="w-full"
        />
      </div>

      {/* Content */}
      <div className="flex-1 min-h-0 overflow-y-auto">
        {loading ? (
          <div className="flex items-center justify-center py-12">
            <div className="text-base-content/60">Loading...</div>
          </div>
        ) : (
          <>
            {/* Items Tab */}
            {activeTab === "Items" && (
              <>
                {filteredItems.length > 0 ? (
                  <>
                    <Grid
                      cols={{
                        default: 2,
                        sm: 2,
                        md: 3,
                        lg: compactMode ? 4 : 4,
                        xl: compactMode ? 4 : 4,
                      }}
                      gap={3}
                    >
                      {filteredItems.map((item) => {
                        const selectedIndex = selectedItems.findIndex(
                          (s) => s.id === item.id
                        );
                        const isSelected = selectedIndex !== -1;
                        const stackNumber = isSelected
                          ? selectedIndex + 1
                          : null;

                        return (
                          <div key={item.id} className="relative">
                            {isSelected && stackNumber && (
                              <div className="absolute top-2 left-2 z-10 bg-accent text-accent-content rounded-full w-7 h-7 flex items-center justify-center font-bold text-xs shadow-lg border-2 border-white pointer-events-none">
                                {stackNumber}
                              </div>
                            )}
                            <ItemCard
                              item={item}
                              onClick={() => handleItemClick(item)}
                              getTimeAgo={getTimeAgo}
                            />
                          </div>
                        );
                      })}
                    </Grid>

                    {/* Pagination Controls for Items */}
                    {itemsTotalPages > 1 && (
                      <div className="mt-8 flex flex-col sm:flex-row items-center justify-between gap-4 px-4 py-6 bg-base-200 rounded-lg border border-base-300">
                        <div className="text-sm text-base-content/60">
                          Showing{" "}
                          <span className="font-semibold text-base-content">
                            {(itemsPageNumber - 1) * itemsPageSize + 1}
                          </span>{" "}
                          to{" "}
                          <span className="font-semibold text-base-content">
                            {Math.min(
                              itemsPageNumber * itemsPageSize,
                              itemsTotalItems
                            )}
                          </span>{" "}
                          of{" "}
                          <span className="font-semibold text-base-content">
                            {itemsTotalItems}
                          </span>{" "}
                          items
                        </div>

                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => {
                              if (itemsPageNumber > 1) {
                                fetchItems(itemsPageNumber - 1);
                              }
                            }}
                            disabled={itemsPageNumber === 1}
                            className="px-4 py-2 rounded-lg border border-base-300 text-base-content hover:bg-base-300 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                          >
                            ← Previous
                          </button>

                          <div className="flex items-center gap-1">
                            {Array.from(
                              { length: itemsTotalPages },
                              (_, i) => i + 1
                            ).map((page) => {
                              const showPage =
                                itemsTotalPages <= 5 ||
                                page === 1 ||
                                page === itemsTotalPages ||
                                (page >= itemsPageNumber - 1 &&
                                  page <= itemsPageNumber + 1);

                              if (!showPage) {
                                if (
                                  page === itemsPageNumber - 2 ||
                                  page === itemsPageNumber + 2
                                ) {
                                  return (
                                    <span
                                      key={`ellipsis-${page}`}
                                      className="px-2 text-base-content/40"
                                    >
                                      ...
                                    </span>
                                  );
                                }
                                return null;
                              }

                              return (
                                <button
                                  key={page}
                                  onClick={() => fetchItems(page)}
                                  className={`px-3 py-2 rounded-lg font-medium transition-colors ${
                                    itemsPageNumber === page
                                      ? "bg-gradient-to-r from-accent to-error text-accent-content shadow-md"
                                      : "border border-base-300 text-base-content hover:bg-base-300"
                                  }`}
                                >
                                  {page}
                                </button>
                              );
                            })}
                          </div>

                          <button
                            onClick={() => {
                              if (itemsPageNumber < itemsTotalPages) {
                                fetchItems(itemsPageNumber + 1);
                              }
                            }}
                            disabled={itemsPageNumber === itemsTotalPages}
                            className="px-4 py-2 rounded-lg border border-base-300 text-base-content hover:bg-base-300 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                          >
                            Next →
                          </button>
                        </div>
                      </div>
                    )}
                  </>
                ) : (
                  <div className="flex flex-col items-center justify-center py-12">
                    <div className="w-24 h-24 bg-base-200 rounded-full flex items-center justify-center mb-6">
                      <Plus size={36} className="text-base-content/40" />
                    </div>
                    <h3 className="text-xl font-semibold text-base-content mb-2">
                      No items yet
                    </h3>
                    <p className="text-base text-base-content/60 text-center max-w-md px-4 mb-6">
                      Save and organize individual images as items
                    </p>
                    {showUploadButton && (
                      <button
                        onClick={handleUploadItem}
                        className="bg-gradient-to-r from-accent to-error hover:from-accent/80 hover:to-error/80 text-accent-content px-6 py-3 rounded-full font-semibold transition-all shadow-md hover:shadow-lg transform hover:scale-105 flex items-center space-x-2"
                      >
                        <Plus size={18} />
                        <span>Upload Your First Item</span>
                      </button>
                    )}
                  </div>
                )}
              </>
            )}

            {/* Outfits Tab */}
            {activeTab === "Outfits" && (
              <>
                {filteredOutfits.length > 0 ? (
                  <>
                    <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-2 lg:grid-cols-2 xl:grid-cols-2 gap-3">
                      {filteredOutfits.map((outfit) => {
                        const isSelected = selectedOutfit?.id === outfit.id;
                        return (
                          <div
                            key={outfit.id}
                            onClick={() => handleOutfitClick(outfit)}
                            className="group cursor-pointer relative"
                          >
                            {isSelected && (
                              <div className="absolute -top-2 -left-2 z-10 bg-accent text-accent-content rounded-full w-7 h-7 flex items-center justify-center font-bold text-xs shadow-lg border-2 border-white pointer-events-none">
                                ✓
                              </div>
                            )}
                            <div
                              className={`aspect-square rounded-lg overflow-hidden bg-base-200 mb-2 relative hover:shadow-lg transition-shadow ${
                                isSelected
                                  ? "border-2 border-accent shadow-lg"
                                  : "border border-base-300"
                              }`}
                            >
                              {outfit.imageUrl ? (
                                <img
                                  src={outfit.imageUrl}
                                  alt={outfit.name || "Outfit"}
                                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
                                />
                              ) : (
                                <div className="w-full h-full flex items-center justify-center bg-base-200 border border-base-300">
                                  <span className="text-base-content/40 text-sm">
                                    No Image
                                  </span>
                                </div>
                              )}
                              <div className="absolute inset-0 bg-black opacity-0 group-hover:opacity-10 transition-opacity duration-200"></div>
                            </div>
                            <h3 className="text-sm font-medium text-base-content truncate group-hover:underline">
                              {outfit.name || `Outfit #${outfit.id}`}
                            </h3>
                            {outfit.comment && (
                              <p className="text-xs text-base-content/60 truncate">
                                {outfit.comment}
                              </p>
                            )}
                          </div>
                        );
                      })}
                    </div>

                    {/* Pagination Controls for Outfits */}
                    {outfitsTotalPages > 1 && (
                      <div className="mt-8 flex flex-col sm:flex-row items-center justify-between gap-4 px-4 py-6 bg-base-200 rounded-lg border border-base-300">
                        <div className="text-sm text-base-content/60">
                          Showing{" "}
                          <span className="font-semibold text-base-content">
                            {(outfitsPageNumber - 1) * outfitsPageSize + 1}
                          </span>{" "}
                          to{" "}
                          <span className="font-semibold text-base-content">
                            {Math.min(
                              outfitsPageNumber * outfitsPageSize,
                              outfitsTotalItems
                            )}
                          </span>{" "}
                          of{" "}
                          <span className="font-semibold text-base-content">
                            {outfitsTotalItems}
                          </span>{" "}
                          outfits
                        </div>

                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => {
                              if (outfitsPageNumber > 1) {
                                fetchOutfits(outfitsPageNumber - 1);
                              }
                            }}
                            disabled={outfitsPageNumber === 1}
                            className="px-4 py-2 rounded-lg border border-base-300 text-base-content hover:bg-base-300 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                          >
                            ← Previous
                          </button>

                          <div className="flex items-center gap-1">
                            {Array.from(
                              { length: outfitsTotalPages },
                              (_, i) => i + 1
                            ).map((page) => {
                              const showPage =
                                outfitsTotalPages <= 5 ||
                                page === 1 ||
                                page === outfitsTotalPages ||
                                (page >= outfitsPageNumber - 1 &&
                                  page <= outfitsPageNumber + 1);

                              if (!showPage) {
                                if (
                                  page === outfitsPageNumber - 2 ||
                                  page === outfitsPageNumber + 2
                                ) {
                                  return (
                                    <span
                                      key={`ellipsis-${page}`}
                                      className="px-2 text-base-content/40"
                                    >
                                      ...
                                    </span>
                                  );
                                }
                                return null;
                              }

                              return (
                                <button
                                  key={page}
                                  onClick={() => fetchOutfits(page)}
                                  className={`px-3 py-2 rounded-lg font-medium transition-colors ${
                                    outfitsPageNumber === page
                                      ? "bg-gradient-to-r from-accent to-error text-accent-content shadow-md"
                                      : "border border-base-300 text-base-content hover:bg-base-300"
                                  }`}
                                >
                                  {page}
                                </button>
                              );
                            })}
                          </div>

                          <button
                            onClick={() => {
                              if (outfitsPageNumber < outfitsTotalPages) {
                                fetchOutfits(outfitsPageNumber + 1);
                              }
                            }}
                            disabled={outfitsPageNumber === outfitsTotalPages}
                            className="px-4 py-2 rounded-lg border border-base-300 text-base-content hover:bg-base-300 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                          >
                            Next →
                          </button>
                        </div>
                      </div>
                    )}
                  </>
                ) : (
                  <div className="flex flex-col items-center justify-center py-12">
                    <div className="w-24 h-24 bg-base-200 rounded-full flex items-center justify-center mb-6">
                      <Plus size={36} className="text-base-content/40" />
                    </div>
                    <h3 className="text-xl font-semibold text-base-content mb-2">
                      No outfits yet
                    </h3>
                    <p className="text-base text-base-content/60 text-center max-w-md px-4">
                      Create beautiful outfits from your saved items
                    </p>
                  </div>
                )}
              </>
            )}
          </>
        )}
      </div>
    </div>
  );
}
