"use client";

import React, { useState, useEffect } from "react";
import { X, Plus, Edit, Trash2, Upload, ExternalLink } from "lucide-react";
import {
    adminGetOutfitDetail,
    adminAddItem,
    adminUpdateItem,
    adminDeleteItem,
} from "@/app/lib/api/publicCollection";
import { PublicItemResponse } from "@/app/types/publicCollection";
import itemData from "@/../public/item.json";

const COLOR_DATA = itemData.colors.map((c) => c.name);

interface AdminItemsModalProps {
    isOpen: boolean;
    onClose: () => void;
    outfitId: number | null;
    token: string;
}

export const AdminItemsModal: React.FC<AdminItemsModalProps> = ({
    isOpen,
    onClose,
    outfitId,
    token,
}) => {
    const [items, setItems] = useState<PublicItemResponse[]>([]);
    const [loading, setLoading] = useState(false);
    const [showItemForm, setShowItemForm] = useState(false);
    const [editingItem, setEditingItem] = useState<PublicItemResponse | null>(null);

    useEffect(() => {
        if (isOpen && outfitId) {
            loadItems();
        }
    }, [isOpen, outfitId]);

    const loadItems = async () => {
        if (!outfitId) return;

        setLoading(true);
        try {
            const detail = await adminGetOutfitDetail(outfitId, token);
            setItems(detail.items || []);
        } catch (error) {
            console.error("Failed to load items:", error);
        } finally {
            setLoading(false);
        }
    };

    const handleAddItem = () => {
        setEditingItem(null);
        setShowItemForm(true);
    };

    const handleEditItem = (item: PublicItemResponse) => {
        setEditingItem(item);
        setShowItemForm(true);
    };

    const handleDeleteItem = async (itemId: number) => {
        if (!confirm("Are you sure you want to delete this item?")) return;

        try {
            await adminDeleteItem(itemId, token);
            await loadItems();
        } catch (error) {
            alert(error instanceof Error ? error.message : "Failed to delete item");
        }
    };

    const handleItemSaved = () => {
        setShowItemForm(false);
        setEditingItem(null);
        loadItems();
    };

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-base-100 rounded-3xl max-w-4xl w-full max-h-[90vh] overflow-hidden shadow-2xl border border-base-300">
                {/* Header */}
                <div className="sticky top-0 bg-base-100 border-b border-base-300 px-6 py-4 flex items-center justify-between z-10">
                    <h2 className="text-2xl font-bold text-base-content">Manage Items</h2>
                    <div className="flex gap-2">
                        <button
                            onClick={handleAddItem}
                            className="btn btn-accent btn-sm gap-2"
                        >
                            <Plus className="w-4 h-4" />
                            Add Item
                        </button>
                        <button onClick={onClose} className="btn btn-ghost btn-circle btn-sm">
                            <X className="w-5 h-5" />
                        </button>
                    </div>
                </div>

                {/* Content */}
                <div className="p-6 overflow-y-auto max-h-[calc(90vh-180px)]">
                    {loading ? (
                        <div className="flex justify-center items-center h-64">
                            <span className="loading loading-spinner loading-lg text-accent"></span>
                        </div>
                    ) : items.length === 0 ? (
                        <div className="text-center py-12">
                            <p className="text-base-content/60 mb-4">No items in this outfit yet</p>
                            <button onClick={handleAddItem} className="btn btn-accent gap-2">
                                <Plus className="w-5 h-5" />
                                Add First Item
                            </button>
                        </div>
                    ) : (
                        <div className="space-y-4">
                            {items.map((item) => (
                                <div
                                    key={item.id}
                                    className="bg-base-200 rounded-2xl p-4 border border-base-300 hover:border-accent transition-colors"
                                >
                                    <div className="flex gap-4">
                                        {/* Image */}
                                        <div className="flex-shrink-0">
                                            <img
                                                src={item.imageUrl}
                                                alt={item.name}
                                                className="w-32 h-32 object-cover rounded-xl"
                                            />
                                        </div>

                                        {/* Info */}
                                        <div className="flex-1">
                                            <h4 className="text-lg font-semibold text-base-content mb-2">
                                                {item.name}
                                            </h4>

                                            {item.color && (
                                                <p className="text-sm text-base-content/60 mb-1">
                                                    <span className="font-medium">Color:</span> {item.color}
                                                </p>
                                            )}

                                            {item.buyLink && (
                                                <a
                                                    href={item.buyLink}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    className="inline-flex items-center gap-1 text-sm text-accent hover:underline mb-2"
                                                >
                                                    <ExternalLink className="w-4 h-4" />
                                                    Buy Link
                                                </a>
                                            )}

                                            <p className="text-xs text-base-content/40 mt-2">
                                                Display Order: {item.displayOrder}
                                            </p>
                                        </div>

                                        {/* Actions */}
                                        <div className="flex flex-col gap-2">
                                            <button
                                                onClick={() => handleEditItem(item)}
                                                className="btn btn-sm btn-ghost btn-square"
                                            >
                                                <Edit className="w-4 h-4" />
                                            </button>
                                            <button
                                                onClick={() => handleDeleteItem(item.id)}
                                                className="btn btn-sm btn-ghost btn-square text-error"
                                            >
                                                <Trash2 className="w-4 h-4" />
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </div>

            {/* Item Form Modal */}
            {showItemForm && (
                <ItemFormModal
                    isOpen={showItemForm}
                    onClose={() => {
                        setShowItemForm(false);
                        setEditingItem(null);
                    }}
                    item={editingItem}
                    outfitId={outfitId!}
                    token={token}
                    onSaved={handleItemSaved}
                />
            )}
        </div>
    );
};

// Item Form Modal Component
interface ItemFormModalProps {
    isOpen: boolean;
    onClose: () => void;
    item: PublicItemResponse | null;
    outfitId: number;
    token: string;
    onSaved: () => void;
}

const ItemFormModal: React.FC<ItemFormModalProps> = ({
    isOpen,
    onClose,
    item,
    outfitId,
    token,
    onSaved,
}) => {
    const [name, setName] = useState("");
    const [buyLink, setBuyLink] = useState("");
    const [color, setColor] = useState("");
    const [displayOrder, setDisplayOrder] = useState(0);
    const [imageFile, setImageFile] = useState<File | null>(null);
    const [imagePreview, setImagePreview] = useState<string | null>(null);
    const [isSaving, setIsSaving] = useState(false);
    const [colorDropdownOpen, setColorDropdownOpen] = useState(false);

    const [isSegmenting, setIsSegmenting] = useState(false);
    const [segmentError, setSegmentError] = useState<string | null>(null);

    useEffect(() => {
        if (item) {
            setName(item.name);
            setBuyLink(item.buyLink || "");
            setColor(item.color || "");
            setDisplayOrder(item.displayOrder);
            setImagePreview(item.imageUrl);
        } else {
            resetForm();
        }
    }, [item]);

    const resetForm = () => {
        setName("");
        setBuyLink("");
        setColor("");
        setDisplayOrder(0);
        setImageFile(null);
        setImagePreview(null);
    };

    const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            setImageFile(file);
            const reader = new FileReader();
            reader.onloadend = () => {
                setImagePreview(reader.result as string);
            };
            reader.readAsDataURL(file);
        }
    };

    const handleAISegment = async () => {
        if (!imageFile) {
            alert("Please select an image first");
            return;
        }

        setIsSegmenting(true);
        setSegmentError(null);

        try {
            // Create FormData with the image
            const formData = new FormData();
            formData.append("imageFile", imageFile);

            // Call the remove background API
            const response = await fetch(
                `${process.env.NEXT_PUBLIC_BACKEND_URL || 'https://nocatch.duckdns.org'}/api/Item/remove-background`,
                {
                    method: "POST",
                    headers: {
                        Authorization: `Bearer ${token}`,
                    },
                    body: formData,
                }
            );

            if (!response.ok) {
                throw new Error("Failed to remove background");
            }

            const data = await response.json();

            if (data.success && data.data?.imageBase64) {
                // Convert base64 to blob and create new file
                const base64Data = data.data.imageBase64;
                const dataUrl = `data:image/png;base64,${base64Data}`;

                // Update preview
                setImagePreview(dataUrl);

                // Convert to blob and create new File
                const blob = await fetch(dataUrl).then(r => r.blob());
                const newFile = new File([blob], imageFile.name.replace(/\.[^/.]+$/, "") + "_segmented.png", {
                    type: "image/png",
                });

                setImageFile(newFile);
                alert("Background removed successfully!");
            } else {
                throw new Error("No segmented image returned");
            }
        } catch (error) {
            console.error("AI Segment error:", error);
            setSegmentError(error instanceof Error ? error.message : "Failed to segment image");
            alert("Failed to remove background. Please try again.");
        } finally {
            setIsSegmenting(false);
        }
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();

        if (!name.trim()) {
            alert("Please enter item name");
            return;
        }

        if (!item && !imageFile) {
            alert("Please select an image");
            return;
        }

        setIsSaving(true);

        try {
            if (item) {
                // Update existing item
                await adminUpdateItem(
                    item.id,
                    {
                        name,
                        buyLink: buyLink || undefined,
                        color: color || undefined,
                        displayOrder,
                        imageFile: imageFile || undefined,
                    },
                    token
                );
            } else {
                // Create new item
                await adminAddItem(
                    outfitId,
                    {
                        name,
                        imageFile: imageFile!,
                        buyLink: buyLink || undefined,
                        color: color || undefined,
                        displayOrder,
                    },
                    token
                );
            }

            onSaved();
        } catch (error) {
            alert(error instanceof Error ? error.message : "Failed to save item");
        } finally {
            setIsSaving(false);
        }
    };

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 z-[60] overflow-y-auto bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-base-100 rounded-3xl max-w-2xl w-full max-h-[90vh] overflow-hidden shadow-2xl border border-base-300">
                {/* Header */}
                <div className="sticky top-0 bg-base-100 border-b border-base-300 px-6 py-4 flex items-center justify-between z-10">
                    <h2 className="text-2xl font-bold text-base-content">
                        {item ? "Edit Item" : "Add New Item"}
                    </h2>
                    <button onClick={onClose} className="btn btn-ghost btn-circle btn-sm">
                        <X className="w-5 h-5" />
                    </button>
                </div>

                {/* Form */}
                <form onSubmit={handleSubmit} className="p-6 overflow-y-auto max-h-[calc(90vh-180px)]">
                    {/* Image Upload */}
                    <div className="form-control mb-6">
                        <label className="label">
                            <span className="label-text font-semibold">Item Image *</span>
                        </label>
                        <div className="relative">
                            <input
                                type="file"
                                accept="image/*"
                                onChange={handleImageChange}
                                className="hidden"
                                id="item-image"
                            />
                            <label
                                htmlFor="item-image"
                                className="btn btn-outline w-full h-48 flex flex-col items-center justify-center gap-2 cursor-pointer hover:border-accent"
                            >
                                {imagePreview ? (
                                    <img
                                        src={imagePreview}
                                        alt="Preview"
                                        className="w-full h-full object-contain"
                                    />
                                ) : (
                                    <>
                                        <Upload className="w-8 h-8" />
                                        <span>Click to upload image</span>
                                    </>
                                )}
                            </label>
                        </div>
                        {imageFile && (
                            <div className="mt-3">
                                <button
                                    type="button"
                                    onClick={handleAISegment}
                                    disabled={isSegmenting}
                                    className="btn btn-sm btn-accent gap-2 w-full"
                                >
                                    {isSegmenting ? (
                                        <>
                                            <span className="loading loading-spinner loading-xs"></span>
                                            Removing Background...
                                        </>
                                    ) : (
                                        <>
                                            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                                            </svg>
                                            AI Segment (Remove Background)
                                        </>
                                    )}
                                </button>
                                {segmentError && (
                                    <p className="text-error text-xs mt-1">{segmentError}</p>
                                )}
                            </div>
                        )}
                    </div>

                    {/* Name */}
                    <div className="form-control mb-4">
                        <label className="label">
                            <span className="label-text font-semibold">Name *</span>
                        </label>
                        <input
                            type="text"
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            className="input input-bordered"
                            placeholder="e.g., White Cotton T-Shirt"
                            required
                        />
                    </div>

                    {/* Buy Link */}
                    <div className="form-control mb-4">
                        <label className="label">
                            <span className="label-text font-semibold">Buy Link (Optional)</span>
                        </label>
                        <input
                            type="url"
                            value={buyLink}
                            onChange={(e) => setBuyLink(e.target.value)}
                            className="input input-bordered"
                            placeholder="https://example.com/product"
                        />
                    </div>

                    {/* Color */}
                    <div className="form-control mb-4">
                        <label className="label">
                            <span className="label-text font-semibold">Color (Optional)</span>
                        </label>
                        <div className="relative">
                            <button
                                type="button"
                                onClick={() => setColorDropdownOpen(!colorDropdownOpen)}
                                className="w-full px-4 py-3 text-left border-2 rounded-xl focus:outline-none focus:ring-2 focus:ring-accent flex justify-between items-center transition-all bg-base-100 border-base-300 hover:border-base-content/30"
                            >
                                <span>{color || "Select a color"}</span>
                                <svg
                                    className={`w-5 h-5 transition-transform ${colorDropdownOpen ? "rotate-180" : ""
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

                            {colorDropdownOpen && (
                                <div className="absolute z-50 w-full mt-2 bg-base-100 border-2 border-base-300 rounded-xl shadow-2xl overflow-hidden">
                                    <div className="max-h-64 overflow-y-auto">
                                        <button
                                            type="button"
                                            onClick={() => {
                                                setColor("");
                                                setColorDropdownOpen(false);
                                            }}
                                            className="w-full px-4 py-3 text-left hover:bg-base-200 border-b border-base-300"
                                        >
                                            <span className="text-base-content/60">No color</span>
                                        </button>
                                        {COLOR_DATA.map((c) => (
                                            <button
                                                key={c}
                                                type="button"
                                                onClick={() => {
                                                    setColor(c);
                                                    setColorDropdownOpen(false);
                                                }}
                                                className={`w-full px-4 py-3 text-left transition-all border-b border-base-300 last:border-b-0 ${color === c
                                                    ? "bg-accent/20 text-accent-content font-semibold"
                                                    : "hover:bg-base-200"
                                                    }`}
                                            >
                                                {c}
                                            </button>
                                        ))}
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Display Order */}
                    <div className="form-control mb-6">
                        <label className="label">
                            <span className="label-text font-semibold">Display Order</span>
                        </label>
                        <input
                            type="number"
                            value={displayOrder}
                            onChange={(e) => setDisplayOrder(parseInt(e.target.value))}
                            className="input input-bordered"
                            min="0"
                        />
                        <label className="label">
                            <span className="label-text-alt">Lower numbers appear first</span>
                        </label>
                    </div>

                    {/* Actions */}
                    <div className="flex gap-3">
                        <button
                            type="button"
                            onClick={onClose}
                            className="btn btn-ghost flex-1"
                            disabled={isSaving}
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            className="btn btn-accent flex-1"
                            disabled={isSaving}
                        >
                            {isSaving ? (
                                <>
                                    <span className="loading loading-spinner loading-sm"></span>
                                    Saving...
                                </>
                            ) : item ? (
                                "Update Item"
                            ) : (
                                "Add Item"
                            )}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};