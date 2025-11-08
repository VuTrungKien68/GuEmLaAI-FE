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
  const [searchQuery, setSearchQuery] = useState("");

  // Fetch public collections with their details (including outfits)
  useEffect(() => {
    const fetchPublicCollections = async () => {
      try {
        setLoading(true);
        console.log("🔄 Starting to fetch public collections...");

        // First, get the list of public collections
        const publicCollectionsUrl = `${API_ENDPOINTS.COLLECTION.GET_PUBLIC_COLLECTIONS}?pageNumber=1&pageSize=50`;
        console.log("📡 Fetching from URL:", publicCollectionsUrl);

        const response = await fetch(publicCollectionsUrl);

        if (!response.ok) {
          const errorText = await response.text();
          console.error(
            "❌ Failed to fetch public collections. Status:",
            response.status
          );
          console.error("Error details:", errorText);
          throw new Error(
            `Failed to fetch public collections: ${response.status}`
          );
        }

        const publicCollections = await response.json();
        console.log("✅ Public collections fetched:", publicCollections);
        console.log(
          "📊 Total collections received:",
          publicCollections.length || publicCollections.collections?.length
        );

        // Handle both array and object with collections property
        const collectionsArray = Array.isArray(publicCollections)
          ? publicCollections
          : publicCollections.collections || [];

        if (collectionsArray.length === 0) {
          console.warn("⚠️ No public collections returned from API");
          setCollections([]);
          setLoading(false);
          return;
        }

        console.log("🔍 Fetching details for each collection...");

        // Fetch details for each collection to get outfits
        const collectionsWithDetails = await Promise.all(
          collectionsArray.map(async (collection: any, index: number) => {
            try {
              const detailsUrl =
                API_ENDPOINTS.COLLECTION.GET_COLLECTION_DETAILS(collection.id);
              console.log(
                `📥 [${index + 1}/${
                  collectionsArray.length
                }] Fetching details for collection ${collection.id} (${
                  collection.name
                })`
              );

              const detailsResponse = await fetch(detailsUrl);

              if (detailsResponse.ok) {
                const details = await detailsResponse.json();
                console.log(
                  `✅ [${index + 1}] Collection ${collection.id}: ${
                    details.outfits?.length || 0
                  } outfits`
                );
                return {
                  ...details,
                  currentImageIndex: 0, // Initialize slideshow at first image
                };
              } else {
                console.warn(
                  `⚠️ [${index + 1}] Failed to fetch details for collection ${
                    collection.id
                  }: ${detailsResponse.status}`
                );
                return null;
              }
            } catch (err) {
              console.error(
                `❌ [${index + 1}] Error fetching details for collection ${
                  collection.id
                }:`,
                err
              );
              return null;
            }
          })
        );

        console.log("🎬 All detail fetches completed");

        // Filter out null results and set collections
        const validCollections = collectionsWithDetails.filter(
          (c): c is CollectionWithOutfits =>
            c !== null && c.outfits && c.outfits.length > 0
        );

        console.log(
          "📈 Valid collections with outfits:",
          validCollections.length
        );
        validCollections.forEach((c, index) => {
          console.log(
            `  📦 [${index + 1}] ${c.name}: ${c.outfits.length} outfits`
          );
          c.outfits.forEach((outfit, oIndex) => {
            console.log(
              `    👕 Outfit ${oIndex + 1}: ${outfit.name}, imageUrl: ${
                outfit.imageUrl ? "✓" : "✗"
              }`
            );
          });
        });

        setCollections(validCollections);
        console.log(
          "✨ State updated with",
          validCollections.length,
          "collections"
        );
      } catch (err) {
        console.error("❌ Error fetching public collections:", err);
        setCollections([]);
      } finally {
        setLoading(false);
        console.log("✅ Loading complete");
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
      <section className="bg-gradient-to-br from-base-100 to-base-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 lg:py-20">
          <div className="mb-8">
            <h2 className="text-2xl font-bold text-base-content mb-1">
              Public Collections
            </h2>
            <p className="text-sm text-base-content/60 mb-6">
              Explore curated outfit collections from our community
            </p>
            <div className="relative max-w-md">
              <svg
                className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-base-content/60"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
                />
              </svg>
              <input
                type="text"
                placeholder="Search collections..."
                disabled
                className="w-full pl-10 pr-4 py-2 rounded-lg bg-base-200 border border-base-300 text-base-content placeholder-base-content/50 opacity-50 cursor-not-allowed"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-6">
            {[1, 2, 3, 4, 5].map((i) => (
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
        </div>
      </section>
    );
  }

  return (
    <section className="bg-gradient-to-br from-base-100 to-base-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 lg:py-20">
        {/* Header Section */}
        <div className="mb-8">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="text-2xl font-bold text-base-content mb-1">
                Public Collections
              </h2>
              <p className="text-sm text-base-content/60">
                Explore curated outfit collections from our community
              </p>
            </div>
          </div>

          {/* Search Bar */}
          <div className="relative max-w-md">
            <svg
              className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-base-content/60"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
              />
            </svg>
            <input
              type="text"
              placeholder="Search collections..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2 rounded-lg bg-base-200 border border-base-300 text-base-content placeholder-base-content/50 focus:outline-none focus:border-accent transition-colors"
            />
          </div>

          {/* Collection Count */}
          {collections.length > 0 && (
            <p className="text-sm text-base-content/60 mt-4">
              <span className="font-semibold text-base-content">
                {collections.length}
              </span>{" "}
              collections found
            </p>
          )}
        </div>

        {/* Collections Grid */}
        {collections.length > 0 ? (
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
                          <ChevronLeft
                            size={18}
                            className="text-base-content"
                          />
                        </button>

                        {/* Next Button */}
                        <button
                          onClick={(e) => handleNextImage(collection.id, e)}
                          className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 bg-base-100/80 hover:bg-base-100 rounded-full shadow-lg flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity z-10"
                        >
                          <ChevronRight
                            size={18}
                            className="text-base-content"
                          />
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
        ) : (
          <div className="text-center py-12">
            <Layers size={64} className="mx-auto text-base-content/20 mb-4" />
            <p className="text-base-content/60 text-lg">
              No public collections available yet
            </p>
          </div>
        )}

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
