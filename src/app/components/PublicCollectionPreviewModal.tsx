"use client";

import React, { useState, useEffect } from "react";
import { X, Layers } from "lucide-react";
import { API_ENDPOINTS } from "../lib/api/config";
import { CollectionDetail } from "../types";

interface PublicCollectionPreviewModalProps {
  collectionId: number;
  onClose: () => void;
}

const PublicCollectionPreviewModal: React.FC<PublicCollectionPreviewModalProps> = ({
  collectionId,
  onClose,
}) => {
  const [collection, setCollection] = useState<CollectionDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchCollectionDetails();
  }, [collectionId]);

  const fetchCollectionDetails = async () => {
    try {
      setLoading(true);
      setError(null);

      const response = await fetch(
        API_ENDPOINTS.COLLECTION.GET_COLLECTION_DETAILS(collectionId)
      );

      if (!response.ok) {
        throw new Error("Failed to fetch collection details");
      }

      const data = await response.json();
      setCollection(data);
    } catch (err) {
      console.error("Error fetching collection details:", err);
      setError("Failed to load collection");
    } finally {
      setLoading(false);
    }
  };

  const handleBackdropClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (e.target === e.currentTarget) {
      onClose();
    }
  };

  return (
    <div
      className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4"
      onClick={handleBackdropClick}
    >
      <div className="bg-white rounded-2xl w-full max-w-6xl max-h-[90vh] overflow-hidden shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-200 bg-gradient-to-r from-purple-50 to-pink-50">
          <div className="flex-1">
            {loading ? (
              <div className="skeleton h-8 w-64 mb-2"></div>
            ) : (
              <>
                <h2 className="text-2xl font-bold text-gray-900 mb-1">
                  {collection?.name}
                </h2>
                {collection?.description && (
                  <p className="text-sm text-gray-600">{collection.description}</p>
                )}
              </>
            )}
          </div>
          <button
            onClick={onClose}
            className="ml-4 p-2 hover:bg-white rounded-full transition-colors"
          >
            <X size={24} className="text-gray-600" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 overflow-y-auto" style={{ maxHeight: "calc(90vh - 120px)" }}>
          {loading ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
              {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((i) => (
                <div key={i} className="aspect-square rounded-lg skeleton"></div>
              ))}
            </div>
          ) : error ? (
            <div className="text-center py-12">
              <p className="text-red-500 mb-4">{error}</p>
              <button
                onClick={fetchCollectionDetails}
                className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors"
              >
                Try Again
              </button>
            </div>
          ) : collection && collection.outfits.length > 0 ? (
            <>
              {/* Outfit Count */}
              <div className="flex items-center gap-2 mb-6 text-gray-600">
                <Layers size={20} />
                <span className="font-semibold">
                  {collection.outfits.length} {collection.outfits.length === 1 ? "Outfit" : "Outfits"}
                </span>
              </div>

              {/* Outfits Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
                {collection.outfits.map((outfit) => (
                  <div
                    key={outfit.id}
                    className="group cursor-pointer"
                  >
                    <div className="aspect-square rounded-lg overflow-hidden bg-gray-100 mb-2 relative hover:shadow-lg transition-shadow">
                      {outfit.imageUrl ? (
                        <img
                          src={outfit.imageUrl}
                          alt={outfit.name || "Outfit"}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-purple-200 to-pink-200">
                          <Layers size={32} className="text-purple-400 opacity-50" />
                        </div>
                      )}
                      {/* Hover Overlay */}
                      <div className="absolute inset-0 bg-black opacity-0 group-hover:opacity-10 transition-opacity duration-200"></div>
                    </div>
                    {outfit.name && (
                      <p className="text-sm text-gray-700 truncate font-medium">
                        {outfit.name}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </>
          ) : (
            <div className="text-center py-12">
              <Layers size={64} className="mx-auto text-gray-300 mb-4" />
              <p className="text-gray-500">No outfits in this collection</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default PublicCollectionPreviewModal;
