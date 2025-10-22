"use client";

import { Header, Sidebar } from "../../../components";
import { Button, Container, Grid } from "../../../components/ui";
import { useState, useEffect } from "react";
import { ArrowLeft, Plus, MoreHorizontal, Trash2, X, Menu } from "lucide-react";
import { useAuth } from "../../../contexts/AuthContext";
import { useRouter, useParams } from "next/navigation";
import { API_ENDPOINTS, getAuthHeaders } from "../../../lib/api/config";
import { Board, BoardImageResponse } from "../../../types";
import ImageLightbox from "./components/ImageLightbox";
import UploadImageModal from "./components/UploadImageModal";

export default function BoardDetailPage() {
  const router = useRouter();
  const params = useParams();
  const { user } = useAuth();
  const boardId = params?.boardId as string;

  const [board, setBoard] = useState<Board | null>(null);
  const [images, setImages] = useState<BoardImageResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);
  const [imageLoadingStates, setImageLoadingStates] = useState<
    Record<number, boolean>
  >({});
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [uploadModalOpen, setUploadModalOpen] = useState(false);
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [imageToDelete, setImageToDelete] = useState<number | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);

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

  // Fetch board details and images
  useEffect(() => {
    const fetchBoardData = async () => {
      if (!user?.id || !boardId) {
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

        // Fetch board images
        const endpoint = API_ENDPOINTS.BOARD.GET_BOARD_IMAGES(
          parseInt(boardId)
        );
        console.log("Fetching board images from:", endpoint);

        const response = await fetch(endpoint, {
          headers: getAuthHeaders(token),
        });

        console.log("Response status:", response.status);

        if (!response.ok) {
          const errorText = await response.text();
          console.error("Error response body:", errorText);

          if (response.status === 401) {
            throw new Error("Authentication failed. Please log in again.");
          } else if (response.status === 404) {
            throw new Error("Board not found.");
          } else if (response.status === 500) {
            throw new Error("Server error. Please try again later.");
          }

          throw new Error(
            `Failed to fetch board images: ${response.status} ${response.statusText}`
          );
        }

        const contentType = response.headers.get("content-type");
        if (!contentType || !contentType.includes("application/json")) {
          const text = await response.text();
          console.error("Non-JSON response:", text);
          throw new Error("Server returned invalid response format");
        }

        const data = await response.json();
        console.log("Board images data received:", data);

        // API returns an array of objects with { id, fileName, url }
        const boardImages: BoardImageResponse[] = Array.isArray(data)
          ? data
          : [];

        console.log(
          `📸 Received ${boardImages.length} images for board ${boardId}`
        );
        boardImages.forEach((img) => {
          console.log(`Image ${img.id}: ${img.fileName}`);
        });

        setImages(boardImages);

        // Initialize loading states for all images
        const loadingStates: Record<number, boolean> = {};
        boardImages.forEach((img) => {
          loadingStates[img.id] = true;
        });
        setImageLoadingStates(loadingStates);

        // Fetch board details from user's boards
        const boardsEndpoint = API_ENDPOINTS.BOARD.GET_USER_BOARDS(user.id);
        const boardsResponse = await fetch(boardsEndpoint, {
          headers: getAuthHeaders(token),
        });

        if (boardsResponse.ok) {
          const boardsData = await boardsResponse.json();
          const userBoards = boardsData.boards || [];
          const currentBoard = userBoards.find(
            (b: Board) => b.id === parseInt(boardId)
          );

          if (currentBoard) {
            console.log("📋 Found board details:", currentBoard);
            setBoard(currentBoard);
          } else {
            console.warn("⚠️ Board not found in user's boards, using default");
            setBoard({
              id: parseInt(boardId),
              title: `Board ${boardId}`,
              description: null,
              createdAt: new Date().toISOString(),
              coverImageId: null,
              coverImageUrl: null,
            });
          }
        } else {
          // Fallback if board details fetch fails
          console.warn("⚠️ Failed to fetch board details, using default");
          setBoard({
            id: parseInt(boardId),
            title: `Board ${boardId}`,
            description: null,
            createdAt: new Date().toISOString(),
            coverImageId: null,
            coverImageUrl: null,
          });
        }
      } catch (err) {
        console.error("Error fetching board data:", err);
        if (err instanceof TypeError && err.message.includes("fetch")) {
          setError(
            "Network error. Please check your connection and ensure the backend server is running."
          );
        } else {
          setError(err instanceof Error ? err.message : "Failed to load board");
        }
      } finally {
        setLoading(false);
      }
    };

    fetchBoardData();
  }, [user?.id, boardId]);

  const handleImageLoad = (imageId: number) => {
    setImageLoadingStates((prev) => ({
      ...prev,
      [imageId]: false,
    }));
  };

  const handleImageError = (imageId: number) => {
    console.error("Image failed to load:", imageId);
    setImageLoadingStates((prev) => ({
      ...prev,
      [imageId]: false,
    }));
  };

  const handleImageClick = (index: number) => {
    setCurrentImageIndex(index);
    setLightboxOpen(true);
  };

  const handleDeleteClick = (imageId: number, event: React.MouseEvent) => {
    event.stopPropagation(); // Prevent opening lightbox
    setImageToDelete(imageId);
    setDeleteConfirmOpen(true);
  };

  const handleDeleteConfirm = async () => {
    if (!imageToDelete) return;

    setDeleting(true);
    try {
      const token = localStorage.getItem("accessToken");
      if (!token) {
        throw new Error("Authentication token not found. Please log in again.");
      }

      console.log("🗑️ Deleting image:", imageToDelete);

      const response = await fetch(
        API_ENDPOINTS.BOARD.REMOVE_IMAGE(imageToDelete),
        {
          method: "DELETE",
          headers: getAuthHeaders(token),
        }
      );

      if (!response.ok) {
        throw new Error(`Failed to delete image: ${response.statusText}`);
      }

      console.log("✅ Image deleted successfully");

      // Remove the image from the state
      setImages((prevImages) =>
        prevImages.filter((img) => img.id !== imageToDelete)
      );

      // Close the modal
      setDeleteConfirmOpen(false);
      setImageToDelete(null);
    } catch (err) {
      console.error("Error deleting image:", err);
      alert(
        err instanceof Error
          ? err.message
          : "Failed to delete image. Please try again."
      );
    } finally {
      setDeleting(false);
    }
  };

  const handleDeleteCancel = () => {
    setDeleteConfirmOpen(false);
    setImageToDelete(null);
  };

  const handleUploadSuccess = async () => {
    console.log("🔄 Refreshing images after upload");

    try {
      const token = localStorage.getItem("accessToken");
      if (!token) return;

      const endpoint = API_ENDPOINTS.BOARD.GET_BOARD_IMAGES(parseInt(boardId));
      const response = await fetch(endpoint, {
        headers: getAuthHeaders(token),
      });

      if (response.ok) {
        const data = await response.json();
        const boardImages: BoardImageResponse[] = Array.isArray(data)
          ? data
          : [];

        console.log(`✅ Refreshed: ${boardImages.length} images`);
        setImages(boardImages);

        // Initialize loading states for new images
        const loadingStates: Record<number, boolean> = {};
        boardImages.forEach((img) => {
          loadingStates[img.id] = true;
        });
        setImageLoadingStates(loadingStates);
      }
    } catch (err) {
      console.error("❌ Error refreshing images:", err);
    }
  };

  const handleSidebarAction = (action: string, data?: unknown) => {
    console.log("Sidebar action:", action, data);
  };

  const handleHeaderAction = (action: string) => {
    console.log("Header action:", action);
  };

  const handleBack = () => {
    router.back();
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
      <Header
        onUpgrade={() => handleHeaderAction("upgrade")}
        onDownload={() => handleHeaderAction("download")}
        onSettings={() => handleHeaderAction("settings")}
        onNotifications={() => handleHeaderAction("notifications")}
        onHelp={() => handleHeaderAction("help")}
        onProfile={() => handleHeaderAction("profile")}
      />

      <div className="flex h-screen">
        {/* Desktop Sidebar */}
        <div className="hidden lg:block">
          <Sidebar
            onCreateNew={() => handleSidebarAction("create-new")}
            onNavigationClick={(itemId) =>
              handleSidebarAction("navigation", itemId)
            }
            onInviteMembers={() => handleSidebarAction("invite-members")}
            onCreateSpace={() => handleSidebarAction("create-space")}
          />
        </div>

        {/* Mobile Sidebar Overlay */}
        {isMobileSidebarOpen && (
          <div className="lg:hidden fixed inset-0 z-50">
            <div
              className="absolute inset-0 backdrop-blur-sm bg-opacity-50"
              onClick={() => setIsMobileSidebarOpen(false)}
            />
            <div className="absolute left-0 top-0 h-full w-64 bg-white shadow-xl">
              <Sidebar
                onCreateNew={() => {
                  handleSidebarAction("create-new");
                  setIsMobileSidebarOpen(false);
                }}
                onNavigationClick={(itemId) => {
                  handleSidebarAction("navigation", itemId);
                  setIsMobileSidebarOpen(false);
                }}
                onInviteMembers={() => {
                  handleSidebarAction("invite-members");
                  setIsMobileSidebarOpen(false);
                }}
                onCreateSpace={() => {
                  handleSidebarAction("create-space");
                  setIsMobileSidebarOpen(false);
                }}
              />
            </div>
          </div>
        )}

        {/* Main Content */}
        <main className="flex-1 overflow-y-auto bg-white">
          <Container maxWidth="xl">
            {/* Mobile Menu Button & Back Button */}
            <div className="flex items-center gap-2 mb-6">
              <Button
                variant="ghost"
                size="md"
                icon={Menu}
                onClick={() => setIsMobileSidebarOpen(true)}
                className="lg:hidden"
              >
                Menu
              </Button>
              <Button
                variant="ghost"
                size="md"
                icon={ArrowLeft}
                onClick={handleBack}
              >
                <span className="hidden sm:inline">Back to Wardrobe</span>
                <span className="sm:hidden">Back</span>
              </Button>
            </div>

            {loading ? (
              <>
                {/* Skeleton Loading */}
                <div className="mb-8">
                  <div className="skeleton h-10 w-64 mb-2"></div>
                  <div className="skeleton h-4 w-96"></div>
                </div>
                <Grid cols={{ default: 2, sm: 3, md: 4, lg: 5 }} gap={4}>
                  {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
                    <div key={i} className="flex flex-col gap-3">
                      <div className="skeleton aspect-square rounded-2xl w-full"></div>
                    </div>
                  ))}
                </Grid>
              </>
            ) : error ? (
              <div className="flex items-center justify-center py-16">
                <div className="max-w-md mx-auto text-center p-6 bg-red-50 rounded-xl border border-red-200">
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
                  <h3 className="text-lg font-semibold text-gray-900 mb-2">
                    Error Loading Board
                  </h3>
                  <p className="text-sm text-gray-600 mb-4">{error}</p>
                  <Button
                    variant="danger"
                    size="md"
                    onClick={() => window.location.reload()}
                  >
                    Retry
                  </Button>
                </div>
              </div>
            ) : (
              <>
                {/* Board Header */}
                <div className="mb-8">
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                    <div>
                      <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-gray-900 mb-2">
                        {board?.title || "Board"}
                      </h1>
                      {board?.description && (
                        <p className="text-sm sm:text-base text-gray-600">
                          {board.description}
                        </p>
                      )}
                      <p className="text-sm text-gray-500 mt-2">
                        {images.length}{" "}
                        {images.length === 1 ? "image" : "images"}
                      </p>
                    </div>
                    <Button
                      variant="primary"
                      size="md"
                      icon={Plus}
                      onClick={() => setUploadModalOpen(true)}
                      className="bg-blue-600 hover:bg-blue-700"
                    >
                      Upload Image
                    </Button>
                  </div>
                </div>

                {/* Images Grid */}
                {images.length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-16">
                    <div className="w-32 h-32 bg-gray-100 rounded-full flex items-center justify-center mb-6">
                      <Plus size={48} className="text-gray-400" />
                    </div>
                    <h3 className="text-xl font-semibold text-gray-900 mb-2">
                      No images yet
                    </h3>
                    <p className="text-gray-600 text-center max-w-md">
                      Add images to this board to start building your
                      collection.
                    </p>
                  </div>
                ) : (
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

                          {/* Image */}
                          {image.url ? (
                            <div
                              className="w-full h-full"
                              style={{
                                backgroundImage: `url(${image.url})`,
                                backgroundSize: "cover",
                                backgroundPosition: "center",
                                backgroundRepeat: "no-repeat",
                              }}
                            >
                              {/* Hidden img tag for loading detection */}
                              <img
                                src={image.url}
                                alt={image.fileName || "Board image"}
                                className="hidden"
                                onLoad={() => handleImageLoad(image.id)}
                                onError={() => handleImageError(image.id)}
                              />
                            </div>
                          ) : (
                            <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-gray-300 to-gray-400">
                              <span className="text-white text-sm">
                                No Image
                              </span>
                            </div>
                          )}

                          {/* Delete Button - appears on hover */}
                          <button
                            onClick={(e) => handleDeleteClick(image.id, e)}
                            className="absolute top-2 right-2 p-2 bg-red-500 text-white rounded-lg opacity-0 group-hover:opacity-100 hover:bg-red-600 transition-all duration-200 z-10"
                            title="Delete image"
                          >
                            <Trash2 size={16} />
                          </button>

                          {/* Hover overlay */}
                          <div className="absolute inset-0 backdrop-blur-sm opacity-0 group-hover:opacity-20 transition-opacity duration-200"></div>
                        </div>
                      </div>
                    ))}
                  </Grid>
                )}
              </>
            )}
          </Container>
        </main>
      </div>

      {/* Image Lightbox */}
      <ImageLightbox
        images={images}
        currentIndex={currentImageIndex}
        isOpen={lightboxOpen}
        onClose={() => setLightboxOpen(false)}
      />

      {/* Upload Image Modal */}
      <UploadImageModal
        isOpen={uploadModalOpen}
        onClose={() => setUploadModalOpen(false)}
        onSuccess={handleUploadSuccess}
        boardId={parseInt(boardId)}
      />

      {/* Delete Confirmation Modal */}
      {deleteConfirmOpen && (
        <div className="fixed inset-0 backdrop-blur-sm bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-xl max-w-md w-full p-6 relative">
            {/* Close button */}
            <button
              onClick={handleDeleteCancel}
              className="absolute top-4 right-4 p-1 hover:bg-gray-100 rounded-lg transition-colors"
              disabled={deleting}
            >
              <X size={20} className="text-gray-500" />
            </button>

            {/* Icon */}
            <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <Trash2 size={32} className="text-red-600" />
            </div>

            {/* Title */}
            <h2 className="text-2xl font-bold text-gray-900 text-center mb-2">
              Delete Image?
            </h2>

            {/* Description */}
            <p className="text-gray-600 text-center mb-6">
              Are you sure you want to delete this image? This action cannot be
              undone and the image will be permanently removed from your board.
            </p>

            {/* Buttons */}
            <div className="flex gap-3">
              <Button
                variant="secondary"
                size="md"
                onClick={handleDeleteCancel}
                disabled={deleting}
                fullWidth
              >
                Cancel
              </Button>
              <Button
                variant="danger"
                size="md"
                onClick={handleDeleteConfirm}
                disabled={deleting}
                loading={deleting}
                icon={!deleting ? Trash2 : undefined}
                fullWidth
              >
                {deleting ? "Deleting..." : "Delete"}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
