"use client";

import React, { useRef, useState, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Canvas, FabricImage } from "fabric";
import { Trash2, RotateCw, Menu, X, Search } from "lucide-react";
import Header from "../../../components/shared/Header";
import NavigationSidebar from "../../../components/NavigationSidebar";
import { useAuth } from "../../../contexts/AuthContext";
import { useTheme } from "../../../contexts/ThemeContext";
import { API_ENDPOINTS, getAuthHeaders } from "../../../lib/api/config";
import { Item } from "../../../types";
import itemData from "@/../public/item.json";

// Load season data from item.json
const SEASON_DATA = itemData.seasons;
const COLOR_DATA = itemData.colors.map((c) => c.name);

// Helper to get theme-aware text color
const getTextColor = (isDark: boolean): string =>
  isDark ? "text-gray-100" : "text-gray-900";

const getSecondaryTextColor = (isDark: boolean): string =>
  isDark ? "text-gray-300" : "text-gray-600";

/**
 * Extract just the filename from a URL (handles presigned URLs and regular URLs)
 * Example: "https://s3.../items/85551188-b2fe-4ee6-98fb-fc7669b17226.webp?X-Amz-..." 
 *       -> "85551188-b2fe-4ee6-98fb-fc7669b17226.webp"
 */
const extractFilenameFromUrl = (url: string): string => {
  if (!url) return url;
  
  try {
    // Check if it's a presigned S3/Wasabi URL
    const s3Pattern = /https?:\/\/[^/]+\/[^/]+\/items\/([a-f0-9-]+\.\w+)/i;
    const match = url.match(s3Pattern);
    
    if (match && match[1]) {
      console.log(`🔧 Extracted filename from presigned URL: ${match[1]}`);
      return match[1];
    }
    
    // Fallback: try to get filename from path (without query params)
    const urlWithoutParams = url.split('?')[0];
    const parts = urlWithoutParams.split('/');
    const lastPart = parts[parts.length - 1];
    
    // Check if it looks like a valid filename (UUID format with extension)
    const uuidPattern = /^[a-f0-9-]+\.\w+$/i;
    if (uuidPattern.test(lastPart)) {
      console.log(`🔧 Extracted filename from URL path: ${lastPart}`);
      return lastPart;
    }
    
    // If not a presigned URL or can't extract, return original
    return url;
  } catch (error) {
    console.error('Error extracting filename from URL:', error);
    return url;
  }
};

