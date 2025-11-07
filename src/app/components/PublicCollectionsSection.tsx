"use client";

import React, { useState, useEffect } from "react";
import { Layers, ChevronLeft, ChevronRight } from "lucide-react";
import { API_ENDPOINTS } from "../lib/api/config";
import { CollectionDetail } from "../types";
import { useRouter } from "next/navigation";
import PublicCollectionPreviewModal from "./PublicCollectionPreviewModal";

interface CollectionWithOutfits extends CollectionDetail {
  currentImageIndex: number;
}

const PublicCollectionsSection: React.FC = () => {
  const router = useRouter();
  const [collections, setCollections] = useState<CollectionWithOutfits[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedCollectionId, setSelectedCollectionId] = useState<
    number | null
  >(null);
  const [showPreviewModal, setShowPreviewModal] = useState(false);

  // Fetch public collections with their details (including outfits)
  useEffect(() => {
    const fetchPublicCollections = async () => {
      try {
        setLoading(true);

        // First, get the list of public collections
        const response = await fetch(
          `${API_ENDPOINTS.COLLECTION.GET_PUBLIC_COLLECTIONS}?pageNumber=1&pageSize=10`
        );

        if (!response.ok) {
          throw new Error("Failed to fetch public collections");
        }

        const publicCollections = await response.json();
        console.log("Public collections fetched:", publicCollections);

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
                  currentImageIndex: 0, // Initialize slideshow at first image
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

        // Filter out null results and set collections
        const validCollections = collectionsWithDetails.filter(
          (c): c is CollectionWithOutfits => c !== null && c.outfits.length > 0
        );

        console.log("Valid collections with outfits:", validCollections);
        validCollections.forEach((c, index) => {
          console.log(
            `Collection ${index}: ${c.name}, ${c.outfits.length} outfits`
          );
          c.outfits.forEach((outfit, oIndex) => {
            console.log(
              `  Outfit ${oIndex}: ${outfit.name}, imageUrl: ${
                outfit.imageUrl ? "✓" : "✗"
              }`
            );
          });
        });

        setCollections(validCollections);
      } catch (err) {
        console.error("Error fetching public collections:", err);
      } finally {
        setLoading(false);
      }
    };

    fetchPublicCollections();
  }, []);

  // Auto-rotate slideshow for all collections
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
    }, 3000); // Rotate every 3 seconds

    return () => clearInterval(interval);
  }, [collections.length]);

  const handlePrevImage = (
    collectionId: number,
    e: React.MouseEvent<HTMLButtonElement>
  ) => {
    e.stopPropagation();
    setCollections((prevCollections) =>
      prevCollections.map((collection) =>
        collection.id === collectionId
          ? {
              ...collection,
              currentImageIndex:
                collection.currentImageIndex === 0
                  ? collection.outfits.length - 1
                  : collection.currentImageIndex - 1,
            }
          : collection
      )
    );
  };

  const handleNextImage = (
    collectionId: number,
    e: React.MouseEvent<HTMLButtonElement>
  ) => {
    e.stopPropagation();
    setCollections((prevCollections) =>
      prevCollections.map((collection) =>
        collection.id === collectionId
          ? {
              ...collection,
              currentImageIndex:
                (collection.currentImageIndex + 1) % collection.outfits.length,
            }
          : collection
      )
    );
  };

  const handleCollectionClick = (collectionId: number) => {
    setSelectedCollectionId(collectionId);
    setShowPreviewModal(true);
  };

  const handleClosePreviewModal = () => {
    setShowPreviewModal(false);
    setSelectedCollectionId(null);
  };

  if (loading) {
    return (
      <section className="p-6 bg-base-100">
        <h2 className="text-lg font-semibold text-base-content mb-6">
          Explore Public Collections
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
          {[1, 2, 3, 4, 5].map((i) => (
            <div
              key={i}
              className="bg-base-200 rounded-xl shadow-sm overflow-hidden"
            >
              <div className="skeleton aspect-square w-full"></div>
              <div className="p-4 space-y-2">
                <div className="skeleton h-4 w-3/4"></div>
                <div className="skeleton h-3 w-1/2"></div>
              </div>
            </div>
          ))}
        </div>
      </section>
    );
  }

  if (collections.length === 0) {
    return null; // Don't show section if no public collections
  }

  return (
    <section className="bg-gradient-to-br from-base-100 to-base-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 lg:py-20">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h2 className="text-2xl font-bold text-base-content mb-1">
              Explore Public Collections
            </h2>
            <p className="text-sm text-base-content/60">
              Discover curated outfit collections from our community
            </p>
          </div>
          <button
            onClick={() => router.push("/collections")}
            className="px-4 py-2 text-sm font-semibold text-accent hover:text-accent/80 hover:bg-accent/10 rounded-lg transition-all"
          >
            View All
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-6">
          {collections.map((collection) => {
            const currentOutfit =
              collection.outfits[collection.currentImageIndex];

            return (
              <div
                key={collection.id}
                onClick={() => handleCollectionClick(collection.id)}
                className="collection-card rounded-2xl shadow-lg hover:shadow-2xl transition-all cursor-pointer group overflow-hidden transform hover:scale-105 duration-300"
              >
                {/* Slideshow Image - Carousel Style */}
                <div className="relative aspect-square overflow-hidden bg-gradient-to-br from-accent/10 to-error/10">
                  {collection.outfits.length > 0 ? (
                    <div className="relative w-full h-full">
                      W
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
                              onError={(e) => {
                                console.error(
                                  `Failed to load image for outfit ${outfit.id}:`,
                                  outfit.imageUrl
                                );
                              }}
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

                  {/* Slideshow Navigation - Only show if multiple outfits */}
                  {collection.outfits.length > 1 && (
                    <>
                      {/* Previous Button */}
                      <button
                        onClick={(e) => handlePrevImage(collection.id, e)}
                        className="absolute left-2 top-1/2 -translate-y-1/2 w-8 h-8 bg-base-100/80 hover:bg-base-100 rounded-full shadow-lg flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity z-10"
                      >
                        <ChevronLeft size={18} className="text-base-content" />
                      </button>

                      {/* Next Button */}
                      <button
                        onClick={(e) => handleNextImage(collection.id, e)}
                        className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 bg-base-100/80 hover:bg-base-100 rounded-full shadow-lg flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity z-10"
                      >
                        <ChevronRight size={18} className="text-base-content" />
                      </button>

                      {/* Slideshow Indicators */}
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

                  {/* Overlay on hover */}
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
            );
          })}
        </div>

        {/* Public Collection Preview Modal */}
        {showPreviewModal && selectedCollectionId && (
          <PublicCollectionPreviewModal
            collectionId={selectedCollectionId}
            onClose={handleClosePreviewModal}
          />
        )}
      </div>
    </section>
  );
};

export default PublicCollectionsSection;
