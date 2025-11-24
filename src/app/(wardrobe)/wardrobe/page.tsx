"use client";

import { Header } from "../../components";
import NavigationSidebar from "../../components/NavigationSidebar";
import ResponsiveNavigation from "../../components/ResponsiveNavigation";
import { useState, useEffect, useRef } from "react";
import {
  Plus,
  SlidersHorizontal,
  Lock,
  Clock,
  Search,
  Menu,
  X,
} from "lucide-react";
import { useAuth } from "../../contexts/AuthContext";
import { useSidebar } from "../../contexts/SidebarContext";
import { useTheme } from "../../contexts/ThemeContext";
import { useRouter, useSearchParams } from "next/navigation";
import CreateBoardModal from "./components/CreateBoardModal";
import BoardCard from "./components/BoardCard";
import EditBoardModal from "./components/EditBoardModal";
import HistoryBoardCard from "./components/HistoryBoardCard";
import ItemCard from "./components/ItemCard";
import EditItemModal from "./components/EditItemModal";
import CollectionCard from "./components/CollectionCard";
import CreateCollectionModal from "./components/CreateCollectionModal";
import EditCollectionModal from "./components/EditCollectionModal";
import CollectionDetailModal from "./components/CollectionDetailModal";
import { API_ENDPOINTS, getAuthHeaders } from "../../lib/api/config";
import {
  Board,
  HistoryBoard,
  GetUserBoardsResponse,
  Item,
  GetUserItemsResponse,
  Outfit,
  Collection,
} from "../../types";
import { Button, Input, Container, Grid } from "../../components/ui";
import { useResponsive } from "../../hooks";
import { getAssociatedItemsFromOutfit } from "../../lib/api/calendar";