const OutfitPage = () => {
  const { user } = useAuth();
  const { theme } = useTheme();
  const router = useRouter();
  const searchParams = useSearchParams();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fabricCanvasRef = useRef<Canvas | null>(null);
  const [selectedObject, setSelectedObject] = useState<any>(null);
  const [canvasReady, setCanvasReady] = useState(false);
  const [imageUrlInput, setImageUrlInput] = useState("");
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);

  // Item selection modal states
  const [showItemModal, setShowItemModal] = useState(false);
  const [items, setItems] = useState<Item[]>([]);
  const [itemsLoading, setItemsLoading] = useState(false);
  const [itemSearchQuery, setItemSearchQuery] = useState("");
  const [addingItemId, setAddingItemId] = useState<number | null>(null);

  // Store metadata for images
  const imageMetadataRef = useRef<
    Map<
      any,
      {
        type: "url";
        url?: string;
        itemId?: number;
        imagePreview?: string;
      }
    >
  >(new Map());

  // Save outfit modal states
  const [showSaveModal, setShowSaveModal] = useState(false);
  const [outfitName, setOutfitName] = useState("");
  const [outfitComment, setOutfitComment] = useState("");
  const [outfitIsPublic, setOutfitIsPublic] = useState(false);
  const [outfitIsFavorite, setOutfitIsFavorite] = useState(false);
  const [selectedSeasons, setSelectedSeasons] = useState<string[]>([]);
  const [seasonDropdownOpen, setSeasonDropdownOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const hasLoadedSuggestedOutfit = useRef(false);

  // Edit mode states
  const [isEditMode, setIsEditMode] = useState(false);
  const [editingOutfitId, setEditingOutfitId] = useState<number | null>(null);
  const [isLoadingOutfit, setIsLoadingOutfit] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  // Canvas items display state (for UPDATE mode)
  const [canvasItems, setCanvasItems] = useState<
    Array<{
      itemId?: number;
      src?: string;
      name?: string;
      index: number;
    }>
  >([]);

  // Check authentication before loading UI
  useEffect(() => {
    const checkAuth = () => {
      const storedUser = localStorage.getItem("user");
      const storedToken = localStorage.getItem("accessToken");

      if (!storedUser || !storedToken) {
        setAuthError("Authentication token not found. Please log in again.");
        return false;
      }

      return true;
    };

    checkAuth();
  }, []);

  // Initialize Fabric.js Canvas with responsive sizing
  useEffect(() => {
    if (canvasRef.current && !fabricCanvasRef.current) {
      const getCanvasSize = () => {
        const screenWidth = window.innerWidth;
        let canvasWidth: number;

        if (screenWidth < 768) {
          canvasWidth = Math.min(screenWidth - 32, 400); // 32px for padding (16px each side)
        } else {
          canvasWidth = 800;
        }

        // Maintain 4:3 aspect ratio
        const canvasHeight = (canvasWidth * 3) / 4;

        return { width: canvasWidth, height: canvasHeight };
      };

      const { width, height } = getCanvasSize();

      const canvas = new Canvas(canvasRef.current, {
        width,
        height,
        backgroundColor: "transparent",
        selection: true,
      });

      fabricCanvasRef.current = canvas;
      setCanvasReady(true);

      canvas.on("selection:created", (e) => {
        setSelectedObject(e.selected?.[0] || null);
      });

      canvas.on("selection:updated", (e) => {
        setSelectedObject(e.selected?.[0] || null);
      });

      canvas.on("selection:cleared", () => {
        setSelectedObject(null);
      });

      const handleResize = () => {
        const { width: newWidth, height: newHeight } = getCanvasSize();
        const currentWidth = canvas.width;
        const currentHeight = canvas.height;

        if (currentWidth !== newWidth || currentHeight !== newHeight) {
          const scaleX = newWidth / currentWidth!;
          const scaleY = newHeight / currentHeight!;

          canvas.setDimensions({ width: newWidth, height: newHeight });

          const objects = canvas.getObjects();
          objects.forEach((obj) => {
            obj.scaleX = (obj.scaleX || 1) * scaleX;
            obj.scaleY = (obj.scaleY || 1) * scaleY;
            obj.left = (obj.left || 0) * scaleX;
            obj.top = (obj.top || 0) * scaleY;
            obj.setCoords();
          });

          canvas.renderAll();
        }
      };

      window.addEventListener("resize", handleResize);

      return () => {
        window.removeEventListener("resize", handleResize);
        canvas.dispose();
        fabricCanvasRef.current = null;
      };
    }
  }, []);

  // Check for outfitId URL parameter and load outfit if present
  useEffect(() => {
    const loadOutfitForEditing = async () => {
      // Get outfitId from URL parameter
      const outfitIdParam = searchParams.get("outfitId");

      if (!outfitIdParam || !canvasReady) {
        return;
      }

      const outfitId = parseInt(outfitIdParam, 10);
      if (isNaN(outfitId)) {
        alert("Invalid outfit ID");
        return;
      }

      setIsLoadingOutfit(true);

      try {
        const token = localStorage.getItem("accessToken");
        if (!token) {
          alert("Please login to edit outfit");
          router.push("/login");
          return;
        }

        console.log("Fetching outfit with ID:", outfitId);

        // Fetch outfit details from API
        const response = await fetch(
          API_ENDPOINTS.OUTFIT.GET_OUTFIT(outfitId),
          {
            headers: getAuthHeaders(token),
          }
        );

        if (!response.ok) {
          throw new Error("Failed to fetch outfit details");
        }

        const outfitData = await response.json();
        console.log("Loaded outfit data:", outfitData);

        // Set edit mode and outfit ID
        setIsEditMode(true);
        setEditingOutfitId(outfitData.id);

        // Pre-fill form fields
        setOutfitName(outfitData.name || "");
        setOutfitComment(outfitData.comment || "");
        setOutfitIsPublic(outfitData.isPublic || false);
        setOutfitIsFavorite(outfitData.isFavorite || false);

        console.log("🔍 DEBUG - Full outfit data:", outfitData);
        console.log(
          "🔍 DEBUG - outfitData.outfitSeasons:",
          outfitData.outfitSeasons
        );
        console.log(
          "🔍 DEBUG - Type of outfitSeasons:",
          typeof outfitData.outfitSeasons
        );
        console.log(
          "🔍 DEBUG - Is array?:",
          Array.isArray(outfitData.outfitSeasons)
        );

        setSelectedSeasons(outfitData.outfitSeasons || []);

        console.log("✅ Loaded outfit seasons:", outfitData.outfitSeasons);

        // Load the JsonTemplate onto canvas
        if (outfitData.jsonTemplate) {
          console.log("Loading JsonTemplate onto canvas...");
          // Parse if it's a string, otherwise use directly
          const jsonTemplate =
            typeof outfitData.jsonTemplate === "string"
              ? JSON.parse(outfitData.jsonTemplate)
              : outfitData.jsonTemplate;

          await importCanvasFromJSON(jsonTemplate);
        }
      } catch (error) {
        console.error("Error loading outfit:", error);
        alert(
          `Failed to load outfit: ${
            error instanceof Error ? error.message : "Unknown error"
          }`
        );
        // Redirect to create mode on error
        router.push("/wardrobe/outfit");
      } finally {
        setIsLoadingOutfit(false);
      }
    };

    loadOutfitForEditing();
  }, [canvasReady, searchParams, router]);

  // Load items from the Suggest flow and open the Save modal
  useEffect(() => {
    if (!canvasReady || hasLoadedSuggestedOutfit.current) return;

    const fromSuggest = searchParams.get("suggest");
    const storedPayload = localStorage.getItem("pendingOutfitFromSuggest");

    if (!fromSuggest || !storedPayload) return;

    try {
      const parsed = JSON.parse(storedPayload) as {
        itemIds?: number[];
        itemImageUrls?: string[];
      };

      const itemUrls = Array.isArray(parsed.itemImageUrls)
        ? parsed.itemImageUrls
        : [];
      const itemIds = Array.isArray(parsed.itemIds) ? parsed.itemIds : [];

      if (!itemUrls.length) return;

      hasLoadedSuggestedOutfit.current = true;
      localStorage.removeItem("pendingOutfitFromSuggest");

      // Ensure create mode
      setIsEditMode(false);
      setEditingOutfitId(null);

      // Reset canvas to a clean state before adding suggested items
      if (fabricCanvasRef.current) {
        fabricCanvasRef.current.clear();
        fabricCanvasRef.current.backgroundColor = "transparent";
        fabricCanvasRef.current.renderAll();
      }
      imageMetadataRef.current.clear();
      setCanvasItems([]);

      (async () => {
        for (let i = 0; i < itemUrls.length; i++) {
          const url = itemUrls[i];
          if (!url) continue;

          const itemId = itemIds[i];
          try {
            await loadImageFromURL(
              url,
              itemId
                ? { itemId, imagePreview: url }
                : { imagePreview: url }
            );
          } catch (error) {
            console.error("Failed to preload suggested item:", error);
          }
        }

        setCanvasItems(
          itemUrls
            .map((url, index) => ({
              itemId: itemIds[index],
              src: url,
              name: url,
              index,
            }))
            .filter((item) => !!item.src)
        );

        setShowSaveModal(true);
      })();
    } catch (error) {
      console.error("Failed to load suggested outfit payload:", error);
    }
  }, [canvasReady, searchParams]);

  const loadImageFromURL = async (
    imageUrl: string,
    itemMetadata?: { itemId?: number; imagePreview: string }
  ) => {
    if (!fabricCanvasRef.current) {
      console.error("❌ Canvas not initialized");
      return;
    }

    try {
      console.log(`📸 [START] Loading image from URL:`, imageUrl);

      const canvas = fabricCanvasRef.current;

      // Try Method 1: Direct load with anonymous CORS (works for existing outfits)
      console.log(
        `📸 [STEP 1] Attempting direct load with crossOrigin: "anonymous"...`
      );
      let img: any;

      try {
        img = await FabricImage.fromURL(imageUrl, {
          crossOrigin: "anonymous",
        });
        console.log(`📸 [STEP 1] ✅ Direct load successful`);
      } catch (directError) {
        // Method 1 failed, try Method 2: Load via blob to avoid CORS taint
        console.log(
          `📸 [STEP 1] ❌ Direct load failed, trying blob method...`,
          directError
        );
        console.log(`📸 [STEP 2] Fetching image as blob...`);

        const response = await fetch(imageUrl);
        if (!response.ok) {
          throw new Error(`Failed to fetch image: ${response.statusText}`);
        }

        const blob = await response.blob();
        const blobUrl = URL.createObjectURL(blob);
        console.log(`📸 [STEP 2] Blob created, loading via blob URL...`);

        img = await FabricImage.fromURL(blobUrl, {
          crossOrigin: "anonymous",
        });
        console.log(`📸 [STEP 2] ✅ Blob load successful`);

        // Clean up blob URL after image loads
        URL.revokeObjectURL(blobUrl);
      }

      console.log(`📸 [STEP 3] Canvas reference acquired`);

      // Calculate max dimensions to fit in canvas
      const maxWidth = canvas.width! * 0.8;
      const maxHeight = canvas.height! * 0.8;

      // Scale image if it exceeds max dimensions
      if (img.width! > maxWidth || img.height! > maxHeight) {
        console.log(
          `📸 [STEP 4] Scaling image (was ${img.width}x${img.height})`
        );
        const scaleX = maxWidth / img.width!;
        const scaleY = maxHeight / img.height!;
        const scale = Math.min(scaleX, scaleY);
        img.scale(scale);
        console.log(`📸 [STEP 4] Scaled by factor: ${scale}`);
      }

      // Position in center of canvas
      console.log(`📸 [STEP 5] Setting position to canvas center`);
      img.set({
        left: canvas.width! / 2,
        top: canvas.height! / 2,
        originX: "center",
        originY: "center",
      });

      // Store metadata for saving
      console.log(`📸 [STEP 6] Storing metadata`);
      imageMetadataRef.current.set(img, {
        type: "url",
        url: imageUrl,
        itemId: itemMetadata?.itemId,
        imagePreview: itemMetadata?.imagePreview,
      });

      // Add to canvas
      console.log(`📸 [STEP 7] Adding image to canvas...`);
      canvas.add(img);
      console.log(`📸 [STEP 7] Image added to canvas objects`);

      console.log(`📸 [STEP 8] Setting as active object...`);
      canvas.setActiveObject(img);
      console.log(`📸 [STEP 8] Active object set`);

      console.log(`📸 [STEP 9] Calling renderAll()...`);
      canvas.renderAll();
      console.log(`📸 [STEP 9] renderAll() completed`);

      console.log(
        `✅ [SUCCESS] Image loaded and added to canvas successfully`,
        {
          url: imageUrl,
          itemId: itemMetadata?.itemId,
          width: img.width,
          height: img.height,
        }
      );
    } catch (error) {
      console.error(`❌ [ERROR] Failed to load image:`, {
        url: imageUrl,
        errorName: error instanceof Error ? error.name : "Unknown",
        errorMessage: error instanceof Error ? error.message : String(error),
        errorStack: error instanceof Error ? error.stack : "No stack",
      });
      alert(
        `Failed to load image. Please check the browser console for details.`
      );
    }
  };
  const handleLoadFromUrlInput = () => {
    if (!imageUrlInput.trim()) {
      alert("Please enter a valid image URL");
      return;
    }

    loadImageFromURL(imageUrlInput);
    setImageUrlInput(""); // Clear input after loading
  };

  const handleUrlInputKeyPress = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      handleLoadFromUrlInput();
    }
  };

  const deleteSelectedObject = () => {
    if (!fabricCanvasRef.current || !selectedObject) return;

    // Remove metadata from imageMetadataRef before deleting from canvas
    imageMetadataRef.current.delete(selectedObject);
    console.log(
      "🗑️ Deleted object. Remaining items in metadata:",
      imageMetadataRef.current.size
    );

    fabricCanvasRef.current.remove(selectedObject);
    fabricCanvasRef.current.renderAll();
    setSelectedObject(null);
  };
  const rotateObject = () => {
    if (!fabricCanvasRef.current || !selectedObject) return;
    const currentAngle = selectedObject.angle || 0;
    selectedObject.rotate(currentAngle + 15);
    fabricCanvasRef.current.renderAll();
  };

  const scaleObject = (factor: number) => {
    if (!fabricCanvasRef.current || !selectedObject) return;
    const currentScaleX = selectedObject.scaleX || 1;
    const currentScaleY = selectedObject.scaleY || 1;
    selectedObject.scale(currentScaleX * factor);
    fabricCanvasRef.current.renderAll();
  };

  const clearCanvas = () => {
    if (!fabricCanvasRef.current) return;
    console.log(
      "🧹 clearCanvas called - Resetting all fields including seasons"
    );
    fabricCanvasRef.current.clear();
    fabricCanvasRef.current.backgroundColor = "transparent";
    fabricCanvasRef.current.renderAll();
    setSelectedObject(null);

    // Clear metadata reference map
    imageMetadataRef.current.clear();
    console.log("🧹 Cleared imageMetadataRef");

    // Also reset edit mode and form fields
    setIsEditMode(false);
    setEditingOutfitId(null);
    setOutfitName("");
    setOutfitComment("");
    setOutfitIsPublic(false);
    setOutfitIsFavorite(false);
    setSelectedSeasons([]);
    setCanvasItems([]); // Clear canvas items display
  };

  const prepareCanvasJSONForDatabase = () => {
    if (!fabricCanvasRef.current) return null;

    const canvasJSON = fabricCanvasRef.current.toJSON();

    // Get current canvas size to calculate reverse scaling
    const ORIGINAL_CANVAS_WIDTH = 800;
    const ORIGINAL_CANVAS_HEIGHT = 600;
    const currentCanvasWidth = fabricCanvasRef.current.width || 800;
    const currentCanvasHeight = fabricCanvasRef.current.height || 600;

    // Calculate reverse scale ratio to normalize back to 800x600
    const reverseScaleRatioX = ORIGINAL_CANVAS_WIDTH / currentCanvasWidth;
    const reverseScaleRatioY = ORIGINAL_CANVAS_HEIGHT / currentCanvasHeight;

    console.log("💾 Normalizing positions to 800x600:", {
      current: `${currentCanvasWidth}x${currentCanvasHeight}`,
      original: `${ORIGINAL_CANVAS_WIDTH}x${ORIGINAL_CANVAS_HEIGHT}`,
      reverseScaleRatioX,
      reverseScaleRatioY,
    });

    if (canvasJSON.objects && Array.isArray(canvasJSON.objects)) {
      const objects = fabricCanvasRef.current.getObjects();

      canvasJSON.objects = canvasJSON.objects.map((obj: any, index: number) => {
        const fabricObj = objects[index];
        const metadata = imageMetadataRef.current.get(fabricObj);

        console.log(`🔍 Processing object ${index}:`, {
          type: obj.type,
          hasMetadata: !!metadata,
          metadata: metadata,
        });

        if ((obj.type === "image" || obj.type === "Image") && metadata) {
          const cleanObj = { ...obj };

          // Normalize positions back to 800x600 coordinate system
          cleanObj.left = obj.left * reverseScaleRatioX;
          cleanObj.top = obj.top * reverseScaleRatioY;
          cleanObj.scaleX = obj.scaleX * reverseScaleRatioX;
          cleanObj.scaleY = obj.scaleY * reverseScaleRatioY;

          console.log(`📏 Normalized positions:`, {
            original: {
              left: obj.left,
              top: obj.top,
              scaleX: obj.scaleX,
              scaleY: obj.scaleY,
            },
            normalized: {
              left: cleanObj.left,
              top: cleanObj.top,
              scaleX: cleanObj.scaleX,
              scaleY: cleanObj.scaleY,
            },
          });

          // Use imagePreview (which contains the name attribute) for src
          // Extract just the filename if it's a presigned URL to avoid double-nesting
          if (metadata.imagePreview) {
            const cleanFilename = extractFilenameFromUrl(metadata.imagePreview);
            cleanObj.src = cleanFilename;
            cleanObj.name = cleanFilename; // Also set name attribute
            console.log(`✅ Set src and name to: ${cleanFilename} (from: ${metadata.imagePreview})`);
          } else {
            delete cleanObj.src;
            delete cleanObj.name;
          }

          // Add itemId if available
          if (metadata.itemId) {
            cleanObj.itemId = metadata.itemId;
            console.log(`✅ Set itemId to: ${metadata.itemId}`);
          } else {
            delete cleanObj.itemId;
          }

          return cleanObj;
        }

        // Fallback: Even without metadata, clean the src if it's a presigned URL
        if ((obj.type === "image" || obj.type === "Image") && obj.src) {
          const cleanObj = { ...obj };
          const cleanFilename = extractFilenameFromUrl(obj.src);
          if (cleanFilename !== obj.src) {
            cleanObj.src = cleanFilename;
            cleanObj.name = cleanFilename;
            console.log(`🔧 Cleaned src without metadata: ${cleanFilename} (from: ${obj.src})`);
          }
          return cleanObj;
        }

        return obj;
      });
    }

    return canvasJSON;
  };

  const exportCanvasAsJSON = () => {
    if (!fabricCanvasRef.current) return;
    console.log(
      "🎯 Opening save modal - Current selectedSeasons state:",
      selectedSeasons
    );
    console.log("🎯 Is Edit Mode:", isEditMode);
    setShowSaveModal(true);
  };

  const saveOutfitToDatabase = async () => {
    if (!user || !fabricCanvasRef.current) return;

    setIsSaving(true);

    try {
      const jsonTemplate = prepareCanvasJSONForDatabase();
      if (!jsonTemplate) {
        alert("Failed to prepare outfit data");
        setIsSaving(false);
        return;
      }

      // Generate canvas preview image (PNG)
      let dataURL: string;
      try {
        console.log("📸 Attempting to export canvas as PNG...");
        dataURL = fabricCanvasRef.current.toDataURL({
          format: "png",
          quality: 0.9,
          multiplier: 2,
        });
        console.log("✅ Canvas exported successfully");
      } catch (error) {
        console.warn("⚠️ Canvas export failed (likely due to CORS):", error);
        console.log("📸 Using alternative export method...");

        // Fallback: Create a simple placeholder image instead
        const canvas = document.createElement("canvas");
        canvas.width = 800;
        canvas.height = 600;
        const ctx = canvas.getContext("2d");

        if (ctx) {
          // White background
          ctx.fillStyle = "#ffffff";
          ctx.fillRect(0, 0, canvas.width, canvas.height);

          // Draw text
          ctx.fillStyle = "#666666";
          ctx.font = "24px Arial";
          ctx.textAlign = "center";
          ctx.fillText(
            "Outfit Saved",
            canvas.width / 2,
            canvas.height / 2 - 20
          );
          ctx.font = "16px Arial";
          ctx.fillText(
            `${jsonTemplate.objects?.length || 0} items`,
            canvas.width / 2,
            canvas.height / 2 + 20
          );
        }

        dataURL = canvas.toDataURL("image/png");
        console.log("✅ Fallback image created");
      }

      // Convert data URL to Blob
      const response = await fetch(dataURL);
      const blob = await response.blob();

      // Create FormData with PascalCase keys to match backend
      const formData = new FormData();

      // For CREATE, userId is required
      if (!isEditMode) {
        formData.append("UserId", user.id.toString());
      }

      // JsonTemplate - always send
      formData.append("JsonTemplate", JSON.stringify(jsonTemplate));

      // ImageFile - always send for CREATE, optional for UPDATE
      formData.append("ImageFile", blob, `outfit-${Date.now()}.png`);

      // Optional fields - use PascalCase
      if (outfitName.trim()) {
        formData.append("Name", outfitName.trim());
      }

      if (outfitComment.trim()) {
        formData.append("Comment", outfitComment.trim());
      }

      formData.append("IsPublic", outfitIsPublic.toString());
      formData.append("IsFavorite", outfitIsFavorite.toString());

      // Add seasons if selected
      if (selectedSeasons.length > 0) {
        selectedSeasons.forEach((season) => {
          formData.append("Seasons", season);
        });
      }

      const token = localStorage.getItem("accessToken");
      if (!token) {
        alert("Authentication token not found. Please log in again.");
        setIsSaving(false);
        return;
      }

      // Determine if we're creating or updating
      const endpoint =
        isEditMode && editingOutfitId
          ? API_ENDPOINTS.OUTFIT.UPDATE_OUTFIT(editingOutfitId)
          : API_ENDPOINTS.OUTFIT.CREATE_OUTFIT;

      const method = isEditMode && editingOutfitId ? "PUT" : "POST";

      const apiResponse = await fetch(endpoint, {
        method: method,
        headers: {
          Authorization: `Bearer ${token}`,
        },
        body: formData,
      });

      if (!apiResponse.ok) {
        const errorText = await apiResponse.text();
        throw new Error(
          errorText || `Failed to ${isEditMode ? "update" : "save"} outfit`
        );
      }

      setShowSaveModal(false);
      setOutfitName("");
      setOutfitComment("");
      setOutfitIsPublic(false);
      setOutfitIsFavorite(false);
      setSelectedSeasons([]);

      // Reset edit mode
      setIsEditMode(false);
      setEditingOutfitId(null);

      alert(`Outfit ${isEditMode ? "updated" : "saved"} successfully! 🎉`);

      router.push("/wardrobe?tab=outfit");
    } catch (error) {
      console.error("Error saving outfit:", error);
      alert(
        `Failed to save outfit: ${
          error instanceof Error ? error.message : "Unknown error"
        }`
      );
    } finally {
      setIsSaving(false);
    }
  };

  // Handle delete outfit
  const handleDeleteOutfit = async () => {
    if (!editingOutfitId) return;

    setIsDeleting(true);

    try {
      const token = localStorage.getItem("accessToken");
      if (!token) {
        alert("Authentication token not found. Please log in again.");
        return;
      }

      console.log("🗑️ Deleting outfit:", editingOutfitId);

      // Call delete API
      const response = await fetch(
        API_ENDPOINTS.OUTFIT.DELETE_OUTFIT(editingOutfitId),
        {
          method: "DELETE",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      if (!response.ok) {
        const errorText = await response.text();
        console.error("Delete error:", errorText);
        throw new Error(`Failed to delete outfit: ${response.statusText}`);
      }

      alert("Outfit deleted successfully! 🎉");

      // Redirect to wardrobe
      router.push("/wardrobe?tab=outfit");
    } catch (error) {
      console.error("Error deleting outfit:", error);
      alert(
        `Failed to delete outfit: ${
          error instanceof Error ? error.message : "Unknown error"
        }`
      );
    } finally {
      setIsDeleting(false);
      setShowDeleteConfirm(false);
    }
  };

  const importCanvasFromJSON = async (jsonData: any) => {
    console.log("🎨 Starting to load outfit from JSON template");

    if (!fabricCanvasRef.current) {
      console.error("❌ Canvas not initialized");
      return;
    }

    try {
      // Clear canvas and set background
      fabricCanvasRef.current.clear();
      fabricCanvasRef.current.backgroundColor =
        jsonData.background || "transparent";
      fabricCanvasRef.current.renderAll();
      imageMetadataRef.current.clear();

      if (!jsonData.objects || !Array.isArray(jsonData.objects)) {
        console.error("❌ No objects found in JSON template");
        return;
      }

      console.log(`📦 Found ${jsonData.objects.length} objects to load`);

      // Get canvas dimensions for scaling
      const currentCanvasWidth = fabricCanvasRef.current.width || 800;
      const currentCanvasHeight = fabricCanvasRef.current.height || 600;

      // Load each image
      for (let i = 0; i < jsonData.objects.length; i++) {
        const objData = jsonData.objects[i];

        // Skip non-image objects
        if (objData.type?.toLowerCase() !== "image") {
          console.log(
            `⏭️ [${i}] Skipping non-image object (type: ${objData.type})`
          );
          continue;
        }

        if (!objData.src) {
          console.warn(`⏭️ [${i}] Skipping image without src property`);
          continue;
        }

        try {
          console.log(
            `🔗 [${i}/${jsonData.objects.length}] Loading image from src:`,
            objData.src
          );

          // Load image from URL
          const img = await FabricImage.fromURL(objData.src, {
            crossOrigin: "anonymous",
          });

          // Apply all properties from JSON
          img.set({
            left: objData.left,
            top: objData.top,
            scaleX: objData.scaleX,
            scaleY: objData.scaleY,
            angle: objData.angle || 0,
            flipX: objData.flipX || false,
            flipY: objData.flipY || false,
            opacity: objData.opacity !== undefined ? objData.opacity : 1,
            originX: objData.originX || "center",
            originY: objData.originY || "center",
          });

          // Store metadata for later use when saving
          imageMetadataRef.current.set(img, {
            type: "url",
            url: objData.src,
            imagePreview: objData.name,
            itemId: objData.itemId,
          });

          // Add to canvas
          fabricCanvasRef.current.add(img);
          fabricCanvasRef.current.renderAll();

          console.log(`✅ [${i}] Image loaded and rendered successfully`);
        } catch (error) {
          console.error(`❌ [${i}] Failed to load image:`, {
            src: objData.src?.substring(0, 100),
            error: error instanceof Error ? error.message : String(error),
          });
        }
      }

      console.log("✨ Outfit loaded successfully - all images rendered");

      // Extract canvas items for display
      const extractedItems = jsonData.objects
        .filter((obj: any) => obj.type?.toLowerCase() === "image" && obj.src)
        .map((obj: any, index: number) => ({
          itemId: obj.itemId,
          src: obj.src,
          name: obj.name,
          index,
        }));

      setCanvasItems(extractedItems);
    } catch (error) {
      console.error("❌ Error loading outfit JSON:", error);
    }
  };

  const handleHeaderAction = (action: string) => {
    console.log(`Header action: ${action}`);
  };

  const handleSidebarAction = (action: string, itemId?: string) => {
    console.log(`Sidebar action: ${action}`, itemId);
  };

  const fetchUserItems = async () => {
    if (!user?.id) {
      alert("Please login to load items");
      return;
    }

    setItemsLoading(true);
    try {
      const token = localStorage.getItem("accessToken");
      if (!token) {
        throw new Error("Authentication token not found. Please login again.");
      }

      const endpoint = API_ENDPOINTS.ITEM.GET_USER_ITEMS(user.id);
      const response = await fetch(endpoint, {
        headers: getAuthHeaders(token),
      });

      if (!response.ok) {
        throw new Error(`Failed to fetch items: ${response.statusText}`);
      }

      const data: any = await response.json();
      console.log("Items data received:", data);

      // Handle paginated response
      if (data.data && Array.isArray(data.data)) {
        setItems(data.data);
      } else if (Array.isArray(data)) {
        // Fallback for non-paginated response
        setItems(data);
      } else {
        console.error("Unexpected items response format:", data);
        setItems([]);
      }
    } catch (error) {
      console.error("Error fetching items:", error);
      alert(
        error instanceof Error
          ? error.message
          : "Failed to load items. Please try again."
      );
      setItems([]);
    } finally {
      setItemsLoading(false);
    }
  };

  const openItemModal = () => {
    setShowItemModal(true);
    fetchUserItems();
  };

  // Helper function to check if an item is already added to the canvas
  const isItemAlreadyOnCanvas = (itemId: number): boolean => {
    if (!fabricCanvasRef.current) return false;

    // Get all objects on canvas
    const objects = fabricCanvasRef.current.getObjects();

    // Check if any object has metadata with matching itemId
    for (const obj of objects) {
      const metadata = imageMetadataRef.current.get(obj);
      if (metadata && metadata.itemId === itemId) {
        return true;
      }
    }

    return false;
  };

  const closeItemModal = () => {
    setShowItemModal(false);
    setItemSearchQuery("");
  };

  const handleSelectItem = async (item: Item) => {
    console.log(`📸 Selected item - fetching fresh data from API:`, {
      id: item.id,
      categoryName: item.categoryName,
    });

    // Check if item is already on canvas
    if (isItemAlreadyOnCanvas(item.id)) {
      alert(`"${item.categoryName}" is already added to the canvas!`);
      return;
    }

    // Set loading state
    setAddingItemId(item.id);

    try {
      const token = localStorage.getItem("accessToken");
      if (!token) {
        throw new Error("Authentication token not found");
      }

      const response = await fetch(API_ENDPOINTS.ITEM.GET_ITEM_IMAGE(item.id), {
        headers: getAuthHeaders(token),
      });

      if (!response.ok) {
        throw new Error(`Failed to fetch item image: ${response.statusText}`);
      }

      const imageData = await response.json();

      // Step 2: Validate response has required fields
      if (!imageData.src || !imageData.name || imageData.itemId === undefined) {
        throw new Error("Invalid response: missing src, name, or itemId");
      }

      const { src, name, itemId } = imageData;
      console.log(`📸 [STEP 2] Extracted data:`, { src, name, itemId });

      // Step 3: Load image to canvas using the fresh presigned URL (src)
      console.log(
        `🔄 [STEP 3] Loading image to canvas from fresh presigned URL...`
      );
      await loadImageFromURL(src, {
        itemId: itemId,
        imagePreview: name,
      });

      console.log(`✅ [STEP 3] Successfully added item to canvas:`, name);

      // Close modal after successful add
      closeItemModal();

      // Show success message
      console.log(`🎉 Item "${name}" (ID: ${itemId}) added to canvas!`);
    } catch (error) {
      console.error("❌ Failed to add item to canvas:", error);
      alert(
        `Failed to add "${item.categoryName}" to canvas. ${
          error instanceof Error ? error.message : "Please try again."
        }`
      );
    } finally {
      // Clear loading state
      setAddingItemId(null);
    }
  };

  // Season handlers
  const toggleSeasonSelection = (season: string) => {
    setSelectedSeasons((prev) =>
      prev.includes(season)
        ? prev.filter((s) => s !== season)
        : [...prev, season]
    );
  };

  const removeSeason = (season: string) => {
    setSelectedSeasons((prev) => prev.filter((s) => s !== season));
  };

  return (
    <div
      className={`min-h-screen ${
        theme === "dark" ? "bg-gray-900" : "bg-white"
      }`}
    >
      {/* Loading Overlay */}
      {isLoadingOutfit && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-[60]">
          <div
            className={`rounded-2xl p-8 shadow-2xl flex flex-col items-center gap-4 ${
              theme === "dark"
                ? "bg-gray-900 border border-gray-700"
                : "bg-white"
            }`}
          >
            <div className="animate-spin rounded-full h-16 w-16 border-b-4 border-purple-600"></div>
            <p
              className={`text-lg font-semibold ${getTextColor(
                theme === "dark"
              )}`}
            >
              Loading Outfit...
            </p>
            <p className={`text-sm ${getSecondaryTextColor(theme === "dark")}`}>
              Please wait while we prepare your canvas
            </p>
          </div>
        </div>
      )}

      {/* Authentication Error */}
      {authError && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-[60]">
          <div
            className={`max-w-md mx-4 p-6 rounded-xl border shadow-2xl ${
              theme === "dark"
                ? "bg-gray-900 border-red-900/30"
                : "bg-red-50 border-red-200"
            }`}
          >
            <div
              className={`w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4 ${
                theme === "dark" ? "bg-red-900/30" : "bg-red-100"
              }`}
            >
              <svg
                className={`w-8 h-8 ${
                  theme === "dark" ? "text-red-400" : "text-red-600"
                }`}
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
            <h3
              className={`text-lg font-semibold mb-2 text-center ${getTextColor(
                theme === "dark"
              )}`}
            >
              Authentication Required
            </h3>
            <p
              className={`text-sm mb-4 text-center ${getSecondaryTextColor(
                theme === "dark"
              )}`}
            >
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

      <div className="flex h-screen overflow-hidden">
        <NavigationSidebar />

        {/* Main Content Area */}
        <div
          className={`flex-1 overflow-y-auto ${
            theme === "dark" ? "bg-gray-800" : "bg-gray-50"
          }`}
        >
          {/* Mobile Menu Toggle - Only visible on mobile */}
          <div
            className={`lg:hidden flex items-center justify-between p-4 border-b sticky top-0 z-30 ${
              theme === "dark"
                ? "bg-gray-900 border-gray-700"
                : "bg-white border-b"
            }`}
          >
            <button
              onClick={() => setIsMobileSidebarOpen(!isMobileSidebarOpen)}
              className={`p-2 rounded-lg transition-colors ${
                theme === "dark" ? "hover:bg-gray-700" : "hover:bg-gray-100"
              }`}
            >
              {isMobileSidebarOpen ? (
                <X
                  size={24}
                  className={`${
                    theme === "dark" ? "text-gray-300" : "text-gray-600"
                  }`}
                />
              ) : (
                <Menu
                  size={24}
                  className={`${
                    theme === "dark" ? "text-gray-300" : "text-gray-600"
                  }`}
                />
              )}
            </button>
            <h1
              className={`text-xl font-semibold ${getTextColor(
                theme === "dark"
              )}`}
            >
              {isEditMode ? "Edit Outfit" : "Add Outfit"}
            </h1>
            <div className="w-10"></div> {/* Spacer for centering */}
          </div>

          {/* Canvas Content */}
          <div className="py-4 sm:py-8">
            <div className="max-w-7xl mx-auto px-4">
              {/* Hero Section - Desktop Only */}
              <div className="text-center mb-6 sm:mb-8 hidden lg:block">
                <div className="inline-flex items-center justify-center w-16 h-16 bg-gradient-to-br from-purple-400 to-blue-500 rounded-full mb-4">
                  <svg
                    className="w-8 h-8 text-white"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M4 16l2.586-2.586a2 2 0 012.828 0L16 20m-2-2l1.586-1.586a2 2 0 012.828 0L20 18m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
                    />
                  </svg>
                </div>
                <h1
                  className={`text-3xl sm:text-4xl font-bold ${getTextColor(
                    theme === "dark"
                  )} mb-2`}
                >
                  {isEditMode ? "Edit Outfit" : "Create Outfit"}
                </h1>
                <p
                  className={`text-lg ${getSecondaryTextColor(
                    theme === "dark"
                  )} max-w-2xl mx-auto`}
                >
                  Mix and match items from your wardrobe to create the perfect
                  outfit
                </p>
              </div>

              <div
                className={`${
                  theme === "dark"
                    ? "bg-gray-900 border-gray-700"
                    : "bg-white border-gray-100"
                } rounded-2xl shadow-2xl border overflow-hidden`}
              >
                {/* Card Header */}
                <div
                  className={`${
                    theme === "dark"
                      ? "bg-gray-800 border-gray-700"
                      : "bg-gradient-to-r from-purple-50 to-blue-50 border-gray-200"
                  } px-4 sm:px-6 py-4 border-b`}
                >
                  <div className="flex items-center space-x-3">
                    <div className="w-8 h-8 sm:w-10 sm:h-10 bg-gradient-to-br from-purple-500 to-blue-600 rounded-lg flex items-center justify-center">
                      <svg
                        className="w-5 h-5 sm:w-6 sm:h-6 text-white"
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M4 16l2.586-2.586a2 2 0 012.828 0L16 20m-2-2l1.586-1.586a2 2 0 012.828 0L20 18m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
                        />
                      </svg>
                    </div>
                    <div>
                      <h2
                        className={`text-lg sm:text-xl font-bold ${getTextColor(
                          theme === "dark"
                        )}`}
                      >
                        {isEditMode ? "Edit Your Outfit" : "Outfit Builder"}
                      </h2>
                      <p
                        className={`text-xs sm:text-sm ${getSecondaryTextColor(
                          theme === "dark"
                        )}`}
                      >
                        Add items, arrange, and save your creation
                      </p>
                    </div>
                  </div>
                </div>

                {/* Card Body */}
                <div className="p-4 sm:p-6">
                  {/* Toolbar - Responsive */}
                  <div className="mb-4 sm:mb-6 flex flex-wrap items-center justify-center gap-2 md:gap-3 px-2">
                    {/* Add from Wardrobe Button */}
                    <button
                      onClick={openItemModal}
                      disabled={!canvasReady}
                      className="px-3 py-2.5 md:px-5 md:py-3 bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700 text-white rounded-lg disabled:opacity-50 disabled:cursor-not-allowed transition-all shadow-md hover:shadow-lg transform hover:scale-105 flex items-center gap-1 md:gap-2 text-sm md:text-base font-semibold"
                    >
                      <svg
                        className="w-4 h-4 md:w-5 md:h-5"
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10"
                        />
                      </svg>
                      <span className="hidden sm:inline">
                        Add from Wardrobe
                      </span>
                      <span className="sm:hidden">Wardrobe</span>
                    </button>

                    {/* Object Controls - Only show when object is selected - Responsive */}
                    {selectedObject && (
                      <>
                        <div
                          className={`flex items-center gap-1 md:gap-2 border-l-2 pl-2 md:pl-3 ${
                            theme === "dark"
                              ? "border-gray-600"
                              : "border-gray-300"
                          }`}
                        >
                          <button
                            onClick={rotateObject}
                            className="p-2 md:p-2.5 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white rounded-lg transition-all shadow-md hover:shadow-lg transform hover:scale-105"
                            title="Rotate 15°"
                          >
                            <RotateCw size={18} className="md:w-5 md:h-5" />
                          </button>
                          <button
                            onClick={() => scaleObject(1.1)}
                            className="px-2 py-2 md:px-3 md:py-2.5 bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-700 hover:to-cyan-700 text-white rounded-lg transition-all shadow-md hover:shadow-lg transform hover:scale-105 text-xs md:text-sm font-semibold"
                            title="Scale Up"
                          >
                            <span className="hidden sm:inline">Scale </span>+
                          </button>
                          <button
                            onClick={() => scaleObject(0.9)}
                            className="px-2 py-2 md:px-3 md:py-2.5 bg-gradient-to-r from-yellow-500 to-amber-600 hover:from-yellow-600 hover:to-amber-700 text-white rounded-lg transition-all shadow-md hover:shadow-lg transform hover:scale-105 text-xs md:text-sm font-semibold"
                            title="Scale Down"
                          >
                            <span className="hidden sm:inline">Scale </span>-
                          </button>
                          <button
                            onClick={deleteSelectedObject}
                            className="p-2 md:p-2.5 bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-700 hover:to-rose-700 text-white rounded-lg transition-all shadow-md hover:shadow-lg transform hover:scale-105"
                            title="Delete Object"
                          >
                            <Trash2 size={18} className="md:w-5 md:h-5" />
                          </button>
                        </div>
                      </>
                    )}

                    {/* Export & Clear - Responsive */}
                    <div
                      className={`flex items-center gap-1 md:gap-2 border-l-2 pl-2 md:pl-3 ${
                        theme === "dark" ? "border-gray-600" : "border-gray-300"
                      }`}
                    >
                      <button
                        onClick={exportCanvasAsJSON}
                        disabled={!canvasReady}
                        className="px-2 py-2 md:px-4 md:py-2.5 bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white rounded-lg disabled:opacity-50 disabled:cursor-not-allowed transition-all shadow-md hover:shadow-lg transform hover:scale-105 flex items-center gap-1 md:gap-2 text-xs md:text-base font-semibold"
                        title="Save outfit to database"
                      >
                        <svg
                          className="w-4 h-4 md:w-5 md:h-5"
                          fill="none"
                          viewBox="0 0 24 24"
                          stroke="currentColor"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M8 7H5a2 2 0 00-2 2v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-3m-1 4l-3 3m0 0l-3-3m3 3V4"
                          />
                        </svg>
                        <span className="hidden sm:inline">Save </span>Outfit
                      </button>
                      <button
                        onClick={clearCanvas}
                        disabled={!canvasReady}
                        className="px-2 py-2 md:px-4 md:py-2.5 bg-gradient-to-r from-gray-600 to-gray-700 hover:from-gray-700 hover:to-gray-800 text-white rounded-lg disabled:opacity-50 disabled:cursor-not-allowed transition-all shadow-md hover:shadow-lg transform hover:scale-105 text-xs md:text-base font-semibold"
                      >
                        <span className="hidden sm:inline">Clear </span>All
                      </button>
                    </div>
                  </div>

                  {/* Canvas Container - Responsive (Flexible sizing based on screen width) */}
                  <div className="flex justify-center mb-4 sm:mb-6 px-2 sm:px-4">
                    <div
                      className={`border-4 rounded-2xl shadow-2xl p-2 ${
                        theme === "dark"
                          ? "border-gray-600 bg-gray-700"
                          : "border-gray-300 bg-gradient-to-br from-gray-50 to-gray-100"
                      }`}
                    >
                      <canvas ref={canvasRef} className="rounded-xl" />
                    </div>
                  </div>

                  {/* Canvas Items Display - UPDATE Mode Only */}
                  {isEditMode && canvasItems.length > 0 && (
                    <div
                      className={`mt-6 p-4 sm:p-6 rounded-xl border-2 ${
                        theme === "dark"
                          ? "bg-blue-900/30 border-blue-800"
                          : "bg-gradient-to-r from-blue-50 to-cyan-50 border-blue-200"
                      }`}
                    >
                      <div className="flex items-center gap-2 mb-4">
                        <svg
                          className="w-5 h-5 text-blue-600"
                          fill="none"
                          viewBox="0 0 24 24"
                          stroke="currentColor"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10"
                          />
                        </svg>
                        <h3
                          className={`text-lg font-bold ${getTextColor(
                            theme === "dark"
                          )}`}
                        >
                          Items in Canvas
                        </h3>
                        <span className="ml-auto bg-blue-600 text-white px-3 py-1 rounded-full text-sm font-semibold">
                          {canvasItems.length}
                        </span>
                      </div>

                      {/* Items Grid */}
                      <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 gap-3">
                        {canvasItems.map((item, idx) => (
                          <div
                            key={idx}
                            className="group cursor-pointer"
                            title={item.name || `Item #${item.index}`}
                          >
                            <div
                              className={`aspect-square rounded-lg overflow-hidden mb-2 relative hover:shadow-lg transition-shadow ${
                                theme === "dark" ? "bg-gray-700" : "bg-gray-100"
                              }`}
                            >
                              {item.src ? (
                                <img
                                  src={item.src}
                                  alt={item.name || `Item ${item.index}`}
                                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
                                  onError={(e) => {
                                    // Fallback for broken images
                                    e.currentTarget.style.display = "none";
                                  }}
                                />
                              ) : null}
                              {/* Hover Overlay */}
                              <div className="absolute inset-0 bg-black opacity-0 group-hover:opacity-10 transition-opacity duration-200"></div>

                              {/* Item Info Badge */}
                              {item.itemId && (
                                <div className="absolute top-1 right-1 bg-blue-600 text-white text-xs font-semibold px-2 py-1 rounded-md opacity-0 group-hover:opacity-100 transition-opacity">
                                  ID: {item.itemId}
                                </div>
                              )}
                            </div>
                            <p
                              className={`text-xs font-medium truncate ${getTextColor(
                                theme === "dark"
                              )}`}
                            >
                              {item.name || `Item #${item.index}`}
                            </p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Item Selection Modal */}
          {showItemModal && (
            <div className="fixed inset-0 z-50 flex items-center justify-center backdrop-blur-sm bg-black bg-opacity-50 p-4">
              <div
                className={`${
                  theme === "dark"
                    ? "bg-gray-900 border-gray-700"
                    : "bg-white border-gray-100"
                } rounded-3xl w-full max-w-4xl max-h-[90vh] flex flex-col shadow-2xl border`}
              >
                {/* Modal Header */}
                <div
                  className={`${
                    theme === "dark"
                      ? "bg-gray-800 border-gray-700"
                      : "bg-gradient-to-r from-green-50 to-emerald-50 border-gray-200"
                  } px-6 py-5 border-b rounded-t-3xl`}
                >
                  <div className="flex justify-between items-center relative">
                    <button
                      onClick={closeItemModal}
                      className={`${
                        theme === "dark"
                          ? "text-gray-400 hover:text-gray-200 hover:bg-gray-700"
                          : "text-gray-500 hover:text-gray-700 hover:bg-gray-100"
                      } p-2 rounded-lg transition-all`}
                    >
                      <X size={24} />
                    </button>
                    <div className="absolute left-1/2 transform -translate-x-1/2 flex items-center gap-3">
                      <div className="w-10 h-10 bg-gradient-to-br from-green-500 to-emerald-600 rounded-lg flex items-center justify-center">
                        <svg
                          className="w-6 h-6 text-white"
                          fill="none"
                          viewBox="0 0 24 24"
                          stroke="currentColor"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10"
                          />
                        </svg>
                      </div>
                      <div>
                        <h3
                          className={`text-xl sm:text-2xl font-bold ${getTextColor(
                            theme === "dark"
                          )}`}
                        >
                          Add from Wardrobe
                        </h3>
                        <p
                          className={`text-xs sm:text-sm ${getSecondaryTextColor(
                            theme === "dark"
                          )}`}
                        >
                          Click any item to add to canvas
                        </p>
                      </div>
                    </div>
                    <div className="w-10"></div>
                  </div>
                </div>

                {/* Search and Filter Bar */}
                <div
                  className={`p-4 sm:p-5 border-b ${
                    theme === "dark"
                      ? "bg-gray-700 border-gray-600"
                      : "bg-gray-50 border-gray-200"
                  }`}
                >
                  {/* Search Bar */}
                  <div className="relative">
                    <Search
                      className={`absolute left-3 top-1/2 transform -translate-y-1/2 ${
                        theme === "dark" ? "text-gray-500" : "text-gray-400"
                      }`}
                      size={20}
                    />
                    <input
                      type="text"
                      placeholder="Search items..."
                      value={itemSearchQuery}
                      onChange={(e) => setItemSearchQuery(e.target.value)}
                      className={`w-full pl-10 pr-4 py-3 border-2 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent transition-all ${
                        theme === "dark"
                          ? "bg-gray-600 border-gray-500 text-white placeholder-gray-300"
                          : "bg-white border-gray-300 text-gray-900 placeholder-gray-500"
                      }`}
                    />
                  </div>
                </div>

                {/* Items Grid */}
                <div className="flex-1 overflow-y-auto p-6">
                  {itemsLoading ? (
                    <div className="flex flex-col items-center justify-center py-16">
                      <div className="relative w-20 h-20 mb-6">
                        <div className="absolute inset-0 border-4 border-green-200 rounded-full"></div>
                        <div className="absolute inset-0 border-4 border-t-transparent border-r-transparent border-green-600 rounded-full animate-spin"></div>
                        <div className="absolute inset-2 bg-gradient-to-br from-green-500 to-emerald-600 rounded-full flex items-center justify-center">
                          <svg
                            className="w-8 h-8 text-white"
                            fill="none"
                            viewBox="0 0 24 24"
                            stroke="currentColor"
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              strokeWidth={2}
                              d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10"
                            />
                          </svg>
                        </div>
                      </div>
                      <p
                        className={`text-lg font-semibold mb-2 ${getTextColor(
                          theme === "dark"
                        )}`}
                      >
                        Loading Items
                      </p>
                      <p
                        className={`text-sm ${getSecondaryTextColor(
                          theme === "dark"
                        )}`}
                      >
                        Fetching your wardrobe...
                      </p>
                    </div>
                  ) : items.length === 0 ? (
                    <div className="flex flex-col items-center justify-center py-16">
                      <div
                        className={`w-24 h-24 rounded-full flex items-center justify-center mb-6 shadow-inner ${
                          theme === "dark"
                            ? "bg-gradient-to-br from-gray-700 to-gray-800"
                            : "bg-gradient-to-br from-gray-100 to-gray-200"
                        }`}
                      >
                        <svg
                          className={`w-12 h-12 ${
                            theme === "dark" ? "text-gray-500" : "text-gray-400"
                          }`}
                          fill="none"
                          viewBox="0 0 24 24"
                          stroke="currentColor"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4"
                          />
                        </svg>
                      </div>
                      <h3
                        className={`text-xl font-bold mb-2 ${getTextColor(
                          theme === "dark"
                        )}`}
                      >
                        No items in wardrobe
                      </h3>
                      <p
                        className={`text-center max-w-sm ${getSecondaryTextColor(
                          theme === "dark"
                        )}`}
                      >
                        Add items to your wardrobe first to use them in outfits
                      </p>
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
                      {items
                        .filter((item) => {
                          if (!itemSearchQuery) return true;
                          return item.categoryName
                            .toLowerCase()
                            .includes(itemSearchQuery.toLowerCase());
                        })
                        .map((item) => {
                          const isAdding = addingItemId === item.id;
                          const isAlreadyAdded = isItemAlreadyOnCanvas(item.id);

                          return (
                            <div
                              key={item.id}
                              onClick={() =>
                                !isAdding &&
                                !isAlreadyAdded &&
                                handleSelectItem(item)
                              }
                              className={`group relative rounded-xl overflow-hidden transition-all border-2 ${
                                isAlreadyAdded
                                  ? theme === "dark"
                                    ? "border-blue-400 bg-blue-900/30 cursor-not-allowed"
                                    : "border-blue-500 bg-blue-50 cursor-not-allowed"
                                  : isAdding
                                  ? theme === "dark"
                                    ? "border-green-400 bg-green-900/30 cursor-wait"
                                    : "border-green-500 bg-green-50 cursor-wait"
                                  : theme === "dark"
                                  ? "border-gray-600 hover:border-green-500 cursor-pointer hover:shadow-xl hover:scale-105 transform"
                                  : "border-gray-200 hover:border-green-500 cursor-pointer hover:shadow-xl hover:scale-105 transform"
                              }`}
                            >
                              {/* Already Added Overlay */}
                              {isAlreadyAdded && (
                                <div className="absolute inset-0 bg-blue-500/20 backdrop-blur-sm z-10 flex items-center justify-center">
                                  <div className="bg-white rounded-full p-4 shadow-xl">
                                    <svg
                                      className="w-8 h-8 text-blue-600"
                                      fill="currentColor"
                                      viewBox="0 0 24 24"
                                    >
                                      <path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41L9 16.17z" />
                                    </svg>
                                  </div>
                                </div>
                              )}
                              {/* Loading Overlay */}
                              {isAdding && (
                                <div className="absolute inset-0 bg-green-500/20 backdrop-blur-sm z-10 flex items-center justify-center">
                                  <div className="bg-white rounded-full p-4 shadow-xl">
                                    <div className="animate-spin rounded-full h-8 w-8 border-4 border-green-600 border-t-transparent"></div>
                                  </div>
                                </div>
                              )}
                              {/* Item Image */}
                              <div
                                className={`aspect-square relative overflow-hidden ${
                                  theme === "dark" ? "bg-gray-800" : "bg-white"
                                }`}
                              >
                                {item.imageUrl ? (
                                  <>
                                    <img
                                      src={item.imageUrl}
                                      alt={item.categoryName}
                                      className="w-full h-full object-contain p-2"
                                      onError={(e) => {
                                        // Fallback if presigned URL expires
                                        e.currentTarget.style.display = "none";
                                      }}
                                    />
                                  </>
                                ) : (
                                  <div
                                    className={`w-full h-full flex items-center justify-center ${
                                      theme === "dark"
                                        ? "bg-gray-700"
                                        : "bg-gray-50"
                                    }`}
                                  >
                                    <div className="text-center">
                                      <svg
                                        className={`w-12 h-12 mx-auto mb-2 ${
                                          theme === "dark"
                                            ? "text-gray-500"
                                            : "text-gray-300"
                                        }`}
                                        fill="none"
                                        viewBox="0 0 24 24"
                                        stroke="currentColor"
                                      >
                                        <path
                                          strokeLinecap="round"
                                          strokeLinejoin="round"
                                          strokeWidth={2}
                                          d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 15.5M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
                                        />
                                      </svg>
                                      <p
                                        className={`text-xs ${
                                          theme === "dark"
                                            ? "text-gray-500"
                                            : "text-gray-400"
                                        }`}
                                      >
                                        No Image
                                      </p>
                                    </div>
                                  </div>
                                )}

                                {/* Hover Overlay with Add Icon */}
                                {!isAdding && (
                                  <div className="absolute inset-0 bg-gradient-to-t from-green-600/90 via-green-500/50 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-center justify-center">
                                    <div className="transform translate-y-4 group-hover:translate-y-0 transition-transform duration-300">
                                      <div className="bg-white rounded-full p-3 shadow-lg">
                                        <svg
                                          className="w-8 h-8 text-green-600"
                                          fill="none"
                                          viewBox="0 0 24 24"
                                          stroke="currentColor"
                                        >
                                          <path
                                            strokeLinecap="round"
                                            strokeLinejoin="round"
                                            strokeWidth={3}
                                            d="M12 4v16m8-8H4"
                                          />
                                        </svg>
                                      </div>
                                      <p className="text-white font-bold text-center mt-2 text-sm">
                                        Click to Add
                                      </p>
                                    </div>
                                  </div>
                                )}
                              </div>{" "}
                              {/* Item Info */}
                              <div
                                className={`p-3 border-t ${
                                  isAlreadyAdded
                                    ? theme === "dark"
                                      ? "bg-blue-900/40 border-blue-700"
                                      : "bg-blue-100 border-blue-200"
                                    : isAdding
                                    ? theme === "dark"
                                      ? "bg-green-900/40 border-green-700"
                                      : "bg-green-100 border-green-200"
                                    : theme === "dark"
                                    ? "bg-gray-700 border-gray-600"
                                    : "bg-gradient-to-r from-gray-50 to-gray-100 border-gray-200"
                                }`}
                              >
                                <p
                                  className={`text-sm font-semibold truncate ${getTextColor(
                                    theme === "dark"
                                  )}`}
                                >
                                  {item.categoryName}
                                </p>
                                <div className="flex items-center gap-1 mt-1">
                                  {isAlreadyAdded ? (
                                    <>
                                      <svg
                                        className={`w-3 h-3 ${
                                          theme === "dark"
                                            ? "text-blue-400"
                                            : "text-blue-600"
                                        }`}
                                        fill="currentColor"
                                        viewBox="0 0 24 24"
                                      >
                                        <path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41L9 16.17z" />
                                      </svg>
                                      <p
                                        className={`text-xs font-medium ${
                                          theme === "dark"
                                            ? "text-blue-300"
                                            : "text-blue-700"
                                        }`}
                                      >
                                        Already on canvas
                                      </p>
                                    </>
                                  ) : isAdding ? (
                                    <>
                                      <div
                                        className={`w-3 h-3 border-2 rounded-full animate-spin ${
                                          theme === "dark"
                                            ? "border-green-500 border-t-transparent"
                                            : "border-green-600 border-t-transparent"
                                        }`}
                                      ></div>
                                      <p
                                        className={`text-xs font-medium ${
                                          theme === "dark"
                                            ? "text-green-400"
                                            : "text-green-700"
                                        }`}
                                      >
                                        Adding to canvas...
                                      </p>
                                    </>
                                  ) : (
                                    <>
                                      <svg
                                        className={`w-3 h-3 ${
                                          theme === "dark"
                                            ? "text-green-400"
                                            : "text-green-600"
                                        }`}
                                        fill="none"
                                        viewBox="0 0 24 24"
                                        stroke="currentColor"
                                      >
                                        <path
                                          strokeLinecap="round"
                                          strokeLinejoin="round"
                                          strokeWidth={2}
                                          d="M5 13l4 4L19 7"
                                        />
                                      </svg>
                                      <p
                                        className={`text-xs font-medium ${getSecondaryTextColor(
                                          theme === "dark"
                                        )}`}
                                      >
                                        Ready to add
                                      </p>
                                    </>
                                  )}
                                </div>
                              </div>
                            </div>
                          );
                        })}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Save Outfit Modal */}
          {showSaveModal && (
            <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
              <div
                className={`${
                  theme === "dark"
                    ? "bg-gray-900 border-gray-700"
                    : "bg-white border-gray-100"
                } rounded-3xl shadow-2xl w-full max-w-md max-h-[90vh] overflow-y-auto border`}
              >
                {/* Modal Header */}
                <div
                  className={`${
                    theme === "dark"
                      ? "bg-gray-800 border-gray-700"
                      : "bg-gradient-to-r from-purple-50 to-pink-50 border-gray-200"
                  } px-6 py-5 border-b flex items-center justify-between sticky top-0 z-10 rounded-t-3xl`}
                >
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-gradient-to-br from-purple-600 to-pink-600 rounded-lg flex items-center justify-center">
                      <svg
                        className="w-6 h-6 text-white"
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M8 7H5a2 2 0 00-2 2v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-3m-1 4l-3 3m0 0l-3-3m3 3V4"
                        />
                      </svg>
                    </div>
                    <h2
                      className={`text-xl sm:text-2xl font-bold ${getTextColor(
                        theme === "dark"
                      )}`}
                    >
                      {isEditMode ? "Update Outfit" : "Save Outfit"}
                    </h2>
                  </div>
                  <button
                    onClick={() => setShowSaveModal(false)}
                    className="p-2 hover:bg-white/50 rounded-lg transition-all"
                    disabled={isSaving}
                  >
                    <X
                      size={24}
                      className={`${
                        theme === "dark" ? "text-gray-400" : "text-gray-600"
                      }`}
                    />
                  </button>
                </div>

                {/* Modal Body */}
                <div className="p-6 space-y-5">
                  {/* Outfit Name */}
                  <div>
                    <label
                      className={`block text-sm font-semibold mb-2 ${getTextColor(
                        theme === "dark"
                      )}`}
                    >
                      Outfit Name (Optional)
                    </label>
                    <input
                      type="text"
                      value={outfitName}
                      onChange={(e) => setOutfitName(e.target.value)}
                      placeholder="e.g., Summer Beach Look"
                      className={`w-full px-4 py-3 border-2 rounded-xl focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all ${
                        theme === "dark"
                          ? "bg-gray-700 border-gray-600 text-white placeholder-gray-300"
                          : "bg-white border-gray-300 text-gray-900 placeholder-gray-500"
                      }`}
                      disabled={isSaving}
                    />
                  </div>

                  {/* Comment */}
                  <div>
                    <label
                      className={`block text-sm font-semibold mb-2 ${getTextColor(
                        theme === "dark"
                      )}`}
                    >
                      Comment (Optional)
                    </label>
                    <textarea
                      value={outfitComment}
                      onChange={(e) => setOutfitComment(e.target.value)}
                      placeholder="Add notes about this outfit..."
                      rows={3}
                      className={`w-full px-4 py-3 border-2 rounded-xl focus:ring-2 focus:ring-purple-500 focus:border-transparent resize-none transition-all ${
                        theme === "dark"
                          ? "bg-gray-700 border-gray-600 text-white placeholder-gray-300"
                          : "bg-white border-gray-300 text-gray-900 placeholder-gray-500"
                      }`}
                      disabled={isSaving}
                    />
                  </div>

                  {/* Toggles */}
                  <div className="space-y-3">
                    {/* Is Public */}
                    <label
                      className={`flex items-center justify-between p-4 rounded-xl cursor-pointer transition-all border-2 ${
                        theme === "dark"
                          ? "bg-gray-700 border-blue-900/50 hover:bg-gray-600"
                          : "bg-gradient-to-r from-blue-50 to-cyan-50 border-blue-200 hover:from-blue-100 hover:to-cyan-100"
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-cyan-600 rounded-lg flex items-center justify-center">
                          <svg
                            className="w-5 h-5 text-white"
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
                        </div>
                        <span
                          className={`font-semibold ${getTextColor(
                            theme === "dark"
                          )}`}
                        >
                          Make Public
                        </span>
                      </div>
                      <input
                        type="checkbox"
                        checked={outfitIsPublic}
                        onChange={(e) => setOutfitIsPublic(e.target.checked)}
                        className="w-6 h-6 text-purple-600 rounded-lg focus:ring-purple-500 cursor-pointer"
                        disabled={isSaving}
                      />
                    </label>

                    {/* Is Favorite */}
                    <label
                      className={`flex items-center justify-between p-4 rounded-xl cursor-pointer transition-all border-2 ${
                        theme === "dark"
                          ? "bg-gray-700 border-pink-900/50 hover:bg-gray-600"
                          : "bg-gradient-to-r from-pink-50 to-rose-50 border-pink-200 hover:from-pink-100 hover:to-rose-100"
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-gradient-to-br from-pink-500 to-rose-600 rounded-lg flex items-center justify-center">
                          <svg
                            className="w-5 h-5 text-white"
                            fill="none"
                            viewBox="0 0 24 24"
                            stroke="currentColor"
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              strokeWidth={2}
                              d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z"
                            />
                          </svg>
                        </div>
                        <span
                          className={`font-semibold ${getTextColor(
                            theme === "dark"
                          )}`}
                        >
                          Add to Favorites
                        </span>
                      </div>
                      <input
                        type="checkbox"
                        checked={outfitIsFavorite}
                        onChange={(e) => setOutfitIsFavorite(e.target.checked)}
                        className="w-6 h-6 text-red-600 rounded-lg focus:ring-red-500 cursor-pointer"
                        disabled={isSaving}
                      />
                    </label>
                  </div>

                  {/* Season Selection - Multi-Select */}
                  <div>
                    <label
                      className={`block text-sm font-semibold mb-2 ${getTextColor(
                        theme === "dark"
                      )}`}
                    >
                      Seasons (Optional)
                    </label>

                    {/* Selected Seasons Tags */}
                    {selectedSeasons.length > 0 && (
                      <div className="flex flex-wrap gap-2 mb-3">
                        {selectedSeasons.map((season) => (
                          <span
                            key={season}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-gradient-to-r from-green-100 to-emerald-100 text-green-800 text-sm font-semibold rounded-full border-2 border-green-200"
                          >
                            {season}
                            <button
                              onClick={() => removeSeason(season)}
                              className="hover:bg-green-200 rounded-full p-0.5 transition-colors"
                              disabled={isSaving}
                            >
                              <X size={14} />
                            </button>
                          </span>
                        ))}
                      </div>
                    )}

                    <div className="relative">
                      <button
                        onClick={() =>
                          setSeasonDropdownOpen(!seasonDropdownOpen)
                        }
                        disabled={isSaving}
                        className={`w-full px-4 py-3 text-left border-2 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500 flex justify-between items-center transition-all disabled:opacity-50 ${
                          theme === "dark"
                            ? "bg-gray-700 border-gray-600 hover:border-gray-500"
                            : "bg-white border-gray-300 hover:border-gray-400"
                        }`}
                      >
                        <span
                          className={`font-medium ${getTextColor(
                            theme === "dark"
                          )}`}
                        >
                          {selectedSeasons.length > 0
                            ? `${selectedSeasons.length} season(s) selected`
                            : "Select seasons"}
                        </span>
                        <svg
                          className={`w-5 h-5 transition-transform ${
                            seasonDropdownOpen ? "rotate-180" : ""
                          } ${
                            theme === "dark" ? "text-gray-500" : "text-gray-400"
                          }`}
                          fill="none"
                          viewBox="0 0 24 24"
                          stroke="currentColor"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M19 9l-7 7-7-7"
                          />
                        </svg>
                      </button>

                      {/* Season Dropdown Menu */}
                      {seasonDropdownOpen && (
                        <div
                          className={`absolute z-10 w-full mt-2 border-2 rounded-xl shadow-2xl max-h-64 overflow-auto ${
                            theme === "dark"
                              ? "bg-gray-700 border-gray-600"
                              : "bg-white border-gray-300"
                          }`}
                        >
                          {SEASON_DATA.map((season) => (
                            <button
                              key={season}
                              onClick={() => toggleSeasonSelection(season)}
                              className={`w-full px-4 py-3 text-left transition-all flex items-center justify-between border-b last:border-b-0 ${
                                selectedSeasons.includes(season)
                                  ? theme === "dark"
                                    ? "bg-gradient-to-r from-green-900/40 to-emerald-900/40 text-green-300 font-semibold border-green-700"
                                    : "bg-gradient-to-r from-green-50 to-emerald-50 text-green-700 font-semibold border-gray-100"
                                  : theme === "dark"
                                  ? "hover:bg-gray-600 text-gray-100 border-gray-600"
                                  : "hover:bg-gray-50 text-gray-700 border-gray-100"
                              }`}
                            >
                              <span>{season}</span>
                              {selectedSeasons.includes(season) && (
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
                                    d="M5 13l4 4L19 7"
                                  />
                                </svg>
                              )}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {/* Modal Footer */}
                <div className="p-6 border-t bg-gray-800 border-gray-700 rounded-b-3xl space-y-3">
                  {/* Delete Button - Only show in Edit Mode */}
                  {isEditMode && (
                    <button
                      onClick={() => setShowDeleteConfirm(true)}
                      disabled={isSaving || isDeleting}
                      className="w-full py-3.5 text-lg font-bold bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-700 hover:to-rose-700 text-white rounded-xl transition-all disabled:from-gray-400 disabled:to-gray-500 disabled:cursor-not-allowed shadow-lg hover:shadow-xl transform hover:scale-[1.02] active:scale-[0.98] flex items-center justify-center gap-2"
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
                      Delete Outfit
                    </button>
                  )}

                  <button
                    onClick={saveOutfitToDatabase}
                    disabled={isSaving || isDeleting}
                    className="w-full py-3.5 text-lg font-bold bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white rounded-xl transition-all disabled:from-gray-400 disabled:to-gray-500 disabled:cursor-not-allowed shadow-lg hover:shadow-xl transform hover:scale-[1.02] active:scale-[0.98] flex items-center justify-center gap-2"
                  >
                    {isSaving ? (
                      <>
                        <svg
                          className="animate-spin h-5 w-5"
                          xmlns="http://www.w3.org/2000/svg"
                          fill="none"
                          viewBox="0 0 24 24"
                        >
                          <circle
                            className="opacity-25"
                            cx="12"
                            cy="12"
                            r="10"
                            stroke="currentColor"
                            strokeWidth="4"
                          ></circle>
                          <path
                            className="opacity-75"
                            fill="currentColor"
                            d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                          ></path>
                        </svg>
                        {isEditMode ? "Updating..." : "Saving..."}
                      </>
                    ) : (
                      <>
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
                            d="M5 13l4 4L19 7"
                          />
                        </svg>
                        {isEditMode ? "Update Outfit" : "Save Outfit"}
                      </>
                    )}
                  </button>
                  <button
                    onClick={() => setShowSaveModal(false)}
                    disabled={isSaving || isDeleting}
                    className={`w-full py-3 text-lg font-semibold rounded-xl transition-all border-2 disabled:opacity-50 disabled:cursor-not-allowed transform hover:scale-[1.01] active:scale-[0.99] ${
                      theme === "dark"
                        ? "bg-gray-700 text-gray-100 border-gray-600 hover:bg-gray-600 active:bg-gray-800"
                        : "bg-white text-gray-700 border-gray-300 hover:bg-gray-50 active:bg-gray-100"
                    }`}
                  >
                    Cancel
                  </button>
                </div>

                {/* Delete Confirmation Dialog */}
                {showDeleteConfirm && (
                  <div className="absolute inset-0 backdrop-blur-sm bg-black/30 flex items-center justify-center z-10 rounded-3xl">
                    <div
                      className={`rounded-3xl p-6 max-w-md mx-4 shadow-2xl border ${
                        theme === "dark"
                          ? "bg-gray-900 border-gray-700"
                          : "bg-white border-gray-100"
                      }`}
                    >
                      <div className="flex items-center gap-3 mb-4">
                        <div
                          className={`w-14 h-14 rounded-full flex items-center justify-center ${
                            theme === "dark"
                              ? "bg-red-900/30"
                              : "bg-gradient-to-br from-red-100 to-rose-100"
                          }`}
                        >
                          <svg
                            className={`w-7 h-7 ${
                              theme === "dark" ? "text-red-400" : "text-red-600"
                            }`}
                            fill="none"
                            viewBox="0 0 24 24"
                            stroke="currentColor"
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              strokeWidth={2}
                              d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
                            />
                          </svg>
                        </div>
                        <div>
                          <h3
                            className={`text-lg font-semibold ${getTextColor(
                              theme === "dark"
                            )}`}
                          >
                            Delete Outfit
                          </h3>
                          <p
                            className={`text-sm ${getSecondaryTextColor(
                              theme === "dark"
                            )}`}
                          >
                            This action cannot be undone
                          </p>
                        </div>
                      </div>

                      <p
                        className={`mb-6 ${getSecondaryTextColor(
                          theme === "dark"
                        )}`}
                      >
                        Are you sure you want to delete this outfit? The outfit
                        image and all associated data (seasons) will be
                        permanently removed from both the database and cloud
                        storage.
                      </p>

                      <div className="flex items-center justify-end gap-3">
                        <button
                          onClick={() => setShowDeleteConfirm(false)}
                          disabled={isDeleting}
                          className={`px-5 py-2.5 rounded-xl transition-all disabled:opacity-50 font-semibold border-2 ${
                            theme === "dark"
                              ? "text-gray-300 hover:bg-gray-700 border-gray-600"
                              : "text-gray-700 hover:bg-gray-100 border-gray-300"
                          }`}
                        >
                          Cancel
                        </button>
                        <button
                          onClick={handleDeleteOutfit}
                          disabled={isDeleting}
                          className="px-5 py-2.5 bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-700 hover:to-rose-700 text-white rounded-xl transition-all disabled:from-gray-400 disabled:to-gray-500 disabled:cursor-not-allowed flex items-center gap-2 font-semibold shadow-lg hover:shadow-xl transform hover:scale-105 active:scale-95"
                        >
                          {isDeleting ? (
                            <>
                              <svg
                                className="animate-spin h-4 w-4"
                                xmlns="http://www.w3.org/2000/svg"
                                fill="none"
                                viewBox="0 0 24 24"
                              >
                                <circle
                                  className="opacity-25"
                                  cx="12"
                                  cy="12"
                                  r="10"
                                  stroke="currentColor"
                                  strokeWidth="4"
                                ></circle>
                                <path
                                  className="opacity-75"
                                  fill="currentColor"
                                  d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                                ></path>
                              </svg>
                              Deleting...
                            </>
                          ) : (
                            "Delete Outfit"
                          )}
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default OutfitPage;
