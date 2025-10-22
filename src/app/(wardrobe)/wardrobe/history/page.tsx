"use client";

import { Header, Sidebar } from "../../../components";
import { Button, Container, Grid } from "../../../components/ui";
import { useState, useEffect } from "react";
import { ArrowLeft, Clock, Save, X, Menu } from "lucide-react";
import { useAuth } from "../../../contexts/AuthContext";
import { useRouter } from "next/navigation";
import { API_ENDPOINTS, getAuthHeaders } from "../../../lib/api/config";
import { HistoryBoardImage, Board } from "../../../types";
import ImageLightbox from "../[boardId]/components/ImageLightbox";

export default function HistoryBoardPage() {
  const router = useRouter();
  const { user } = useAuth();

  const [images, setImages] = useState<HistoryBoardImage[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);
  const [imageLoadingStates, setImageLoadingStates] = useState<
    Record<number, boolean>
  >({});
  const [imageErrors, setImageErrors] = useState<Record<number, boolean>>({});
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);

  // Save to board functionality
  const [showSaveBoardModal, setShowSaveBoardModal] = useState(false);
  const [selectedImage, setSelectedImage] = useState<{
    url: string;
    fileName: string;
  } | null>(null);
  const [userBoards, setUserBoards] = useState<Board[]>([]);
  const [loadingBoards, setLoadingBoards] = useState(false);
  const [savingToBoard, setSavingToBoard] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  // Check authentication before loading UI
  useEffect(() => {
    const checkAuth = () => {
      const storedUser = localStorage.getItem("user");
      const storedToken = localStorage.getItem("accessToken");

      if (!storedUser || !storedToken) {
        setAuthError("Authentication token not found. Please log in again.");
        setLoading(false);
        return false;
      }

      return true;
    };

    const isAuthenticated = checkAuth();
    if (!isAuthenticated) {
      return;
    }
  }, []);

  // Fetch history images
  useEffect(() => {
    const fetchHistoryImages = async () => {
      if (!user?.id) {
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        setError(null);

        const token = localStorage.getItem("accessToken");
        if (!token) {
          throw new Error(
            "Authentication token not found. Please log in again."
          );
        }

        const endpoint = API_ENDPOINTS.BOARD.GET_HISTORY_BOARD_IMAGES(
          user.id,
          240
        );
        console.log("📜 Fetching history images from:", endpoint);

        const response = await fetch(endpoint, {
          headers: getAuthHeaders(token),
        });

        if (!response.ok) {
          if (response.status === 401) {
            throw new Error("Authentication failed. Please log in again.");
          } else if (response.status === 404) {
            throw new Error("History board not found.");
          }
          throw new Error(
            `Failed to fetch history images: ${response.statusText}`
          );
        }

        const data = await response.json();
        console.log("📜 History images received:", data);

        const historyImages: HistoryBoardImage[] = Array.isArray(data)
          ? data
          : [];

        setImages(historyImages);

        // Initialize loading states
        const loadingStates: Record<number, boolean> = {};
        historyImages.forEach((img) => {
          loadingStates[img.id] = true;
        });
        setImageLoadingStates(loadingStates);

        console.log(`✅ Loaded ${historyImages.length} history images`);
      } catch (err) {
        console.error("Error fetching history images:", err);
        setError(
          err instanceof Error ? err.message : "Failed to load history images"
        );
      } finally {
        setLoading(false);
      }
    };

    fetchHistoryImages();
  }, [user?.id]);

  const handleImageLoad = (imageId: number) => {
    setImageLoadingStates((prev) => ({
      ...prev,
      [imageId]: false,
    }));
  };

  const handleImageError = (imageId: number, imageUrl: string) => {
    console.error(`❌ Failed to load image ${imageId}`);
    setImageLoadingStates((prev) => ({
      ...prev,
      [imageId]: false,
    }));
    setImageErrors((prev) => ({
      ...prev,
      [imageId]: true,
    }));
  };

  const handleImageClick = (index: number) => {
    setCurrentImageIndex(index);
    setLightboxOpen(true);
  };

  // Fetch user's boards
  const fetchUserBoards = async () => {
    if (!user?.id) {
      setSaveError("User not found. Please log in again.");
      return;
    }

    setLoadingBoards(true);
    setSaveError(null);

    try {
      const accessToken = localStorage.getItem("accessToken");
      if (!accessToken) {
        throw new Error("Please log in again.");
      }

      const response = await fetch(
        API_ENDPOINTS.BOARD.GET_USER_BOARDS(user.id),
        {
          method: "GET",
          headers: {
            Authorization: `Bearer ${accessToken}`,
            "Content-Type": "application/json",
          },
        }
      );

      if (!response.ok) {
        throw new Error(`Failed to fetch boards: ${response.statusText}`);
      }

      const data = await response.json();
      const boards: Board[] = data.boards || [];
      setUserBoards(boards);
    } catch (err) {
      const errorMessage =
        err instanceof Error ? err.message : "Failed to load boards";
      setSaveError(errorMessage);
      console.error("Failed to fetch boards:", err);
    } finally {
      setLoadingBoards(false);
    }
  };

  // Open save modal
  const handleSaveClick = (
    imageUrl: string,
    fileName: string,
    event: React.MouseEvent
  ) => {
    event.stopPropagation(); // Prevent opening lightbox
    setSelectedImage({ url: imageUrl, fileName });
    setShowSaveBoardModal(true);
    fetchUserBoards();
  };

  // Save image to selected board
  const handleSaveToBoard = async (boardId: number) => {
    if (!selectedImage) return;

    setSavingToBoard(true);
    setSaveError(null);

    try {
      const accessToken = localStorage.getItem("accessToken");
      if (!accessToken) {
        throw new Error("Please log in again.");
      }

      console.log("� Saving image to board:", boardId);
      console.log("📄 Filename:", selectedImage.fileName);

      const response = await fetch(
        API_ENDPOINTS.BOARD.SAVE_URL_TO_BOARD(boardId),
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${accessToken}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify(selectedImage.url),
        }
      );

      if (!response.ok) {
        const errorText = await response.text();
        console.error("❌ Save failed:", errorText);
        throw new Error(`Failed to save image: ${response.statusText}`);
      }

      const result = await response.json();
      console.log("✅ Image saved to board successfully!", result);
      console.log("📝 New board image ID:", result.boardImageId);
      console.log("📄 New filename:", result.fileName);
      console.log("🔗 New URL:", result.url);

      setShowSaveBoardModal(false);
      setSelectedImage(null);
      alert("✅ Image saved to board successfully!");
    } catch (err) {
      const errorMessage =
        err instanceof Error ? err.message : "Failed to save image";
      setSaveError(errorMessage);
      console.error("Failed to save image to board:", err);
    } finally {
      setSavingToBoard(false);
    }
  };

  return (
    <div className="min-h-screen bg-white">
      {/* Authentication Error */}
      {authError && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-[60]">
          <div className="max-w-md mx-4 p-6 bg-red-50 rounded-xl border border-red-200 shadow-2xl">
            <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <svg
                className="w-8 h-8 text-red-600"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                />
              </svg>
            </div>
            <h3 className="text-lg font-semibold text-gray-900 mb-2 text-center">
              Authentication Required
            </h3>
            <p className="text-sm text-gray-600 mb-4 text-center">
              {authError}
            </p>
            <button
              onClick={() => router.push("/login")}
              className="w-full px-6 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg font-medium transition-colors"
            >
              Go to Login
            </button>
          </div>
        </div>
      )}

      {/* Header */}
      <Header />

      <div className="flex h-screen">
        {/* Desktop Sidebar */}
        <div className="hidden lg:block">
          <Sidebar />
        </div>

        {/* Mobile Sidebar Overlay */}
        {isMobileSidebarOpen && (
          <div className="lg:hidden fixed inset-0 z-50">
            <div
              className="absolute inset-0 backdrop-blur-sm  bg-opacity-50"
              onClick={() => setIsMobileSidebarOpen(false)}
            />
            <div className="absolute left-0 top-0 h-full w-64 bg-white shadow-xl">
              <Sidebar />
            </div>
          </div>
        )}

        {/* Main Content */}
        <main className="flex-1 overflow-y-auto bg-white">
          <Container maxWidth="xl">
            {/* Mobile Menu Button & Back Button */}
            <div className="flex items-center gap-2 mb-6 sm:mb-8">
              <Button
                variant="ghost"
                size="lg"
                icon={Menu}
                onClick={() => setIsMobileSidebarOpen(true)}
                className="lg:hidden"
              >
                <span className="sm:hidden"></span>
                <span className="hidden sm:inline"></span>
              </Button>
              <Button
                variant="ghost"
                size="lg"
                icon={ArrowLeft}
                onClick={() => router.push("/wardrobe")}
              >
                <span className="sm:hidden">Back</span>
                <span className="hidden sm:inline">Back</span>
              </Button>
            </div>

            {/* Page Title */}
            <div className="mb-6">
              <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 flex items-center gap-3">
                <Clock size={24} className="sm:w-8 sm:h-8 text-indigo-600" />
                History Board
              </h1>
              <p className="text-sm sm:text-base text-gray-600 mt-1">
                All your AI generated try-on images
              </p>
            </div>

            {/* Loading State */}
            {loading && (
              <div className="flex items-center justify-center py-20">
                <div className="animate-spin rounded-full h-12 w-12 border-4 border-indigo-500 border-t-transparent"></div>
              </div>
            )}

            {/* Error State */}
            {error && !loading && (
              <div className="bg-red-50 border border-red-200 rounded-lg p-6 text-center">
                <p className="text-red-600 mb-4">{error}</p>
                <Button
                  variant="danger"
                  size="md"
                  onClick={() => router.push("/wardrobe")}
                >
                  Back to Wardrobe
                </Button>
              </div>
            )}

            {/* Empty State */}
            {!loading && !error && images.length === 0 && (
              <div className="text-center py-20">
                <div className="w-24 h-24 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-6">
                  <Clock size={48} className="text-gray-400" />
                </div>
                <h2 className="text-xl sm:text-2xl font-semibold text-gray-900 mb-2">
                  No History Yet
                </h2>
                <p className="text-sm sm:text-base text-gray-600 mb-6">
                  Your generated AI try-on images will appear here
                </p>
                <Button
                  variant="primary"
                  size="md"
                  onClick={() => router.push("/generate")}
                  className="bg-indigo-600 hover:bg-indigo-700"
                >
                  Generate Your First Image
                </Button>
              </div>
            )}

            {/* Images Grid */}
            {!loading && !error && images.length > 0 && (
              <Grid cols={{ default: 2, sm: 3, md: 4, lg: 5 }} gap={4}>
                {images.map((image, index) => (
                  <div
                    key={image.id}
                    className="group cursor-pointer"
                    onClick={() => handleImageClick(index)}
                  >
                    <div className="relative aspect-square rounded-2xl overflow-hidden bg-gray-200 group-hover:shadow-lg transition-shadow">
                      {/* Skeleton while loading */}
                      {imageLoadingStates[image.id] && (
                        <div className="skeleton w-full h-full absolute inset-0"></div>
                      )}

                      {/* Image or Error State */}
                      {imageErrors[image.id] ? (
                        <div className="w-full h-full flex flex-col items-center justify-center bg-red-50 border-2 border-red-200">
                          <svg
                            className="w-12 h-12 text-red-400 mb-2"
                            fill="none"
                            stroke="currentColor"
                            viewBox="0 0 24 24"
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              strokeWidth={2}
                              d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
                            />
                          </svg>
                          <p className="text-red-600 text-xs text-center px-2">
                            Failed to load
                          </p>
                        </div>
                      ) : image.url ? (
                        <>
                          {/* Actual Image */}
                          <img
                            src={image.url}
                            alt={image.fileName}
                            className="w-full h-full object-cover"
                            onLoad={() => handleImageLoad(image.id)}
                            onError={() =>
                              handleImageError(image.id, image.url)
                            }
                          />
                        </>
                      ) : (
                        <div className="w-full h-full flex items-center justify-center bg-yellow-50 border-2 border-yellow-200">
                          <p className="text-yellow-600 text-xs text-center px-2">
                            No URL
                          </p>
                        </div>
                      )}

                      {/* Save to Board Button - appears on hover */}
                      <button
                        onClick={(e) =>
                          handleSaveClick(image.url, image.fileName, e)
                        }
                        className="absolute top-2 right-2 p-2 bg-indigo-600 text-white rounded-lg opacity-0 group-hover:opacity-100 hover:bg-indigo-700 transition-all duration-200 z-10"
                        title="Save to board"
                      >
                        <Save size={16} />
                      </button>

                      {/* Hover overlay */}
                      <div className="absolute inset-0 backdrop-blur-sm  opacity-0 group-hover:opacity-20 transition-opacity duration-200"></div>
                    </div>

                    {/* Image filename tooltip */}
                    <div className="mt-2 opacity-0 group-hover:opacity-100 transition-opacity">
                      <p className="text-xs text-gray-600 truncate">
                        {image.fileName}
                      </p>
                    </div>
                  </div>
                ))}
              </Grid>
            )}
          </Container>
        </main>
      </div>

      {/* Image Lightbox */}
      <ImageLightbox
        images={images.map((img) => ({
          id: img.id,
          fileName: img.fileName,
          url: img.url,
        }))}
        currentIndex={currentImageIndex}
        isOpen={lightboxOpen}
        onClose={() => setLightboxOpen(false)}
      />

      {/* Save to Board Modal */}
      {showSaveBoardModal && (
        <div className="fixed inset-0 backdrop-blur-sm bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md max-h-[80vh] flex flex-col">
            {/* Header */}
            <div className="bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between rounded-t-2xl shrink-0">
              <h2 className="text-xl font-semibold text-gray-900">
                Save to Board
              </h2>
              <button
                onClick={() => {
                  setShowSaveBoardModal(false);
                  setSelectedImage(null);
                }}
                className="p-1 hover:bg-gray-100 rounded-full transition-colors"
                disabled={savingToBoard}
              >
                <X size={20} className="text-gray-500" />
              </button>
            </div>

            {/* Content */}
            <div className="flex-1 overflow-y-auto px-6 py-4">
              {/* Error Message */}
              {saveError && (
                <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg">
                  <p className="text-red-600 text-sm">{saveError}</p>
                </div>
              )}

              {/* Loading State */}
              {loadingBoards && (
                <div className="flex items-center justify-center py-8">
                  <div className="animate-spin rounded-full h-8 w-8 border-4 border-indigo-500 border-t-transparent"></div>
                </div>
              )}

              {/* No Boards */}
              {!loadingBoards && userBoards.length === 0 && (
                <div className="text-center py-8">
                  <p className="text-gray-600 mb-4">No boards found</p>
                  <Button
                    variant="primary"
                    size="md"
                    onClick={() => router.push("/wardrobe")}
                    className="bg-indigo-600 hover:bg-indigo-700"
                  >
                    Create Your First Board
                  </Button>
                </div>
              )}

              {/* Boards List */}
              {!loadingBoards && userBoards.length > 0 && (
                <div className="space-y-2">
                  <p className="text-sm text-gray-600 mb-4">
                    Select a board to save this image:
                  </p>
                  {userBoards.map((board) => (
                    <button
                      key={board.id}
                      onClick={() => handleSaveToBoard(board.id)}
                      disabled={savingToBoard}
                      className="w-full flex items-center space-x-3 p-3 border border-gray-200 rounded-lg hover:border-indigo-500 hover:bg-indigo-50 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {/* Board Cover */}
                      <div className="w-16 h-16 bg-gray-200 rounded-lg overflow-hidden flex-shrink-0">
                        {board.coverImageUrl ? (
                          <img
                            src={board.coverImageUrl}
                            alt={board.title}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-gray-400">
                            <svg
                              className="w-8 h-8"
                              fill="none"
                              stroke="currentColor"
                              viewBox="0 0 24 24"
                            >
                              <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth={2}
                                d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
                              />
                            </svg>
                          </div>
                        )}
                      </div>

                      {/* Board Info */}
                      <div className="flex-1 text-left">
                        <h3 className="font-semibold text-gray-900">
                          {board.title}
                        </h3>
                        {board.description && (
                          <p className="text-xs text-gray-600 line-clamp-1">
                            {board.description}
                          </p>
                        )}
                      </div>

                      {/* Save Icon */}
                      <Save className="w-5 h-5 text-gray-400" />
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="bg-gray-50 border-t border-gray-200 px-6 py-4 rounded-b-2xl shrink-0">
              <Button
                variant="secondary"
                size="md"
                onClick={() => {
                  setShowSaveBoardModal(false);
                  setSelectedImage(null);
                }}
                disabled={savingToBoard}
                fullWidth
              >
                {savingToBoard ? "Saving..." : "Cancel"}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