export default function WardrobePage() {
  const { user } = useAuth();
  const { theme } = useTheme();
  const router = useRouter();
  const searchParams = useSearchParams();
  const { isMobile, isDesktop } = useResponsive();
  const [activeTab, setActiveTab] = useState<
    "Items" | "Outfits" | "Boards" | "Collections"
  >("Items");
  const [filterType, setFilterType] = useState<"all" | "favorite" | "public">(
    "all"
  );
  const [searchQuery, setSearchQuery] = useState("");
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [selectedBoard, setSelectedBoard] = useState<Board | null>(null);
  const [showCreateDropdown, setShowCreateDropdown] = useState(false);
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
  const [boards, setBoards] = useState<Board[]>([]);
  const [historyBoard, setHistoryBoard] = useState<HistoryBoard | null>(null);
  const [items, setItems] = useState<Item[]>([]);
  const [outfits, setOutfits] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedOutfit, setSelectedOutfit] = useState<any | null>(null);
  const [showOutfitModal, setShowOutfitModal] = useState(false);
  const [selectedItem, setSelectedItem] = useState<Item | null>(null);
  const [showEditItemModal, setShowEditItemModal] = useState(false);
  // Collection states
  const [collections, setCollections] = useState<Collection[]>([]);
  const [selectedCollection, setSelectedCollection] =
    useState<Collection | null>(null);
  const [showCreateCollectionModal, setShowCreateCollectionModal] =
    useState(false);
  const [showEditCollectionModal, setShowEditCollectionModal] = useState(false);
  const [showCollectionDetailModal, setShowCollectionDetailModal] =
    useState(false);
  const [selectedCollectionId, setSelectedCollectionId] = useState<
    number | null
  >(null);
  // Pagination states for Items
  const [itemsPageNumber, setItemsPageNumber] = useState(1);
  const [itemsTotalPages, setItemsTotalPages] = useState(1);
  const [itemsTotalItems, setItemsTotalItems] = useState(0);
  const [itemsPageSize] = useState(12);
  const fetchedItemIdsRef = useRef<Set<number>>(new Set());
  // Pagination states for Outfits
  const [outfitsPageNumber, setOutfitsPageNumber] = useState(1);
  const [outfitsTotalPages, setOutfitsTotalPages] = useState(1);
  const [outfitsTotalItems, setOutfitsTotalItems] = useState(0);
  const [outfitsPageSize] = useState(12);
  const [outfitDetailsData, setOutfitDetailsData] = useState<any>(null);
  const [isLoadingOutfitDetails, setIsLoadingOutfitDetails] = useState(false);

  // Check authentication before loading UI
  useEffect(() => {
    const checkAuth = () => {
      const storedUser = localStorage.getItem("user");
      const storedToken = localStorage.getItem("accessToken");

      if (!storedUser || !storedToken) {
        setError("Authentication token not found. Please log in again.");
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

  // Handle tab query parameter
  useEffect(() => {
    const tab = searchParams.get("tab");
    if (
      tab === "Items" ||
      tab === "Outfits" ||
      tab === "Boards" ||
      tab === "Collections"
    ) {
      setActiveTab(tab);
    }
  }, [searchParams]);

  // Handle collectionId query parameter to open collection detail modal
  useEffect(() => {
    const collectionId = searchParams.get("collectionId");
    if (collectionId) {
      const id = parseInt(collectionId);
      if (!isNaN(id)) {
        setSelectedCollectionId(id);
        setShowCollectionDetailModal(true);
      }
    }
  }, [searchParams]);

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

  // Fetch user's items function (extracted for reuse)
  const fetchItems = async (pageNumber: number = 1) => {
    if (!user?.id) {
      return;
    }

    try {
      const token = localStorage.getItem("accessToken");
      if (!token) {
        throw new Error("Authentication token not found. Please log in again.");
      }

      const endpoint = `${API_ENDPOINTS.ITEM.GET_USER_ITEMS(
        user.id
      )}?pageNumber=${pageNumber}&pageSize=${itemsPageSize}`;
      console.log("Fetching items from:", endpoint);

      const response = await fetch(endpoint, {
        headers: getAuthHeaders(token),
      });

      if (!response.ok) {
        const errorText = await response.text();
        console.error("Error response body:", errorText);

        if (response.status === 401) {
          throw new Error("Authentication failed. Please log in again.");
        }

        throw new Error(
          `Failed to fetch items: ${response.status} ${response.statusText}`
        );
      }

      const data: any = await response.json();
      console.log("Items data received:", data);

      // Handle paginated response
      if (data.data && data.pagination) {
        setItems(data.data);
        setItemsPageNumber(data.pagination.currentPage);
        setItemsTotalPages(data.pagination.totalPages);
        setItemsTotalItems(data.pagination.totalItems);
      } else {
        // Fallback for non-paginated response
        setItems(data);
        setItemsPageNumber(1);
        setItemsTotalPages(1);
        setItemsTotalItems(data.length || 0);
      }
    } catch (err) {
      console.error("Error fetching items:", err);
      if (err instanceof Error && err.message.includes("cycle")) {
        console.warn(
          "⚠️ Backend returned circular references. Please ask backend to add ReferenceHandler.IgnoreCycles to JsonSerializerOptions"
        );
      }

      // Set empty items array to prevent UI errors
      setItems([]);
    }
  };

  // Fetch user's items on mount
  useEffect(() => {
    fetchItems();
  }, [user?.id]);

  // Ensure selected outfits display all referenced items, even if they are outside the current paginated list
  useEffect(() => {
    if (!selectedOutfit?.itemIds || selectedOutfit.itemIds.length === 0) return;
    if (!user?.id) return;

    const missingIds = selectedOutfit.itemIds
      .map((id: string | number) => parseInt(id.toString()))
      .filter((id: number) => !Number.isNaN(id))
      .filter((id: number) => !items.some((item) => item.id === id))
      .filter((id: number) => !fetchedItemIdsRef.current.has(id));

    if (missingIds.length === 0) return;

    (async () => {
      try {
        const token = localStorage.getItem("accessToken");
        if (!token) return;

        const newlyFetched: Item[] = [];

        for (const id of missingIds) {
          try {
            const response = await fetch(API_ENDPOINTS.ITEM.GET_ITEM(id), {
              headers: getAuthHeaders(token),
            });

            if (!response.ok) {
              console.warn(`Failed to fetch item ${id}: ${response.status}`);
              continue;
            }

            const data = await response.json();
            newlyFetched.push(data);
            fetchedItemIdsRef.current.add(id);
          } catch (err) {
            console.error(`Error fetching item ${id}:`, err);
          }
        }

        if (newlyFetched.length > 0) {
          setItems((prev) => {
            const existingIds = new Set(prev.map((item) => item.id));
            const merged = [...prev];
            newlyFetched.forEach((item) => {
              if (!existingIds.has(item.id)) {
                merged.push(item);
              }
            });
            return merged;
          });
        }
      } catch (err) {
        console.error("Error hydrating outfit items:", err);
      }
    })();
  }, [selectedOutfit?.id, user?.id]);

  // Fetch associated items for outfit modal (Wardrobe page)
  useEffect(() => {
    if (!selectedOutfit || !showOutfitModal || !selectedOutfit.id) {
      setOutfitDetailsData(null);
      return;
    }

    const fetchOutfitAssociatedItems = async () => {
      try {
        setIsLoadingOutfitDetails(true);
        console.log(`📡 Fetching associated items for outfit: ${selectedOutfit.id}`);
        const response = await getAssociatedItemsFromOutfit(selectedOutfit.id);
        setOutfitDetailsData(response.data);
        console.log("✅ Associated items fetched:", response.data);
      } catch (error) {
        const errorMessage = error instanceof Error ? error.message : "Failed to fetch outfit details";
        console.error("Failed to fetch outfit details:", error);
        
        // Show user-friendly error message
        if (errorMessage.includes("404") || errorMessage.includes("not found")) {
          console.warn("Outfit details could not be found. It may not have associated items yet.");
        } else if (errorMessage.includes("session") || errorMessage.includes("Unauthorized")) {
          console.error("Session expired. Please log in again.");
        } else {
          console.error("Failed to load outfit details.");
        }
      } finally {
        setIsLoadingOutfitDetails(false);
      }
    };

    fetchOutfitAssociatedItems();
  }, [selectedOutfit?.id, showOutfitModal]);

  // Fetch user's outfits
  const fetchOutfits = async (pageNumber: number = 1) => {
    if (!user?.id) {
      return;
    }

    try {
      const token = localStorage.getItem("accessToken");
      if (!token) {
        throw new Error("Authentication token not found. Please log in again.");
      }

      const endpoint = `${API_ENDPOINTS.OUTFIT.GET_USER_OUTFITS(
        user.id
      )}?pageNumber=${pageNumber}&pageSize=${outfitsPageSize}`;
      console.log("Fetching outfits from:", endpoint);

      const response = await fetch(endpoint, {
        headers: getAuthHeaders(token),
      });

      if (!response.ok) {
        const errorText = await response.text();
        console.error("Error response body:", errorText);

        if (response.status === 401) {
          throw new Error("Authentication failed. Please log in again.");
        }

        throw new Error(
          `Failed to fetch outfits: ${response.status} ${response.statusText}`
        );
      }

      const data: any = await response.json();
      console.log("Outfits data received:", data);

      // Handle paginated response
      if (data.data && data.pagination) {
        data.data.forEach((outfit: any, idx: number) => {
          console.log(`  Outfit ${idx}:`, {
            id: outfit.id,
            name: outfit.name,
            hasItemIds: !!outfit.itemIds,
            itemIds: outfit.itemIds,
          });
        });
        setOutfits(data.data);
        setOutfitsPageNumber(data.pagination.currentPage);
        setOutfitsTotalPages(data.pagination.totalPages);
        setOutfitsTotalItems(data.pagination.totalOutfits);
      } else {
      
        setOutfits(data);
        setOutfitsPageNumber(1);
        setOutfitsTotalPages(1);
        setOutfitsTotalItems(data.length || 0);
      }
    } catch (err) {
      console.error("Error fetching outfits:", err);
      // Don't set global error for outfits, just log it
    }
  };

  // Fetch user's outfits on mount
  useEffect(() => {
    fetchOutfits();
  }, [user?.id]);

  // Fetch user's collections
  const fetchCollections = async () => {
    if (!user?.id) {
      return;
    }

    try {
      const token = localStorage.getItem("accessToken");
      if (!token) {
        throw new Error("Authentication token not found. Please log in again.");
      }

      const endpoint = API_ENDPOINTS.COLLECTION.GET_MY_COLLECTIONS;
      console.log("Fetching collections from:", endpoint);

      const response = await fetch(endpoint, {
        headers: getAuthHeaders(token),
      });

      if (!response.ok) {
        const errorText = await response.text();
        console.error("Error response body:", errorText);

        if (response.status === 401) {
          throw new Error("Authentication failed. Please log in again.");
        }

        throw new Error(
          `Failed to fetch collections: ${response.status} ${response.statusText}`
        );
      }

      const data: Collection[] = await response.json();
      console.log("Collections data received:", data);

      setCollections(data);
    } catch (err) {
      console.error("Error fetching collections:", err);
      // Don't set global error for collections, just log it
    }
  };

  // Fetch user's collections on mount
  useEffect(() => {
    fetchCollections();
  }, [user?.id]);

  // Refresh boards after creating a new one
  const handleBoardCreated = async () => {
    if (!user?.id) {
      return;
    }

    try {
      const token = localStorage.getItem("accessToken");
      if (!token) {
        return;
      }

      const endpoint = API_ENDPOINTS.BOARD.GET_USER_BOARDS(user.id);

      const response = await fetch(endpoint, {
        headers: getAuthHeaders(token),
      });

      if (!response.ok) {
        return;
      }

      const data: GetUserBoardsResponse = await response.json();
      setBoards(data.boards || []);
      setHistoryBoard(data.historyBoard || null);
    } catch (err) {
      console.error("❌ Error refreshing boards:", err);
    }
  };


  const handleCreateBoard = () => {
    setShowCreateModal(true);
    setShowCreateDropdown(false);
  };

  const handleAddItems = () => {
    router.push("/wardrobe/additem");
    setShowCreateDropdown(false);
  };

  const handleCreateOutfit = () => {
    router.push("/wardrobe/outfit");
    setShowCreateDropdown(false);
  };

  const handleCreateCollection = () => {
    setShowCreateCollectionModal(true);
    setShowCreateDropdown(false);
  };

  const handleEditBoard = (board: Board) => {
    setSelectedBoard(board);
    setShowEditModal(true);
  };

  const handleCloseEditModal = () => {
    setShowEditModal(false);
    setSelectedBoard(null);
  };

  const handleEditCollection = (collection: Collection) => {
    setSelectedCollection(collection);
    setShowEditCollectionModal(true);
  };

  const handleCloseEditCollectionModal = () => {
    setShowEditCollectionModal(false);
    setSelectedCollection(null);
  };

  const handleViewCollection = (collectionId: number) => {
    setSelectedCollectionId(collectionId);
    setShowCollectionDetailModal(true);
  };

  const handleCloseCollectionDetailModal = () => {
    setShowCollectionDetailModal(false);
    setSelectedCollectionId(null);
    // Refresh collections to update outfit count
    fetchCollections();
  };

  // Delete outfit handler
  const handleDeleteOutfit = async () => {
    if (!selectedOutfit || !selectedOutfit.id) {
      alert("Error: Outfit ID not found");
      return;
    }

    // Confirm deletion
    const confirmDelete = window.confirm(
      `Are you sure you want to delete "${selectedOutfit.name || `Outfit #${selectedOutfit.id}`}"? This action cannot be undone.`
    );

    if (!confirmDelete) return;

    try {
      setIsLoadingOutfitDetails(true);
      const token = localStorage.getItem("accessToken");

      if (!token) {
        alert("Authentication token not found. Please log in again.");
        return;
      }

      const endpoint = API_ENDPOINTS.OUTFIT.DELETE_OUTFIT(selectedOutfit.id);
      console.log(`🗑️ Deleting outfit at: ${endpoint}`);

      const response = await fetch(endpoint, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (!response.ok) {
        const errorText = await response.text();
        console.error("Delete error:", errorText);
        throw new Error(`Failed to delete outfit: ${response.statusText}`);
      }

      console.log("✅ Outfit deleted successfully");
      alert("Outfit deleted successfully!");

      // Close the modal
      setShowOutfitModal(false);
      setSelectedOutfit(null);
      setOutfitDetailsData(null);

      // Refresh outfits list
      await fetchOutfits();
    } catch (error) {
      console.error("Error deleting outfit:", error);
      alert(
        `Failed to delete outfit: ${
          error instanceof Error ? error.message : "Unknown error"
        }`
      );
    } finally {
      setIsLoadingOutfitDetails(false);
    }
  };

  // Fetch associated items for an outfit (using Calendar API pattern)
  const fetchOutfitDetails = async (outfitId: number) => {
    try {
      setIsLoadingOutfitDetails(true);
      const token = localStorage.getItem("accessToken");
      
      const headers: HeadersInit = {
        "Content-Type": "application/json",
      };

      if (token) {
        headers["Authorization"] = `Bearer ${token}`;
      }

      const endpoint = API_ENDPOINTS.CALENDAR.GET_ASSOCIATED_ITEMS_FROM_OUTFITS(outfitId);
      console.log(`🔗 API Endpoint: ${endpoint}`);

      const response = await fetch(endpoint, {
        method: "GET",
        headers,
      });

      if (!response.ok) {
        throw new Error(`Failed to fetch outfit details: ${response.statusText}`);
      }

      const data = await response.json();
      console.log("📊 Outfit details received:", data);
      
      setOutfitDetailsData(data.data);
    } catch (error) {
      console.error("❌ Error fetching outfit details:", error);
      const errorMessage = error instanceof Error ? error.message : "Failed to load outfit details";
      
      if (errorMessage.includes("404") || errorMessage.includes("not found")) {
        alert("This outfit details could not be found. It may have been deleted.");
      } else if (errorMessage.includes("session") || errorMessage.includes("Unauthorized")) {
        alert("Your session has expired. Please log in again.");
      } else {
        alert("Failed to load outfit details. Please try again.");
      }
    } finally {
      setIsLoadingOutfitDetails(false);
    }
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

  // Filter and Search Bar Component (reusable for each tab)
  const renderFilterBar = (
    showCreateButton: boolean = false,
    showFavoriteFilter: boolean = true
  ) => (
    <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between mb-4 sm:mb-6 gap-3 sm:gap-4">
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 flex-1">
        {/* Filter Buttons */}
        <div className="flex items-center space-x-2 overflow-x-auto pb-2 sm:pb-0">
          <Button
            variant={filterType === "all" ? "primary" : "secondary"}
            size="sm"
            onClick={() => setFilterType("all")}
            className="whitespace-nowrap"
          >
            All
          </Button>
          {showFavoriteFilter && (
            <Button
              variant={filterType === "favorite" ? "primary" : "secondary"}
              size="sm"
              onClick={() => setFilterType("favorite")}
              className="whitespace-nowrap"
            >
              Favorite
            </Button>
          )}
          <Button
            variant={filterType === "public" ? "primary" : "secondary"}
            size="sm"
            onClick={() => setFilterType("public")}
            className="whitespace-nowrap"
          >
            Public
          </Button>
        </div>

        {/* Search Bar */}
        <Input
          type="text"
          placeholder="Search..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          icon={Search}
          iconPosition="left"
          fullWidth={isMobile}
          className="sm:max-w-md"
        />
      </div>

      {/* Create Button with Dropdown (conditional) */}
      {showCreateButton && (
        <div className="relative w-full sm:w-auto">
          <Button
            variant="primary"
            size="md"
            icon={Plus}
            onClick={() => setShowCreateDropdown(!showCreateDropdown)}
            fullWidth={isMobile}
          >
            Create
          </Button>

          {/* Dropdown Menu */}
          {showCreateDropdown && (
            <>
              {/* Backdrop to close dropdown */}
              <div
                className="fixed inset-0 z-10"
                onClick={() => setShowCreateDropdown(false)}
              />

              {/* Dropdown Content */}
              <div className="absolute right-0 sm:right-0 left-0 sm:left-auto top-full mt-2 w-full sm:w-56 bg-base-200 rounded-2xl shadow-xl border border-base-300 overflow-hidden z-20">
                <button
                  onClick={handleAddItems}
                  className="w-full px-4 sm:px-6 py-3 sm:py-4 text-left hover:bg-base-300 transition-colors border-b border-base-300"
                >
                  <span className="text-sm sm:text-base font-medium text-base-content">
                    Add items
                  </span>
                </button>
                <button
                  onClick={handleCreateOutfit}
                  className="w-full px-4 sm:px-6 py-3 sm:py-4 text-left hover:bg-base-300 transition-colors border-b border-base-300"
                >
                  <span className="text-sm sm:text-base font-medium text-base-content">
                    Create an outfit
                  </span>
                </button>
                <button
                  onClick={handleCreateCollection}
                  className="w-full px-4 sm:px-6 py-3 sm:py-4 text-left hover:bg-base-300 transition-colors border-b border-base-300"
                >
                  <span className="text-sm sm:text-base font-medium text-base-content">
                    Create a collection
                  </span>
                </button>
                <button
                  onClick={handleCreateBoard}
                  className="w-full px-4 sm:px-6 py-3 sm:py-4 text-left hover:bg-base-300 transition-colors"
                >
                  <span className="text-sm sm:text-base font-medium text-base-content">
                    Create a board
                  </span>
                </button>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
  return (
    <div className="flex flex-col h-screen bg-base-100">
      {/* Header */}
      <Header />

      {/* Main Content Area with Sidebar */}
      <div className="flex flex-1 overflow-hidden">
        <NavigationSidebar />
        <main className="flex-1 bg-base-100">
          <ResponsiveNavigation />
          <Container maxWidth="xl" className="py-4 sm:py-6 lg:py-8">
            {/* Mobile Menu Button & Page Header */}
            <div className="mb-6 sm:mb-8">
              <div className="flex items-center justify-between mb-2">
                <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-base-content flex-1 lg:flex-none">
                  Your Wardrobe
                </h1>
              </div>
            </div>

            {/* Tabs Navigation */}
            <div className="mb-4 sm:mb-6 border-b border-base-300 overflow-x-auto">
              <div className="flex items-center space-x-4 sm:space-x-8 min-w-max">
                <button
                  onClick={() => setActiveTab("Items")}
                  className={`pb-3 px-1 text-sm sm:text-base-content font-semibold border-b-2 transition-colors whitespace-nowrap ${
                    activeTab === "Items"
                      ? "border-accent text-accent"
                      : "border-transparent text-base-content/60 hover:text-base-content"
                  }`}
                >
                  Items
                </button>
                <button
                  onClick={() => setActiveTab("Outfits")}
                  className={`pb-3 px-1 text-sm sm:text-base-content font-semibold border-b-2 transition-colors whitespace-nowrap ${
                    activeTab === "Outfits"
                      ? "border-accent text-accent"
                      : "border-transparent text-base-content/60 hover:text-base-content"
                  }`}
                >
                  Outfits
                </button>
                <button
                  onClick={() => setActiveTab("Collections")}
                  className={`pb-3 px-1 text-sm sm:text-base font-semibold border-b-2 transition-colors whitespace-nowrap ${
                    activeTab === "Collections"
                      ? "border-accent text-accent"
                      : "border-transparent text-base-content/60 hover:text-base-content"
                  }`}
                >
                  Collections
                </button>
                <button
                  onClick={() => setActiveTab("Boards")}
                  className={`pb-3 px-1 text-sm sm:text-base font-semibold border-b-2 transition-colors whitespace-nowrap ${
                    activeTab === "Boards"
                      ? "border-accent text-accent"
                      : "border-transparent text-base-content/60 hover:text-base-content"
                  }`}
                >
                  Boards
                </button>
              </div>
            </div>

            {/* Content based on active tab */}
            {loading ? (
              <Grid
                cols={{
                  default: 2,
                  sm: 3,
                  md: 4,
                  lg: 5,
                  xl: 6,
                }}
                gap={3}
              >
                {/* Skeleton Loading Cards */}
                {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
                  <div key={i} className="flex flex-col gap-2 sm:gap-3">
                    <div className="skeleton aspect-square rounded-xl sm:rounded-2xl w-full"></div>
                    <div className="space-y-1 sm:space-y-2">
                      <div className="skeleton h-3 sm:h-4 w-3/4"></div>
                      <div className="skeleton h-2 sm:h-3 w-1/2"></div>
                    </div>
                  </div>
                ))}
              </Grid>
            ) : error ? (
              <div className="flex items-center justify-center py-16">
                <div className="max-w-md mx-auto text-center p-6 bg-error/10 rounded-xl border border-error">
                  <div className="w-16 h-16 bg-error/20 rounded-full flex items-center justify-center mx-auto mb-4">
                    <svg
                      className="w-8 h-8 text-error"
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
                  <h3 className="text-lg font-semibold text-base-content mb-2">
                    Error Loading Boards
                  </h3>
                  <p className="text-sm text-base-content/60 mb-4">{error}</p>
                  <button
                    onClick={() => window.location.reload()}
                    className="px-6 py-2 bg-gradient-to-r from-accent to-error hover:from-accent/80 hover:to-error/80 text-accent-content rounded-lg font-medium transition-colors shadow-md hover:shadow-lg"
                  >
                    Retry
                  </button>
                  <p className="text-xs text-base-content/50 mt-4">
                    Check console (F12) for detailed error information
                  </p>
                </div>
              </div>
            ) : (
              <>
                {/* Items Tab */}
                {activeTab === "Items" && (
                  <>
                    {/* Filter Bar for Items */}
                    {renderFilterBar(true)}

                    {/* Items Grid */}
                    {items.length > 0 ? (
                      <>
                        <Grid
                          cols={{
                            default: 2,
                            sm: 3,
                            md: 4,
                            lg: 5,
                            xl: 6,
                          }}
                          gap={3}
                        >
                          {items
                            .filter((item) => {
                              // Apply filter
                              if (filterType === "favorite")
                                return item.isFavorite;
                              if (filterType === "public") return item.isPublic;
                              return true;
                            })
                            .filter((item) => {
                              // Apply search
                              if (!searchQuery) return true;
                              return (
                                item.categoryName
                                  .toLowerCase()
                                  .includes(searchQuery.toLowerCase()) ||
                                item.comment
                                  ?.toLowerCase()
                                  .includes(searchQuery.toLowerCase())
                              );
                            })
                            .map((item) => (
                              <ItemCard
                                key={item.id}
                                item={item}
                                onClick={() => {
                                  setSelectedItem(item);
                                  setShowEditItemModal(true);
                                }}
                                onToggleFavorite={async (itemId) => {
                                  // TODO: Implement toggle favorite API call
                                  console.log("Toggle favorite:", itemId);
                                }}
                                getTimeAgo={getTimeAgo}
                              />
                            ))}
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
                              {/* Previous Button */}
                              <button
                                onClick={() => {
                                  if (itemsPageNumber > 1) {
                                    fetchItems(itemsPageNumber - 1);
                                    window.scrollTo({
                                      top: 0,
                                      behavior: "smooth",
                                    });
                                  }
                                }}
                                disabled={itemsPageNumber === 1}
                                className="px-4 py-2 rounded-lg border border-base-300 text-base-content hover:bg-base-300 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                              >
                                ← Previous
                              </button>

                              {/* Page Numbers */}
                              <div className="flex items-center gap-1">
                                {Array.from(
                                  { length: itemsTotalPages },
                                  (_, i) => i + 1
                                ).map((page) => {
                                  // Show all pages if 5 or fewer, otherwise show first, last, and pages around current
                                  const showPage =
                                    itemsTotalPages <= 5 ||
                                    page === 1 ||
                                    page === itemsTotalPages ||
                                    (page >= itemsPageNumber - 1 &&
                                      page <= itemsPageNumber + 1);

                                  if (!showPage) {
                                    // Show ellipsis once between non-adjacent sections
                                    if (
                                      page === 2 ||
                                      (page > itemsPageNumber + 1 &&
                                        page < itemsTotalPages)
                                    ) {
                                      return null;
                                    }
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
                                      onClick={() => {
                                        fetchItems(page);
                                        window.scrollTo({
                                          top: 0,
                                          behavior: "smooth",
                                        });
                                      }}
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

                              {/* Next Button */}
                              <button
                                onClick={() => {
                                  if (itemsPageNumber < itemsTotalPages) {
                                    fetchItems(itemsPageNumber + 1);
                                    window.scrollTo({
                                      top: 0,
                                      behavior: "smooth",
                                    });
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
                      <div className="flex flex-col items-center justify-center py-12 sm:py-16">
                        <div className="w-24 h-24 sm:w-32 sm:h-32 bg-base-200 rounded-full flex items-center justify-center mb-4 sm:mb-6">
                          <Plus
                            size={36}
                            className="sm:w-12 sm:h-12 text-base-content/40"
                          />
                        </div>
                        <h3 className="text-lg sm:text-xl font-semibold text-base-content mb-2">
                          No items yet
                        </h3>
                        <p className="text-sm sm:text-base text-base-content/60 text-center max-w-md px-4 mb-6">
                          Save and organize individual images as items
                        </p>
                        <button
                          onClick={handleAddItems}
                          className="bg-gradient-to-r from-accent to-error hover:from-accent/80 hover:to-error/80 text-accent-content px-5 sm:px-6 py-2.5 sm:py-3 rounded-full font-semibold transition-all shadow-md hover:shadow-lg transform hover:scale-105 flex items-center space-x-2 text-sm sm:text-base"
                        >
                          <Plus size={18} className="sm:w-5 sm:h-5" />
                          <span>Add Your First Item</span>
                        </button>
                      </div>
                    )}
                  </>
                )}

                {/* Outfits Tab */}
                {activeTab === "Outfits" && (
                  <>
                    {/* Filter Bar for Outfits */}
                    {renderFilterBar(true)}

                    {/* Outfits Grid */}
                    {outfits && outfits.length > 0 ? (
                      <>
                        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-3 sm:gap-4">
                          {outfits
                            .filter((outfit) => {
                              if (filterType === "favorite")
                                return outfit.isFavorite;
                              if (filterType === "public")
                                return outfit.isPublic;
                              return true;
                            })
                            .filter((outfit) => {
                              if (!searchQuery.trim()) return true;
                              return outfit.name
                                ?.toLowerCase()
                                .includes(searchQuery.toLowerCase());
                            })
                            .map((outfit) => (
                              <div
                                key={outfit.id}
                                onClick={() => {
                                  setSelectedOutfit(outfit);
                                  setOutfitDetailsData(null); // Reset details
                                  setShowOutfitModal(true);
                                  // Fetch associated items
                                  fetchOutfitDetails(outfit.id);
                                }}
                                className="group cursor-pointer"
                              >
                                <div className="aspect-square rounded-lg overflow-hidden bg-base-200 mb-2 relative hover:shadow-lg transition-shadow border border-base-300">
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
                                  {/* Hover Overlay */}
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
                            ))}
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
                              {/* Previous Button */}
                              <button
                                onClick={() => {
                                  if (outfitsPageNumber > 1) {
                                    fetchOutfits(outfitsPageNumber - 1);
                                    window.scrollTo({
                                      top: 0,
                                      behavior: "smooth",
                                    });
                                  }
                                }}
                                disabled={outfitsPageNumber === 1}
                                className="px-4 py-2 rounded-lg border border-base-300 text-base-content hover:bg-base-300 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                              >
                                ← Previous
                              </button>

                              {/* Page Numbers */}
                              <div className="flex items-center gap-1">
                                {Array.from(
                                  { length: outfitsTotalPages },
                                  (_, i) => i + 1
                                ).map((page) => {
                                  // Show all pages if 5 or fewer, otherwise show first, last, and pages around current
                                  const showPage =
                                    outfitsTotalPages <= 5 ||
                                    page === 1 ||
                                    page === outfitsTotalPages ||
                                    (page >= outfitsPageNumber - 1 &&
                                      page <= outfitsPageNumber + 1);

                                  if (!showPage) {
                                    // Show ellipsis once between non-adjacent sections
                                    if (
                                      page === 2 ||
                                      (page > outfitsPageNumber + 1 &&
                                        page < outfitsTotalPages)
                                    ) {
                                      return null;
                                    }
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
                                      onClick={() => {
                                        fetchOutfits(page);
                                        window.scrollTo({
                                          top: 0,
                                          behavior: "smooth",
                                        });
                                      }}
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

                              {/* Next Button */}
                              <button
                                onClick={() => {
                                  if (outfitsPageNumber < outfitsTotalPages) {
                                    fetchOutfits(outfitsPageNumber + 1);
                                    window.scrollTo({
                                      top: 0,
                                      behavior: "smooth",
                                    });
                                  }
                                }}
                                disabled={
                                  outfitsPageNumber === outfitsTotalPages
                                }
                                className="px-4 py-2 rounded-lg border border-base-300 text-base-content hover:bg-base-300 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                              >
                                Next →
                              </button>
                            </div>
                          </div>
                        )}
                      </>
                    ) : (
                      <div className="flex flex-col items-center justify-center py-12 sm:py-16">
                        <div className="w-24 h-24 sm:w-32 sm:h-32 bg-base-200 rounded-full flex items-center justify-center mb-4 sm:mb-6">
                          <Plus
                            size={36}
                            className="sm:w-12 sm:h-12 text-base-content/40"
                          />
                        </div>
                        <h3 className="text-lg sm:text-xl font-semibold text-base-content mb-2">
                          No outfits yet
                        </h3>
                        <p className="text-sm sm:text-base text-base-content/60 text-center max-w-md px-4 mb-6">
                          Create beautiful outfits from your saved items
                        </p>
                        <button
                          onClick={handleCreateOutfit}
                          className="bg-gradient-to-r from-accent to-error hover:from-accent/80 hover:to-error/80 text-accent-content px-5 sm:px-6 py-2.5 sm:py-3 rounded-full font-semibold transition-colors flex items-center space-x-2 text-sm sm:text-base"
                        >
                          <Plus size={18} className="sm:w-5 sm:h-5" />
                          <span>Create Your First Outfit</span>
                        </button>
                      </div>
                    )}
                  </>
                )}

                {/* Collections Tab */}
                {activeTab === "Collections" && (
                  <>
                    {/* Filter Bar for Collections */}
                    {renderFilterBar(true, false)}

                    {/* Collections Grid */}
                    {collections && collections.length > 0 ? (
                      <Grid
                        cols={{
                          default: 2,
                          sm: 3,
                          md: 4,
                          lg: 5,
                          xl: 6,
                        }}
                        gap={3}
                      >
                        {collections
                          .filter((collection) => {
                            if (filterType === "favorite") return false; // Collections don't have favorite flag yet
                            if (filterType === "public")
                              return collection.isPublic;
                            return true;
                          })
                          .filter((collection) => {
                            if (!searchQuery.trim()) return true;
                            return (
                              collection.name
                                .toLowerCase()
                                .includes(searchQuery.toLowerCase()) ||
                              collection.description
                                ?.toLowerCase()
                                .includes(searchQuery.toLowerCase())
                            );
                          })
                          .map((collection) => (
                            <CollectionCard
                              key={collection.id}
                              collection={collection}
                              onClick={() =>
                                handleViewCollection(collection.id)
                              }
                              onEdit={() => handleEditCollection(collection)}
                              getTimeAgo={getTimeAgo}
                            />
                          ))}
                      </Grid>
                    ) : (
                      <div className="flex flex-col items-center justify-center py-12 sm:py-16">
                        <div className="w-24 h-24 sm:w-32 sm:h-32 bg-gradient-to-br from-accent/20 to-error/20 rounded-full flex items-center justify-center mb-4 sm:mb-6 border border-base-300">
                          <Plus
                            size={36}
                            className="sm:w-12 sm:h-12 text-accent"
                          />
                        </div>
                        <h3 className="text-lg sm:text-xl font-semibold text-base-content mb-2">
                          No collections yet
                        </h3>
                        <p className="text-sm sm:text-base text-base-content/60 text-center max-w-md px-4 mb-6">
                          Create collections to organize your outfits into
                          themed groups
                        </p>
                        <button
                          onClick={handleCreateCollection}
                          className="bg-gradient-to-r from-accent to-error hover:from-accent/80 hover:to-error/80 text-accent-content px-5 sm:px-6 py-2.5 sm:py-3 rounded-full font-semibold transition-all shadow-md hover:shadow-lg transform hover:scale-105 flex items-center space-x-2 text-sm sm:text-base"
                        >
                          <Plus size={18} className="sm:w-5 sm:h-5" />
                          <span>Create Your First Collection</span>
                        </button>
                      </div>
                    )}
                  </>
                )}

                {/* Boards Tab - Show History Boards + Regular Boards in same grid */}
                {activeTab === "Boards" && (
                  <>
                    {/* Filter Bar for Boards */}
                    {renderFilterBar(true)}
                    {/* Combined Grid - History Board + Regular Boards + Create Card */}
                    <Grid
                      cols={{
                        default: 2,
                        sm: 3,
                        md: 4,
                        lg: 5,
                        xl: 6,
                      }}
                      gap={3}
                    >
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
                        <div className="relative aspect-square rounded-2xl overflow-hidden bg-base-200 mb-3 flex items-center justify-center hover:bg-base-300 transition-colors border border-base-300">
                          <div className="text-center">
                            <div className="w-16 h-16 bg-base-100 rounded-full flex items-center justify-center mx-auto mb-2 shadow-sm border border-base-300">
                              <Plus size={32} className="text-accent" />
                            </div>
                          </div>
                        </div>
                        <div>
                          <h3 className="text-base font-semibold text-base-content text-center">
                            Create
                          </h3>
                        </div>
                      </div>
                    </Grid>
                  </>
                )}
              </>
            )}

            {/* Empty State - Show when no boards and not loading (only on boards tab) */}
            {!loading &&
              !error &&
              activeTab === "Boards" &&
              boards.length === 0 && (
                <div className="flex flex-col items-center justify-center py-12 sm:py-16 px-4">
                  <div className="w-24 h-24 sm:w-32 sm:h-32 bg-base-200 rounded-full flex items-center justify-center mb-4 sm:mb-6 border border-base-300">
                    <Plus
                      size={36}
                      className="sm:w-12 sm:h-12 text-base-content/40"
                    />
                  </div>
                  <h3 className="text-lg sm:text-xl font-semibold text-base-content mb-2 text-center">
                    No boards yet
                  </h3>
                  <p className="text-sm sm:text-base text-base-content/60 mb-6 text-center max-w-md px-4">
                    Create your first board to start organizing your fashion
                    ideas and inspiration.
                  </p>
                  <button
                    onClick={handleCreateBoard}
                    className="bg-gradient-to-r from-accent to-error hover:from-accent/80 hover:to-error/80 text-accent-content px-5 sm:px-6 py-2.5 sm:py-3 rounded-full font-semibold transition-all shadow-md hover:shadow-lg transform hover:scale-105 flex items-center space-x-2 text-sm sm:text-base"
                  >
                    <Plus size={18} className="sm:w-5 sm:h-5" />
                    <span>Create Your First Board</span>
                  </button>
                </div>
              )}
          </Container>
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

      {/* Outfit Detail Modal */}
      {showOutfitModal && selectedOutfit && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-base-100 rounded-2xl shadow-2xl w-full max-w-4xl max-h-[90vh] overflow-y-auto border border-base-300">
            {/* Modal Header */}
            <div className="p-6 border-b border-base-300 flex items-center justify-between sticky top-0 bg-base-100 z-10 rounded-t-2xl">
              <h2 className="text-2xl font-bold text-base-content">
                {selectedOutfit.name || `Outfit #${selectedOutfit.id}`}
              </h2>
              <button
                onClick={() => {
                  setShowOutfitModal(false);
                  setSelectedOutfit(null);
                }}
                className="p-2 hover:bg-base-200 rounded-lg transition-colors"
              >
                <X size={24} className="text-base-content/60" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6">
              {/* Preview Image with Edit Icon */}
              <div className="relative mb-6 group">
                {selectedOutfit.imageUrl ? (
                  <img
                    src={selectedOutfit.imageUrl}
                    alt={selectedOutfit.name || "Outfit"}
                    className="w-full rounded-lg shadow-md"
                  />
                ) : (
                  <div className="w-full aspect-square flex items-center justify-center bg-base-200 rounded-lg border border-base-300">
                    <span className="text-base-content/40">No Image</span>
                  </div>
                )}

                {/* Edit Button (Pen Icon) - positioned on preview */}
                <button
                  onClick={() => {
                    // Navigate to outfit page with outfitId as URL parameter
                    router.push(
                      `/wardrobe/outfit?outfitId=${selectedOutfit.id}`
                    );
                  }}
                  className="absolute top-4 right-14 p-3 bg-base-100/90 hover:bg-base-100 rounded-full shadow-lg transition-all duration-200 hover:scale-110 md:opacity-0 md:group-hover:opacity-100 border border-base-300"
                  title="Edit outfit"
                >
                  <svg
                    className="w-5 h-5 text-accent"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z"
                    />
                  </svg>
                </button>

                {/* Delete Button (Trash Icon) - positioned on preview */}
                <button
                  onClick={handleDeleteOutfit}
                  disabled={isLoadingOutfitDetails}
                  className="absolute top-4 right-4 p-3 bg-base-100/90 hover:bg-error/80 text-error hover:text-error-content rounded-full shadow-lg transition-all duration-200 hover:scale-110 md:opacity-0 md:group-hover:opacity-100 border border-base-300 disabled:opacity-50 disabled:cursor-not-allowed"
                  title="Delete outfit"
                >
                  <svg
                    className="w-5 h-5"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                    />
                  </svg>
                </button>
              </div>

              {/* Outfit Details */}
              <div className="space-y-4">
                {selectedOutfit.comment && (
                  <div>
                    <h3 className="text-sm font-semibold text-base-content mb-1">
                      Comment
                    </h3>
                    <p className="text-base-content/70">
                      {selectedOutfit.comment}
                    </p>
                  </div>
                )}

                <div className="flex items-center gap-4 text-sm">
                  {selectedOutfit.isFavorite && (
                    <span className="flex items-center gap-1 text-accent">
                      <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24">
                        <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
                      </svg>
                      Favorite
                    </span>
                  )}
                  {selectedOutfit.isPublic && (
                    <span className="flex items-center gap-1 text-accent">
                      <svg
                        className="w-4 h-4"
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M3.055 11H5a2 2 0 012 2v1a2 2 0 002 2 2 2 0 012 2v2.945M8 3.935V5.5A2.5 2.5 0 0010.5 8h.5a2 2 0 012 2 2 2 0 104 0 2 2 0 012-2h1.064M15 20.488V18a2 2 0 012-2h3.064M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                        />
                      </svg>
                      Public
                    </span>
                  )}
                </div>

                <div className="text-xs text-base-content/50">
                  Created:{" "}
                  {new Date(selectedOutfit.createdAt).toLocaleDateString()}
                </div>

                {/* Items in Outfit - Display from API response */}
                {outfitDetailsData?.associatedItems &&
                  outfitDetailsData.associatedItems.length > 0 && (
                    <div className="mt-6 pt-4 border-t border-base-300">
                      <h3 className="text-sm font-semibold text-base-content mb-3 flex items-center gap-2">
                        <svg
                          className="w-4 h-4 text-accent"
                          fill="none"
                          viewBox="0 0 24 24"
                          stroke="currentColor"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M20 7l-8-4-8 4m0 0l8 4m-8-4v10l8 4m0-10l8 4m-8-4v10"
                          />
                        </svg>
                        Associated Items ({outfitDetailsData.associatedItems.length})
                      </h3>

                      {/* Items Grid */}
                      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
                        {outfitDetailsData.associatedItems.map((item: any) => (
                          <div
                            key={item.id}
                            className="group cursor-pointer"
                            title={item.name || "Item"}
                          >
                            <div
                              className={`aspect-square rounded-lg overflow-hidden mb-2 relative hover:shadow-lg transition-shadow flex items-center justify-center ${
                                theme === "dark"
                                  ? "bg-gray-700"
                                  : "bg-gray-100"
                              }`}
                            >
                              {item.imageUrl ? (
                                <img
                                  src={item.imageUrl}
                                  alt={item.name || "Item"}
                                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
                                  onError={(e) => {
                                    // Show fallback when image fails to load
                                    const container = (e.target as HTMLImageElement).parentElement;
                                    if (container) {
                                      (e.target as HTMLImageElement).style.display = "none";
                                      const fallback = container.querySelector('[data-fallback]');
                                      if (fallback) {
                                        (fallback as HTMLElement).style.display = "flex";
                                      }
                                    }
                                  }}
                                />
                              ) : null}
                              
                              {/* Fallback placeholder for missing/deleted items */}
                              <div 
                                data-fallback
                                className={`absolute inset-0 flex flex-col items-center justify-center text-center p-2 ${
                                  !item.imageUrl ? "flex" : "hidden"
                                }`}
                              >
                                <svg
                                  className={`w-6 h-6 mb-1 ${
                                    theme === "dark"
                                      ? "text-gray-500"
                                      : "text-gray-400"
                                  }`}
                                  fill="none"
                                  viewBox="0 0 24 24"
                                  stroke="currentColor"
                                >
                                  <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    strokeWidth={2}
                                    d="M12 9v2m0 4v2m0 4v2m0-14a9 9 0 110 18 9 9 0 010-18z"
                                  />
                                </svg>
                                <p className={`text-xs font-medium ${
                                  theme === "dark"
                                    ? "text-gray-400"
                                    : "text-gray-500"
                                }`}>
                                  Item removed
                                </p>
                              </div>
                              
                              {/* Hover Overlay */}
                              <div className="absolute inset-0 bg-black opacity-0 group-hover:opacity-10 transition-opacity duration-200"></div>

                              {/* Item ID Badge */}
                              {item.imageUrl && (
                                <div className="absolute top-1 right-1 bg-accent text-accent-content text-xs font-semibold px-2 py-1 rounded-md opacity-0 group-hover:opacity-100 transition-opacity">
                                  ID: {item.id}
                                </div>
                              )}
                            </div>
                            <p className="text-xs font-medium text-base-content truncate">
                              {item.name || `Item #${item.id}`}
                            </p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                {/* Loading State */}
                {isLoadingOutfitDetails && (
                  <div className="mt-6 pt-4 border-t border-base-300">
                    <div className="flex items-center justify-center py-8">
                      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-accent"></div>
                      <p className="text-base-content/60 text-sm ml-2">
                        Loading associated items...
                      </p>
                    </div>
                  </div>
                )}

                {/* Old Items Display - Fallback to local items if API data not available */}
                {!outfitDetailsData && !isLoadingOutfitDetails && selectedOutfit.itemIds &&
                  selectedOutfit.itemIds.length > 0 && (
                    <div className="mt-6 pt-4 border-t border-base-300">
                      <h3 className="text-sm font-semibold text-base-content mb-3 flex items-center gap-2">
                        <svg
                          className="w-4 h-4 text-accent"
                          fill="none"
                          viewBox="0 0 24 24"
                          stroke="currentColor"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M20 7l-8-4-8 4m0 0l8 4m-8-4v10l8 4m0-10l8 4m-8-4v10"
                          />
                        </svg>
                        {(() => {
                          const matchedCount = selectedOutfit.itemIds.filter(
                            (itemId: string | number) =>
                              items.some(
                                (item) => item.id === parseInt(itemId.toString())
                              )
                          ).length;
                          return `Items in Outfit (${matchedCount})`;
                        })()}
                      </h3>

                      {/* Items Grid */}
                      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
                        {selectedOutfit.itemIds.map(
                          (itemId: string | number) => {
                            // Cross-reference with items array to get imageUrl
                            const matchedItem = items.find(
                              (item) => item.id === parseInt(itemId.toString())
                            );

                            if (!matchedItem) {
                              return (
                                <div
                                  key={itemId}
                                  className="p-3 rounded-lg border border-dashed border-base-300 text-xs text-base-content/60 flex items-center justify-center text-center"
                                >
                                  Missing item #{itemId}
                                </div>
                              );
                            }

                            return (
                              <div
                                key={itemId}
                                className="group cursor-pointer"
                                title={matchedItem.categoryName || "Item"}
                              >
                                <div
                                  className={`aspect-square rounded-lg overflow-hidden mb-2 relative hover:shadow-lg transition-shadow ${
                                    theme === "dark"
                                      ? "bg-gray-700"
                                      : "bg-gray-100"
                                  }`}
                                >
                                  {matchedItem.imageUrl ? (
                                    <img
                                      src={matchedItem.imageUrl}
                                      alt={matchedItem.categoryName || "Item"}
                                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
                                      onError={(e) => {
                                        // Fallback for broken images
                                        e.currentTarget.style.display = "none";
                                      }}
                                    />
                                  ) : null}
                                  {/* Hover Overlay */}
                                  <div className="absolute inset-0 bg-black opacity-0 group-hover:opacity-10 transition-opacity duration-200"></div>

                                  {/* Item ID Badge */}
                                  <div className="absolute top-1 right-1 bg-accent text-accent-content text-xs font-semibold px-2 py-1 rounded-md opacity-0 group-hover:opacity-100 transition-opacity">
                                    ID: {itemId}
                                  </div>
                                </div>
                                <p className="text-xs font-medium text-base-content truncate">
                                  {matchedItem.categoryName ||
                                    `Item #${itemId}`}
                                </p>
                              </div>
                            );
                          }
                        )}
                      </div>
                    </div>
                  )}
              </div>
            </div>

            {/* Modal Footer */}
            <div className="p-6 border-t border-base-300 bg-base-200 rounded-b-2xl">
              <button
                onClick={() => {
                  setShowOutfitModal(false);
                  setSelectedOutfit(null);
                }}
                className="w-full py-3 text-lg font-medium bg-gradient-to-r from-accent to-error text-accent-content rounded-lg hover:from-accent/80 hover:to-error/80 active:from-accent/60 active:to-error/60 transition-colors shadow-md hover:shadow-lg"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Item Modal */}
      {selectedItem && (
        <EditItemModal
          item={selectedItem}
          isOpen={showEditItemModal}
          onClose={() => {
            setShowEditItemModal(false);
            setSelectedItem(null);
          }}
          onUpdate={() => {
            fetchItems(); // Refresh items list after update
          }}
        />
      )}

      {/* Create Collection Modal */}
      <CreateCollectionModal
        isOpen={showCreateCollectionModal}
        onClose={() => setShowCreateCollectionModal(false)}
        onSuccess={fetchCollections}
      />

      {/* Edit Collection Modal */}
      {selectedCollection && (
        <EditCollectionModal
          collection={selectedCollection}
          isOpen={showEditCollectionModal}
          onClose={handleCloseEditCollectionModal}
          onSuccess={fetchCollections}
        />
      )}

      {/* Collection Detail Modal */}
      {selectedCollectionId && (
        <CollectionDetailModal
          collectionId={selectedCollectionId}
          isOpen={showCollectionDetailModal}
          onClose={handleCloseCollectionDetailModal}
          onEdit={() => {
            // Find the collection and open edit modal
            const collection = collections.find(
              (c) => c.id === selectedCollectionId
            );
            if (collection) {
              handleCloseCollectionDetailModal();
              handleEditCollection(collection);
            }
          }}
        />
      )}
    </div>
  );
}
