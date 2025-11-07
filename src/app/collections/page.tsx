"use client";

import React, { useState, useEffect } from "react";
import { Layers, ChevronLeft, ChevronRight, Search } from "lucide-react";
import { API_ENDPOINTS } from "../lib/api/config";
import { CollectionDetail } from "../types";
import PublicCollectionPreviewModal from "../components/PublicCollectionPreviewModal";
import Header from "../components/shared/Header";

interface CollectionWithOutfits extends CollectionDetail {
  currentImageIndex: number;
}

const PublicCollectionsPage: React.FC = () => {
  const [collections, setCollections] = useState<CollectionWithOutfits[]>([]);
  const [filteredCollections, setFilteredCollections] = useState<
    CollectionWithOutfits[]
  >([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCollectionId, setSelectedCollectionId] = useState<
    number | null
  >(null);
  const [showPreviewModal, setShowPreviewModal] = useState(false);

  // Fetch public collections
  useEffect(() => {
    const fetchPublicCollections = async () => {
      try {
        setLoading(true);

        // Fetch all public collections
        const response = await fetch(
          `${API_ENDPOINTS.COLLECTION.GET_PUBLIC_COLLECTIONS}?pageNumber=1&pageSize=100`
        );

        if (!response.ok) {
          throw new Error("Failed to fetch public collections");
        }

        const publicCollections = await response.json();

        // Fetch details for each collection to get outfits
        const collectionsWithDetails = await Promise.all(
          publicCollections.map(async (collection: any) => {
            try {
              const detailsResponse = await fetch(
                API_ENDPOINTS.COLLECTION.GET_COLLECTION_DETAILS(collection.id)
              );

              if (detailsResponse.ok) {
                const details = await detailsResponse.json();
                return {
                  ...details,
                  currentImageIndex: 0,
                };
              }
              return null;
            } catch (err) {
              console.error(
                `Error fetching details for collection ${collection.id}:`,
                err
              );
              return null;
            }
          })
        );

        // Filter out null results
        const validCollections = collectionsWithDetails.filter(
          (c): c is CollectionWithOutfits => c !== null
        );

        setCollections(validCollections);
        setFilteredCollections(validCollections);
      } catch (err) {
        console.error("Error fetching public collections:", err);
      } finally {
        setLoading(false);
      }
    };

    fetchPublicCollections();
  }, []);

  // Auto-rotate slideshow
  useEffect(() => {
    if (collections.length === 0) return;

    const interval = setInterval(() => {
      setCollections((prevCollections) =>
        prevCollections.map((collection) => ({
          ...collection,
          currentImageIndex:
            collection.outfits.length > 0
              ? (collection.currentImageIndex + 1) % collection.outfits.length
              : 0,
        }))
      );
      // Also update filtered collections
      setFilteredCollections((prevFiltered) =>
        prevFiltered.map((collection) => ({
          ...collection,
          currentImageIndex:
            collection.outfits.length > 0
              ? (collection.currentImageIndex + 1) % collection.outfits.length
              : 0,
        }))
      );
    }, 3000);

    return () => clearInterval(interval);
  }, [collections.length]);

  // Filter collections by search query
  useEffect(() => {
    if (searchQuery.trim() === "") {
      setFilteredCollections(collections);
    } else {
      const query = searchQuery.toLowerCase();
      const filtered = collections.filter(
        (collection) =>
          collection.name.toLowerCase().includes(query) ||
          (collection.description?.toLowerCase().includes(query) ?? false)
      );
      setFilteredCollections(filtered);
    }
  }, [searchQuery, collections]);

  const handlePrevImage = (
    collectionId: number,
    e: React.MouseEvent<HTMLButtonElement>
  ) => {
    e.stopPropagation();
    const updateCollection = (c: CollectionWithOutfits) =>
      c.id === collectionId
        ? {
            ...c,
            currentImageIndex:
              c.currentImageIndex === 0
                ? c.outfits.length - 1
                : c.currentImageIndex - 1,
          }
        : c;
    setCollections((prev) => prev.map(updateCollection));
    setFilteredCollections((prev) => prev.map(updateCollection));
  };

  const handleNextImage = (
    collectionId: number,
    e: React.MouseEvent<HTMLButtonElement>
  ) => {
    e.stopPropagation();
    const updateCollection = (c: CollectionWithOutfits) =>
      c.id === collectionId
        ? {
            ...c,
            currentImageIndex: (c.currentImageIndex + 1) % c.outfits.length,
          }
        : c;
    setCollections((prev) => prev.map(updateCollection));
    setFilteredCollections((prev) => prev.map(updateCollection));
  };

  const handleCollectionClick = (collectionId: number) => {
    setSelectedCollectionId(collectionId);
    setShowPreviewModal(true);
  };

  const handleClosePreviewModal = () => {
    setShowPreviewModal(false);
    setSelectedCollectionId(null);
  };

  return (
    <div className="flex flex-col min-h-screen bg-base-100">
      <Header />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex-1">
        {/* Page Header */}
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-base-content mb-2">
            Public Collections
          </h1>
          <p className="text-lg text-base-content/60">
            Explore curated outfit collections from our community
          </p>
        </div>

        {/* Search Bar */}
        <div className="mb-8">
          <div className="relative max-w-md">
            <Search
              className="absolute left-3 top-1/2 -translate-y-1/2 text-base-content/40"
              size={20}
            />
            <input
              type="text"
              placeholder="Search collections..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-3 border border-base-300 bg-base-100 text-base-content rounded-lg focus:ring-2 focus:ring-accent focus:border-transparent outline-none transition-all placeholder:text-base-content/40"
            />
          </div>
        </div>

        {/* Collections Count */}
        {!loading && (
          <div className="mb-6 text-base-content/60">
            <span className="font-semibold text-base-content">
              {filteredCollections.length}
            </span>{" "}
            {filteredCollections.length === 1 ? "collection" : "collections"}{" "}
            found
          </div>
        )}

        {/* Collections Grid */}
        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-6">
            {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((i) => (
              <div
                key={i}
                className="bg-base-200 rounded-2xl shadow-sm overflow-hidden"
              >
                <div className="skeleton aspect-square w-full"></div>
                <div className="p-4 space-y-2">
                  <div className="skeleton h-4 w-3/4"></div>
                  <div className="skeleton h-3 w-1/2"></div>
                </div>
              </div>
            ))}
          </div>
        ) : filteredCollections.length === 0 ? (
          <div className="text-center py-16">
            <Layers size={64} className="mx-auto text-base-300 mb-4" />
            <p className="text-base-content/60 text-lg mb-2">
              {searchQuery
                ? "No collections found matching your search"
                : "No public collections available"}
            </p>
            {searchQuery && (
              <button
                onClick={() => setSearchQuery("")}
                className="mt-4 px-4 py-2 text-accent hover:text-accent/80 font-medium transition-colors"
              >
                Clear search
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-6">
            {filteredCollections.map((collection) => (
              <div
                key={collection.id}
                onClick={() => handleCollectionClick(collection.id)}
                className="bg-base-200 rounded-2xl shadow-lg hover:shadow-2xl transition-all cursor-pointer group overflow-hidden transform hover:scale-105 duration-300 border border-base-300"
              >
                {/* Slideshow Image */}
                <div className="relative aspect-square overflow-hidden bg-gradient-to-br from-accent/10 to-error/10">
                  {collection.outfits.length > 0 ? (
                    <div className="relative w-full h-full">
                      {collection.outfits.map((outfit, index) => (
                        <div
                          key={outfit.id}
                          className="absolute inset-0 w-full h-full transition-transform duration-700 ease-in-out"
                          style={{
                            transform: `translateX(${
                              (index - collection.currentImageIndex) * 100
                            }%)`,
                          }}
                        >
                          {outfit.imageUrl ? (
                            <img
                              src={outfit.imageUrl}
                              alt={outfit.name || "Outfit"}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-accent/20 to-error/20">
                              <Layers size={48} className="text-accent/50" />
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  ) : collection.imageCoverUrl ? (
                    <img
                      src={collection.imageCoverUrl}
                      alt={collection.name}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center">
                      <Layers size={64} className="text-accent/30" />
                    </div>
                  )}

                  {/* Navigation Buttons */}
                  {collection.outfits.length > 1 && (
                    <>
                      <button
                        onClick={(e) => handlePrevImage(collection.id, e)}
                        className="absolute left-2 top-1/2 -translate-y-1/2 w-8 h-8 bg-base-100/80 hover:bg-base-100 rounded-full shadow-lg flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity z-10"
                      >
                        <ChevronLeft size={18} className="text-base-content" />
                      </button>
                      <button
                        onClick={(e) => handleNextImage(collection.id, e)}
                        className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 bg-base-100/80 hover:bg-base-100 rounded-full shadow-lg flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity z-10"
                      >
                        <ChevronRight size={18} className="text-base-content" />
                      </button>

                      {/* Indicators */}
                      <div className="absolute bottom-2 left-1/2 -translate-x-1/2 flex gap-1.5 z-10">
                        {collection.outfits.map((_, index) => (
                          <div
                            key={index}
                            className={`h-1.5 rounded-full transition-all ${
                              index === collection.currentImageIndex
                                ? "w-6 bg-white"
                                : "w-1.5 bg-white/50"
                            }`}
                          />
                        ))}
                      </div>
                    </>
                  )}

                  {/* Outfit Count Badge */}
                  <div className="absolute top-3 left-3 bg-base-100/95 backdrop-blur-sm text-accent px-2.5 py-1 rounded-full shadow-md flex items-center gap-1">
                    <Layers size={12} />
                    <span className="text-xs font-bold">
                      {collection.outfits.length}
                    </span>
                  </div>

                  {/* Overlay */}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/30 to-transparent opacity-0 group-hover:opacity-100 transition-opacity"></div>
                </div>

                {/* Collection Info */}
                <div className="p-4">
                  <h3 className="font-bold text-base-content truncate mb-1 group-hover:text-accent transition-colors">
                    {collection.name}
                  </h3>
                  {collection.description && (
                    <p className="text-xs text-base-content/60 line-clamp-2 mb-2">
                      {collection.description}
                    </p>
                  )}
                  <div className="flex items-center gap-2">
                    <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-semibold bg-accent/20 text-accent">
                      Public
                    </span>
                    {collection.outfits.length > 1 && (
                      <span className="text-xs text-base-content/50">
                        {collection.currentImageIndex + 1} /{" "}
                        {collection.outfits.length}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Preview Modal */}
      {showPreviewModal && selectedCollectionId && (
        <PublicCollectionPreviewModal
          collectionId={selectedCollectionId}
          onClose={handleClosePreviewModal}
        />
      )}
    </div>
  );
};

export default PublicCollectionsPage;
