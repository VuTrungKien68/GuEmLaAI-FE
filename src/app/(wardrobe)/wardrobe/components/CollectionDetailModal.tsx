"use client";

import React, { useState, useEffect } from "react";
import { X, Plus, Trash2, Layers, Search } from "lucide-react";
import { API_ENDPOINTS, getAuthHeaders } from "../../../lib/api/config";
import { CollectionDetail, Outfit } from "../../../types";
import { useRouter } from "next/navigation";

interface CollectionDetailModalProps {
  collectionId: number;
  isOpen: boolean;
  onClose: () => void;
  onEdit: () => void;
}

const CollectionDetailModal: React.FC<CollectionDetailModalProps> = ({
  collectionId,
  isOpen,
  onClose,
  onEdit,
}) => {
  const router = useRouter();
  const [collection, setCollection] = useState<CollectionDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Add outfit states
  const [showAddOutfitModal, setShowAddOutfitModal] = useState(false);
  const [availableOutfits, setAvailableOutfits] = useState<Outfit[]>([]);
  const [loadingOutfits, setLoadingOutfits] = useState(false);
  const [selectedOutfitIds, setSelectedOutfitIds] = useState<Set<number>>(new Set());
  const [outfitSearchQuery, setOutfitSearchQuery] = useState("");
  const [addingOutfits, setAddingOutfits] = useState(false);
  const [removingOutfitId, setRemovingOutfitId] = useState<number | null>(null);

  useEffect(() => {
    if (isOpen) {
      fetchCollectionDetails();
    }
  }, [isOpen, collectionId]);

  const fetchCollectionDetails = async () => {
    setLoading(true);
    setError(null);

    try {
      const token = localStorage.getItem("accessToken");
      if (!token) {
        setError("You must be logged in");
        setLoading(false);
        return;
      }

      const response = await fetch(
        API_ENDPOINTS.COLLECTION.GET_COLLECTION_DETAILS(collectionId),
        {
          headers: getAuthHeaders(token),
        }
      );

      if (!response.ok) {
        throw new Error("Failed to fetch collection details");
      }

      const data: CollectionDetail = await response.json();
      console.log("Collection details loaded:", data);
      setCollection(data);
    } catch (err) {
      console.error("Error fetching collection details:", err);
      setError(
        err instanceof Error ? err.message : "Failed to load collection"
      );
    } finally {
      setLoading(false);
    }
  };

  const fetchAvailableOutfits = async () => {
    setLoadingOutfits(true);
    try {
      const token = localStorage.getItem("accessToken");
      const userStr = localStorage.getItem("user");
      if (!token || !userStr) return;

      const user = JSON.parse(userStr);
      const response = await fetch(
        API_ENDPOINTS.OUTFIT.GET_USER_OUTFITS(user.id),
        {
          headers: getAuthHeaders(token),
        }
      );

      if (!response.ok) {
        throw new Error("Failed to fetch outfits");
      }

      const data: any = await response.json();

      // Handle paginated or non-paginated response
      const outfitsList = data.data || data;

      // Filter out outfits already in collection
      const existingOutfitIds = new Set(
        collection?.outfits.map((o) => o.id) || []
      );
      const filteredOutfits = outfitsList.filter(
        (outfit: Outfit) => !existingOutfitIds.has(outfit.id)
      );

      setAvailableOutfits(filteredOutfits);
    } catch (err) {
      console.error("Error fetching outfits:", err);
    } finally {
      setLoadingOutfits(false);
    }
  };

  const handleAddOutfitsClick = () => {
    setShowAddOutfitModal(true);
    setSelectedOutfitIds(new Set());
    fetchAvailableOutfits();
  };

  const toggleOutfitSelection = (outfitId: number) => {
    setSelectedOutfitIds((prev) => {
      const newSet = new Set(prev);
      if (newSet.has(outfitId)) {
        newSet.delete(outfitId);
      } else {
        newSet.add(outfitId);
      }
      return newSet;
    });
  };

  const handleAddSelectedOutfits = async () => {
    if (selectedOutfitIds.size === 0) return;

    setAddingOutfits(true);
    try {
      const token = localStorage.getItem("accessToken");
      if (!token) return;

      // Add each outfit to collection
      const promises = Array.from(selectedOutfitIds).map((outfitId) =>
        fetch(API_ENDPOINTS.COLLECTION.ADD_OUTFIT_TO_COLLECTION(collectionId), {
          method: "POST",
          headers: {
            ...getAuthHeaders(token),
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ outfitId }),
        })
      );

      await Promise.all(promises);
      console.log("✅ Outfits added to collection");

      // Refresh collection details
      await fetchCollectionDetails();

      // Close add modal
      setShowAddOutfitModal(false);
      setSelectedOutfitIds(new Set());
    } catch (err) {
      console.error("Error adding outfits:", err);
    } finally {
      setAddingOutfits(false);
    }
  };

  const handleRemoveOutfit = async (outfitId: number) => {
    setRemovingOutfitId(outfitId);
    try {
      const token = localStorage.getItem("accessToken");
      if (!token) return;

      const response = await fetch(
        API_ENDPOINTS.COLLECTION.REMOVE_OUTFIT_FROM_COLLECTION(
          collectionId,
          outfitId
        ),
        {
          method: "DELETE",
          headers: getAuthHeaders(token),
        }
      );

      if (!response.ok) {
        throw new Error("Failed to remove outfit");
      }

      console.log("✅ Outfit removed from collection");

      // Refresh collection details
      await fetchCollectionDetails();
    } catch (err) {
      console.error("Error removing outfit:", err);
    } finally {
      setRemovingOutfitId(null);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-6xl max-h-[90vh] overflow-y-auto">
        {/* Modal Header */}
        <div className="sticky top-0 bg-gradient-to-r from-purple-50 to-pink-50 px-6 py-5 border-b border-gray-200 flex items-center justify-between rounded-t-2xl z-10">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-gradient-to-br from-purple-500 to-pink-600 rounded-lg flex items-center justify-center">
              <Layers size={24} className="text-white" />
            </div>
            <div>
              <h2 className="text-2xl font-bold text-gray-900">
                {collection?.name || "Loading..."}
              </h2>
              {collection && (
                <p className="text-sm text-gray-600">
                  {collection.outfits.length} outfit{collection.outfits.length !== 1 ? "s" : ""}
                  {collection.description && ` • ${collection.description}`}
                </p>
              )}
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={onEdit}
              className="px-4 py-2 bg-white hover:bg-gray-100 text-gray-700 rounded-lg transition-all font-semibold border-2 border-gray-300"
            >
              Edit
            </button>
            <button
              onClick={onClose}
              className="p-2 hover:bg-white/50 rounded-lg transition-all"
            >
              <X size={24} className="text-gray-600" />
            </button>
          </div>
        </div>

        {/* Modal Body */}
        <div className="p-6">
          {loading ? (
            <div className="flex flex-col items-center justify-center py-16">
              <div className="animate-spin rounded-full h-16 w-16 border-b-4 border-purple-600 mb-4"></div>
              <p className="text-lg font-semibold text-gray-900">
                Loading Collection...
              </p>
            </div>
          ) : error ? (
            <div className="flex flex-col items-center justify-center py-16">
              <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mb-4">
                <X size={32} className="text-red-600" />
              </div>
              <h3 className="text-lg font-semibold text-gray-900 mb-2">
                Error Loading Collection
              </h3>
              <p className="text-sm text-gray-600">{error}</p>
            </div>
          ) : collection ? (
            <>
              {/* Add Outfit Button */}
              <div className="mb-6">
                <button
                  onClick={handleAddOutfitsClick}
                  className="px-5 py-3 bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white rounded-xl transition-all font-semibold shadow-lg hover:shadow-xl flex items-center gap-2"
                >
                  <Plus size={20} />
                  Add Outfits
                </button>
              </div>

              {/* Outfits Grid */}
              {collection.outfits.length > 0 ? (
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
                  {collection.outfits.map((outfit) => (
                    <div key={outfit.id} className="group relative">
                      <div
                        className="aspect-square rounded-lg overflow-hidden bg-gray-100 mb-2 cursor-pointer hover:shadow-lg transition-shadow"
                        onClick={() => router.push(`/wardrobe/outfit?outfitId=${outfit.id}`)}
                      >
                        {outfit.imageUrl ? (
                          <img
                            src={outfit.imageUrl}
                            alt={outfit.name || "Outfit"}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center bg-gray-200">
                            <span className="text-gray-400 text-sm">
                              No Image
                            </span>
                          </div>
                        )}

                        {/* Remove button */}
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleRemoveOutfit(outfit.id);
                          }}
                          disabled={removingOutfitId === outfit.id}
                          className="absolute top-2 right-2 p-2 bg-red-500 hover:bg-red-600 text-white rounded-full shadow-lg opacity-0 group-hover:opacity-100 transition-all disabled:opacity-50"
                        >
                          {removingOutfitId === outfit.id ? (
                            <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                          ) : (
                            <Trash2 size={16} />
                          )}
                        </button>
                      </div>
                      <h3 className="text-sm font-medium text-gray-900 truncate">
                        {outfit.name || `Outfit #${outfit.id}`}
                      </h3>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center py-16">
                  <div className="w-24 h-24 bg-gray-100 rounded-full flex items-center justify-center mb-6">
                    <Layers size={48} className="text-gray-400" />
                  </div>
                  <h3 className="text-xl font-semibold text-gray-900 mb-2">
                    No outfits in this collection yet
                  </h3>
                  <p className="text-gray-600 text-center max-w-md mb-6">
                    Add outfits to this collection to start organizing your
                    wardrobe
                  </p>
                  <button
                    onClick={handleAddOutfitsClick}
                    className="px-6 py-3 bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white rounded-full font-semibold transition-all shadow-md hover:shadow-lg flex items-center gap-2"
                  >
                    <Plus size={20} />
                    Add Your First Outfit
                  </button>
                </div>
              )}
            </>
          ) : null}
        </div>

        {/* Add Outfit Modal */}
        {showAddOutfitModal && (
          <div className="absolute inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-20 rounded-2xl">
            <div className="bg-white rounded-2xl w-full max-w-3xl max-h-[80vh] overflow-y-auto m-4">
              {/* Add Modal Header */}
              <div className="sticky top-0 bg-gradient-to-r from-green-50 to-emerald-50 px-6 py-5 border-b border-gray-200 flex items-center justify-between rounded-t-2xl z-10">
                <h3 className="text-xl font-bold text-gray-900">
                  Add Outfits to Collection
                </h3>
                <button
                  onClick={() => {
                    setShowAddOutfitModal(false);
                    setSelectedOutfitIds(new Set());
                  }}
                  className="p-2 hover:bg-white/50 rounded-lg transition-all"
                >
                  <X size={24} className="text-gray-600" />
                </button>
              </div>

              {/* Search Bar */}
              <div className="p-4 border-b bg-gray-50">
                <div className="relative">
                  <Search
                    className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400"
                    size={20}
                  />
                  <input
                    type="text"
                    placeholder="Search outfits..."
                    value={outfitSearchQuery}
                    onChange={(e) => setOutfitSearchQuery(e.target.value)}
                    className="w-full pl-10 pr-4 py-3 border-2 border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all"
                  />
                </div>
              </div>

              {/* Outfits Grid */}
              <div className="p-6">
                {loadingOutfits ? (
                  <div className="flex justify-center py-16">
                    <div className="animate-spin rounded-full h-12 w-12 border-b-4 border-purple-600"></div>
                  </div>
                ) : availableOutfits.length === 0 ? (
                  <div className="text-center py-16">
                    <p className="text-gray-600">
                      No available outfits to add
                    </p>
                  </div>
                ) : (
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
                    {availableOutfits
                      .filter((outfit) => {
                        if (!outfitSearchQuery.trim()) return true;
                        return outfit.name
                          ?.toLowerCase()
                          .includes(outfitSearchQuery.toLowerCase());
                      })
                      .map((outfit) => {
                        const isSelected = selectedOutfitIds.has(outfit.id);
                        return (
                          <div
                            key={outfit.id}
                            onClick={() => toggleOutfitSelection(outfit.id)}
                            className={`cursor-pointer rounded-lg overflow-hidden transition-all ${
                              isSelected
                                ? "ring-4 ring-purple-500 shadow-lg"
                                : "hover:shadow-md"
                            }`}
                          >
                            <div className="aspect-square bg-gray-100 relative">
                              {outfit.imageUrl ? (
                                <img
                                  src={outfit.imageUrl}
                                  alt={outfit.name || "Outfit"}
                                  className="w-full h-full object-cover"
                                />
                              ) : (
                                <div className="w-full h-full flex items-center justify-center">
                                  <span className="text-gray-400 text-sm">
                                    No Image
                                  </span>
                                </div>
                              )}

                              {isSelected && (
                                <div className="absolute inset-0 bg-purple-500 bg-opacity-20 flex items-center justify-center">
                                  <div className="w-12 h-12 bg-white rounded-full flex items-center justify-center shadow-lg">
                                    <svg
                                      className="w-8 h-8 text-purple-500"
                                      fill="none"
                                      viewBox="0 0 24 24"
                                      stroke="currentColor"
                                    >
                                      <path
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                        strokeWidth={3}
                                        d="M5 13l4 4L19 7"
                                      />
                                    </svg>
                                  </div>
                                </div>
                              )}
                            </div>
                            <div className="p-2">
                              <p className="text-sm font-medium text-gray-900 truncate">
                                {outfit.name || `Outfit #${outfit.id}`}
                              </p>
                            </div>
                          </div>
                        );
                      })}
                  </div>
                )}
              </div>

              {/* Add Modal Footer */}
              <div className="p-6 border-t bg-gray-50 rounded-b-2xl">
                <button
                  onClick={handleAddSelectedOutfits}
                  disabled={selectedOutfitIds.size === 0 || addingOutfits}
                  className="w-full py-4 text-lg font-bold bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white rounded-xl transition-all disabled:from-gray-300 disabled:to-gray-400 disabled:cursor-not-allowed shadow-lg hover:shadow-xl flex items-center justify-center gap-2"
                >
                  {addingOutfits ? (
                    <>
                      <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
                      <span>Adding...</span>
                    </>
                  ) : (
                    <>
                      <Plus size={20} />
                      Add ({selectedOutfitIds.size}) to Collection
                    </>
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

export default CollectionDetailModal;
