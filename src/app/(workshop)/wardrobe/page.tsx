"use client";

import { Header, Sidebar } from "../../components";
import { useState, useEffect } from "react";
import { Plus, SlidersHorizontal, Lock, Clock } from "lucide-react";
import { useAuth } from "../../contexts/AuthContext";
import { useRouter } from "next/navigation";
import CreateBoardModal from "./components/CreateBoardModal";
import BoardCard from "./components/BoardCard";
import EditBoardModal from "./components/EditBoardModal";
import HistoryBoardCard from "./components/HistoryBoardCard";
import { API_ENDPOINTS, getAuthHeaders } from "../../lib/api/config";
import { Board, HistoryBoard, GetUserBoardsResponse } from "../../types";

// Sample board data matching Pinterest style
const sampleBoards = [
  {
    id: 1,
    name: "Board-holder",
    pins: 56,
    updated: "1d",
    images: [
      "/api/placeholder/200/200",
      "/api/placeholder/200/200",
      "/api/placeholder/200/200",
      "/api/placeholder/200/200",
    ],
  },
  {
    id: 2,
    name: "Board-holder",
    pins: 39,
    updated: "1d",
    images: [
      "/api/placeholder/200/200",
      "/api/placeholder/200/200",
      "/api/placeholder/200/200",
      "/api/placeholder/200/200",
    ],
  },
  {
    id: 3,
    name: "Board-holder",
    pins: 47,
    updated: "4d",
    images: [
      "/api/placeholder/200/200",
      "/api/placeholder/200/200",
      "/api/placeholder/200/200",
      "/api/placeholder/200/200",
    ],
  },
  {
    id: 4,
    name: "Board-holder",
    pins: 12,
    updated: "5d",
    images: [
      "/api/placeholder/200/200",
      "/api/placeholder/200/200",
      "/api/placeholder/200/200",
      "/api/placeholder/200/200",
    ],
  },
  {
    id: 5,
    name: "Board-holder",
    pins: 8,
    updated: "5d",
    images: [
      "/api/placeholder/200/200",
      "/api/placeholder/200/200",
      "/api/placeholder/200/200",
      "/api/placeholder/200/200",
    ],
  },
  {
    id: 6,
    name: "Board-holder",
    pins: 15,
    updated: "1w",
    images: [
      "/api/placeholder/200/200",
      "/api/placeholder/200/200",
      "/api/placeholder/200/200",
      "/api/placeholder/200/200",
    ],
  },
  {
    id: 7,
    name: "Board-holder",
    pins: 25,
    updated: "1w",
    images: [
      "/api/placeholder/200/200",
      "/api/placeholder/200/200",
      "/api/placeholder/200/200",
      "/api/placeholder/200/200",
    ],
  },
  {
    id: 8,
    name: "Board-holder",
    pins: 6,
    updated: "2w",
    images: [
      "/api/placeholder/200/200",
      "/api/placeholder/200/200",
      "/api/placeholder/200/200",
      "/api/placeholder/200/200",
    ],
  },
  {
    id: 9,
    name: "Board-holder",
    pins: 16,
    updated: "2w",
    images: [
      "/api/placeholder/200/200",
      "/api/placeholder/200/200",
      "/api/placeholder/200/200",
      "/api/placeholder/200/200",
    ],
  },
  {
    id: 10,
    name: "Board-holder",
    pins: 11,
    updated: "3w",
    images: [
      "/api/placeholder/200/200",
      "/api/placeholder/200/200",
      "/api/placeholder/200/200",
      "/api/placeholder/200/200",
    ],
  },
];

export default function WardrobePage() {
  const { user } = useAuth();
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<"pins" | "boards" | "collages">(
    "boards"
  );
  const [filterType, setFilterType] = useState<"all" | "group" | "secret">(
    "all"
  );
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [selectedBoard, setSelectedBoard] = useState<Board | null>(null);
  const [boards, setBoards] = useState<Board[]>([]);
  const [historyBoard, setHistoryBoard] = useState<HistoryBoard | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Fetch user's boards
  useEffect(() => {
    const fetchBoards = async () => {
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

        const endpoint = API_ENDPOINTS.BOARD.GET_USER_BOARDS(user.id);
        console.log("Fetching boards from:", endpoint);
        console.log("User ID:", user.id);

        const response = await fetch(endpoint, {
          headers: getAuthHeaders(token),
        });

        console.log("Response status:", response.status);
        console.log(
          "Response headers:",
          Object.fromEntries(response.headers.entries())
        );

        if (!response.ok) {
          const errorText = await response.text();
          console.error("Error response body:", errorText);

          if (response.status === 401) {
            throw new Error("Authentication failed. Please log in again.");
          } else if (response.status === 404) {
            throw new Error(
              "Board endpoint not found. Please check the API configuration."
            );
          } else if (response.status === 500) {
            throw new Error("Server error. Please try again later.");
          }

          throw new Error(
            `Failed to fetch boards: ${response.status} ${response.statusText}`
          );
        }

        const contentType = response.headers.get("content-type");
        if (!contentType || !contentType.includes("application/json")) {
          const text = await response.text();
          console.error("Non-JSON response:", text);
          throw new Error("Server returned invalid response format");
        }

        const data: GetUserBoardsResponse = await response.json();
        console.log("Boards data received:", data);

        // Debug each board's cover image
        if (data.boards && Array.isArray(data.boards)) {
          data.boards.forEach((board: Board) => {
            console.log(`Board "${board.title}":`, {
              id: board.id,
              coverImageId: board.coverImageId,
              coverImageUrl: board.coverImageUrl,
              hasUrl: !!board.coverImageUrl,
            });
          });
        }

        // Debug history board (most recent one)
        if (data.historyBoard) {
          console.log("📜 Most recent history board:", {
            id: data.historyBoard.id,
            userId: data.historyBoard.userId,
            imageUrl: data.historyBoard.imageUrl,
            createdAt: data.historyBoard.createdAt,
            expiredAt: data.historyBoard.expiredAt,
          });
        } else {
          console.log("📜 No history board found");
        }

        setBoards(data.boards || []);
        setHistoryBoard(data.historyBoard || null);
      } catch (err) {
        console.error("Error fetching boards:", err);
        if (err instanceof TypeError && err.message.includes("fetch")) {
          setError(
            "Network error. Please check your connection and ensure the backend server is running."
          );
        } else {
          setError(
            err instanceof Error ? err.message : "Failed to load boards"
          );
        }
      } finally {
        setLoading(false);
      }
    };

    fetchBoards();
  }, [user?.id]);

  // Refresh boards after creating a new one
  const handleBoardCreated = async () => {
    console.log("🔄 handleBoardCreated called");

    if (!user?.id) {
      console.error("❌ No user ID found");
      return;
    }

    try {
      const token = localStorage.getItem("accessToken");
      if (!token) {
        console.error("❌ No access token found");
        return;
      }

      const endpoint = API_ENDPOINTS.BOARD.GET_USER_BOARDS(user.id);
      console.log("📡 Fetching boards from:", endpoint);

      const response = await fetch(endpoint, {
        headers: getAuthHeaders(token),
      });

      if (!response.ok) {
        console.error("❌ Failed to refresh boards:", response.statusText);
        return;
      }

      const data: GetUserBoardsResponse = await response.json();
      console.log("✅ Boards refreshed, received data:", data);
      console.log("📊 Number of boards:", data.boards?.length || 0);
      console.log(
        "📜 History board:",
        data.historyBoard ? `ID ${data.historyBoard.id}` : "None"
      );

      setBoards(data.boards || []);
      setHistoryBoard(data.historyBoard || null);
      console.log("✅ State updated with new boards and history");
    } catch (err) {
      console.error("❌ Error refreshing boards:", err);
    }
  };

  const handleSidebarAction = (action: string, data?: unknown) => {
    console.log("Sidebar action:", action, data);
  };

  const handleHeaderAction = (action: string) => {
    console.log("Header action:", action);
  };

  const handleCreateBoard = () => {
    setShowCreateModal(true);
  };

  const handleEditBoard = (board: Board) => {
    setSelectedBoard(board);
    setShowEditModal(true);
  };

  const handleCloseEditModal = () => {
    setShowEditModal(false);
    setSelectedBoard(null);
  };

  // Calculate time ago from date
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

  return (
    <div className="min-h-screen bg-white">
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
        {/* Sidebar */}
        <Sidebar
          onCreateNew={() => handleSidebarAction("create-new")}
          onNavigationClick={(itemId) =>
            handleSidebarAction("navigation", itemId)
          }
          onInviteMembers={() => handleSidebarAction("invite-members")}
          onCreateSpace={() => handleSidebarAction("create-space")}
        />

        {/* Main Content */}
        <main className="flex-1 overflow-y-auto bg-white">
          <div className="max-w-7xl mx-auto px-8 py-8">
            {/* Page Header */}
            <div className="mb-8">
              <h1 className="text-4xl font-bold text-gray-900 mb-2">
                Your Wardrobe
              </h1>
            </div>

            {/* Tabs Navigation */}
            <div className="mb-6 border-b border-gray-200">
              <div className="flex items-center space-x-8">
                <button
                  onClick={() => setActiveTab("pins")}
                  className={`pb-3 px-1 text-base font-semibold border-b-2 transition-colors ${
                    activeTab === "pins"
                      ? "border-black text-black"
                      : "border-transparent text-gray-600 hover:text-gray-900"
                  }`}
                >
                  Pins
                </button>
                <button
                  onClick={() => setActiveTab("boards")}
                  className={`pb-3 px-1 text-base font-semibold border-b-2 transition-colors ${
                    activeTab === "boards"
                      ? "border-black text-black"
                      : "border-transparent text-gray-600 hover:text-gray-900"
                  }`}
                >
                  Boards
                </button>
                <button
                  onClick={() => setActiveTab("collages")}
                  className={`pb-3 px-1 text-base font-semibold border-b-2 transition-colors ${
                    activeTab === "collages"
                      ? "border-black text-black"
                      : "border-transparent text-gray-600 hover:text-gray-900"
                  }`}
                >
                  Collages
                </button>
              </div>
            </div>

            {/* Filter Bar */}
            <div className="flex items-center justify-between mb-8">
              <div className="flex items-center space-x-3">
                <button className="p-2 hover:bg-gray-100 rounded-full transition-colors">
                  <SlidersHorizontal size={20} />
                </button>
                <button
                  onClick={() => setFilterType("all")}
                  className={`px-4 py-2 rounded-full text-sm font-medium transition-colors ${
                    filterType === "all"
                      ? "bg-black text-white"
                      : "bg-gray-100 text-gray-800 hover:bg-gray-200"
                  }`}
                >
                  All
                </button>
                <button
                  onClick={() => setFilterType("group")}
                  className={`px-4 py-2 rounded-full text-sm font-medium transition-colors ${
                    filterType === "group"
                      ? "bg-black text-white"
                      : "bg-gray-100 text-gray-800 hover:bg-gray-200"
                  }`}
                >
                  Group
                </button>
                <button
                  onClick={() => setFilterType("secret")}
                  className={`px-4 py-2 rounded-full text-sm font-medium transition-colors ${
                    filterType === "secret"
                      ? "bg-black text-white"
                      : "bg-gray-100 text-gray-800 hover:bg-gray-200"
                  }`}
                >
                  Secret
                </button>
              </div>

              <button
                onClick={handleCreateBoard}
                className="bg-red-600 hover:bg-red-700 text-white px-6 py-3 rounded-full font-semibold transition-colors flex items-center space-x-2"
              >
                <Plus size={20} />
                <span>Create</span>
              </button>
            </div>

            {/* Content based on active tab */}
            {loading ? (
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
                {/* Skeleton Loading Cards */}
                {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
                  <div key={i} className="flex flex-col gap-3">
                    <div className="skeleton aspect-square rounded-2xl w-full"></div>
                    <div className="space-y-2">
                      <div className="skeleton h-4 w-3/4"></div>
                      <div className="skeleton h-3 w-1/2"></div>
                    </div>
                  </div>
                ))}
              </div>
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
                    Error Loading Boards
                  </h3>
                  <p className="text-sm text-gray-600 mb-4">{error}</p>
                  <button
                    onClick={() => window.location.reload()}
                    className="px-6 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg font-medium transition-colors"
                  >
                    Retry
                  </button>
                  <p className="text-xs text-gray-500 mt-4">
                    Check console (F12) for detailed error information
                  </p>
                </div>
              </div>
            ) : (
              <>
                {/* Pins Tab - Placeholder */}
                {activeTab === "pins" && (
                  <div className="flex flex-col items-center justify-center py-16">
                    <div className="w-32 h-32 bg-gray-100 rounded-full flex items-center justify-center mb-6">
                      <Plus size={48} className="text-gray-400" />
                    </div>
                    <h3 className="text-xl font-semibold text-gray-900 mb-2">
                      Pins coming soon
                    </h3>
                    <p className="text-gray-600 text-center max-w-md">
                      Save and organize individual images as pins
                    </p>
                  </div>
                )}

                {/* Boards Tab - Show History Boards + Regular Boards in same grid */}
                {activeTab === "boards" && (
                  <>
                    {/* Combined Grid - History Board + Regular Boards + Create Card */}
                    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
                      {/* Most Recent History Board with modern badge styling */}
                      {historyBoard && (
                        <div
                          key={`history-${historyBoard.id}`}
                          className="relative group"
                        >
                          {/* Top-right badge indicator */}
                          <div className="absolute -top-2 -right-2 z-20">
                            <div className="relative">
                              <div className="absolute inset-0 bg-gradient-to-br from-indigo-400 to-purple-500 rounded-full blur-sm opacity-75"></div>
                              <div className="relative px-2.5 py-1 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-full shadow-lg">
                                <Clock size={12} className="text-white" />
                              </div>
                            </div>
                          </div>
                          <HistoryBoardCard
                            historyBoard={historyBoard}
                            onClick={() => router.push("/wardrobe/history")}
                            getTimeAgo={getTimeAgo}
                          />
                        </div>
                      )}

                      {/* Regular Boards */}
                      {boards.map((board) => (
                        <BoardCard
                          key={`board-${board.id}`}
                          board={board}
                          onClick={() => router.push(`/wardrobe/${board.id}`)}
                          onEdit={() => handleEditBoard(board)}
                          getTimeAgo={getTimeAgo}
                        />
                      ))}

                      {/* Create New Board Card */}
                      <div
                        className="group cursor-pointer"
                        onClick={handleCreateBoard}
                      >
                        <div className="relative aspect-square rounded-2xl overflow-hidden bg-gray-200 mb-3 flex items-center justify-center hover:bg-gray-300 transition-colors">
                          <div className="text-center">
                            <div className="w-16 h-16 bg-white rounded-full flex items-center justify-center mx-auto mb-2 shadow-sm">
                              <Plus size={32} className="text-gray-700" />
                            </div>
                          </div>
                        </div>
                        <div>
                          <h3 className="text-base font-semibold text-gray-900 text-center">
                            Create
                          </h3>
                        </div>
                      </div>
                    </div>
                  </>
                )}

                {/* Collages Tab - Placeholder */}
                {activeTab === "collages" && (
                  <div className="flex flex-col items-center justify-center py-16">
                    <div className="w-32 h-32 bg-gray-100 rounded-full flex items-center justify-center mb-6">
                      <Plus size={48} className="text-gray-400" />
                    </div>
                    <h3 className="text-xl font-semibold text-gray-900 mb-2">
                      Collages coming soon
                    </h3>
                    <p className="text-gray-600 text-center max-w-md">
                      Create beautiful collages from your saved images
                    </p>
                  </div>
                )}
              </>
            )}

            {/* Empty State - Show when no boards and not loading (only on boards tab) */}
            {!loading &&
              !error &&
              activeTab === "boards" &&
              boards.length === 0 && (
                <div className="flex flex-col items-center justify-center py-16">
                  <div className="w-32 h-32 bg-gray-100 rounded-full flex items-center justify-center mb-6">
                    <Plus size={48} className="text-gray-400" />
                  </div>
                  <h3 className="text-xl font-semibold text-gray-900 mb-2">
                    No boards yet
                  </h3>
                  <p className="text-gray-600 mb-6 text-center max-w-md">
                    Create your first board to start organizing your fashion
                    ideas and inspiration.
                  </p>
                  <button
                    onClick={handleCreateBoard}
                    className="bg-red-600 hover:bg-red-700 text-white px-6 py-3 rounded-full font-semibold transition-colors flex items-center space-x-2"
                  >
                    <Plus size={20} />
                    <span>Create Your First Board</span>
                  </button>
                </div>
              )}
          </div>
        </main>
      </div>

      {/* Create Board Modal */}
      <CreateBoardModal
        isOpen={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        onSuccess={handleBoardCreated}
      />

      {/* Edit Board Modal */}
      {selectedBoard && (
        <EditBoardModal
          isOpen={showEditModal}
          onClose={handleCloseEditModal}
          onSuccess={handleBoardCreated}
          board={selectedBoard}
        />
      )}
    </div>
  );
}
