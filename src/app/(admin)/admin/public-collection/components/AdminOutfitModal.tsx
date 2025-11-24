"use client";

import React, { useState, useEffect } from "react";
import { X, Upload, Image as ImageIcon,  Sparkles } from "lucide-react";
import {
    adminCreateOutfit,
    adminUpdateOutfit,
    adminGetOutfitDetail,
} from "@/app/lib/api/publicCollection";
import { PublicOutfitResponse } from "@/app/types/publicCollection";
import itemData from "@/../public/item.json";

const SEASON_DATA = itemData.seasons;

interface AdminOutfitModalProps {
    isOpen: boolean;
    onClose: () => void;
    outfit: PublicOutfitResponse | null;
    onSaved: () => void;
    token: string;
}

export const AdminOutfitModal: React.FC<AdminOutfitModalProps> = ({
    isOpen,
    onClose,
    outfit,
    onSaved,
    token,
}) => {
    const [name, setName] = useState("");
    const [description, setDescription] = useState("");
    const [isActive, setIsActive] = useState(true);
    const [displayOrder, setDisplayOrder] = useState(0);
    const [selectedSeasons, setSelectedSeasons] = useState<string[]>([]);
    const [seasonDropdownOpen, setSeasonDropdownOpen] = useState(false);
    const [imageFile, setImageFile] = useState<File | null>(null);
    const [imagePreview, setImagePreview] = useState<string | null>(null);
    const [isSaving, setIsSaving] = useState(false);

    // ✅ NEW: Image source mode
    const [imageMode, setImageMode] = useState<"upload" | "tryon">("upload");

    // ✅ NEW: Try-on states
    const [modelImageFile, setModelImageFile] = useState<File | null>(null);
    const [modelImagePreview, setModelImagePreview] = useState<string | null>(null);
    const [isTryingOn, setIsTryingOn] = useState(false);
    const [tryonResult, setTryonResult] = useState<string | null>(null);
    const [outfitItems, setOutfitItems] = useState<any[]>([]);
    useEffect(() => {
        if (outfit) {
            setName(outfit.name);
            setDescription(outfit.description || "");
            setIsActive(outfit.isActive);
            setDisplayOrder(outfit.displayOrder);
            setSelectedSeasons(outfit.seasons || []);
            setImagePreview(outfit.imageUrl);
            loadOutfitItems(outfit.id);
        } else {
            resetForm();
        }
    }, [outfit]);

    const loadOutfitItems = async (outfitId: number) => {
        try {
            const detail = await adminGetOutfitDetail(outfitId, token);
            setOutfitItems(detail.items || []);
        } catch (error) {
            console.error("Failed to load items:", error);
        }
    };

    const resetForm = () => {
        setName("");
        setDescription("");
        setIsActive(true);
        setDisplayOrder(0);
        setSelectedSeasons([]);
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

    const handleModelImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            setModelImageFile(file);
            const reader = new FileReader();
            reader.onloadend = () => {
                setModelImagePreview(reader.result as string);
            };
            reader.readAsDataURL(file);
        }
    };

    const handleAITryOn = async () => {
        if (!modelImageFile) {
            alert("Please upload a model image first");
            return;
        }

        if (outfitItems.length < 2) {
            alert("Need at least 2 items for AI Try-On");
            return;
        }

        setIsTryingOn(true);

        try {
            const formData = new FormData();
            formData.append("personImageFile", modelImageFile);

            // Add all item images
            for (const item of outfitItems) {
                // Download item image and append
                const itemBlob = await fetch(item.imageUrl).then(r => r.blob());
                formData.append("garmentImageFiles", itemBlob, `item-${item.id}.png`);
            }

            const response = await fetch(
                `${process.env.NEXT_PUBLIC_BACKEND_URL || 'https://nocatch.duckdns.org'}/api/Workshop/multiTryOn`,
                {
                    method: "POST",
                    headers: {
                        Authorization: `Bearer ${token}`,
                    },
                    body: formData,
                }
            );

            if (!response.ok) {
                throw new Error("AI Try-On failed");
            }

            const data = await response.json();

            if (data.success && data.data?.imageBase64) {
                const resultUrl = `data:image/png;base64,${data.data.imageBase64}`;
                setTryonResult(resultUrl);
            } else {
                throw new Error("No try-on result returned");
            }
        } catch (error) {
            console.error("Try-on error:", error);
            alert("AI Try-On failed. Please try again.");
        } finally {
            setIsTryingOn(false);
        }
    };

    // ✅ NEW: Use try-on result as outfit image
    const handleUseTryOnResult = async () => {
        if (!tryonResult) return;

        try {
            // Convert base64 to blob and create file
            const blob = await fetch(tryonResult).then(r => r.blob());
            const file = new File([blob], "tryon-result.png", { type: "image/png" });

            setImageFile(file);
            setImagePreview(tryonResult);
            setImageMode("upload"); // Switch back to upload mode
            setTryonResult(null);
            setModelImageFile(null);
            setModelImagePreview(null);

            alert("Try-on result set as outfit image!");
        } catch (error) {
            console.error("Failed to use try-on result:", error);
            alert("Failed to use try-on result");
        }
    };

    const toggleSeason = (season: string) => {
        setSelectedSeasons((prev) =>
            prev.includes(season)
                ? prev.filter((s) => s !== season)
                : [...prev, season]
        );
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();

        if (!name.trim()) {
            alert("Please enter outfit name");
            return;
        }

        if (!outfit && !imageFile) {
            const confirmCreate = confirm("Create outfit without an image? You can add one later.");
            if (!confirmCreate) return;
        }

        setIsSaving(true);

        try {
            if (outfit) {
                // Update existing outfit
                await adminUpdateOutfit(
                    outfit.id,
                    {
                        name,
                        description,
                        isActive,
                        displayOrder,
                        seasons: selectedSeasons,
                        imageFile: imageFile || undefined,
                    },
                    token
                );
            } else {
                // Create new outfit
                await adminCreateOutfit(
                    {
                        name,
                        description,
                        imageFile: imageFile!,
                        isActive,
                        displayOrder,
                        seasons: selectedSeasons,
                    },
                    token
                );
            }

            onSaved();
        } catch (error) {
            alert(error instanceof Error ? error.message : "Failed to save outfit");
        } finally {
            setIsSaving(false);
        }
    };

    if (!isOpen) return null;

    const canUseAITryOn = outfitItems.length >= 2;
    return (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-base-100 rounded-3xl max-w-2xl w-full max-h-[90vh] overflow-hidden shadow-2xl border border-base-300">
                {/* Header */}
                <div className="sticky top-0 bg-base-100 border-b border-base-300 px-6 py-4 flex items-center justify-between z-10">
                    <h2 className="text-2xl font-bold text-base-content">
                        {outfit ? "Edit Outfit" : "Create New Outfit"}
                    </h2>
                    <button onClick={onClose} className="btn btn-ghost btn-circle">
                        <X className="w-6 h-6" />
                    </button>
                </div>

                {/* Form */}
                <form onSubmit={handleSubmit} className="p-6 overflow-y-auto max-h-[calc(90vh-180px)]">
                    {/* ✅ NEW: Image Mode Selector (only show when editing with items) */}
                    {outfit && canUseAITryOn && (
                        <div className="form-control mb-4">
                            <label className="label">
                                <span className="label-text font-semibold">Image Source</span>
                            </label>
                            <div className="flex gap-2">
                                <button
                                    type="button"
                                    onClick={() => setImageMode("upload")}
                                    className={`btn flex-1 ${imageMode === "upload" ? "btn-accent" : "btn-outline"}`}
                                >
                                    <Upload className="w-4 h-4" />
                                    Upload Image
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setImageMode("tryon")}
                                    className={`btn flex-1 ${imageMode === "tryon" ? "btn-accent" : "btn-outline"}`}
                                >
                                    <Sparkles className="w-4 h-4" />
                                    AI Try-On
                                </button>
                            </div>
                        </div>
                    )}

                    {/* Upload Mode */}
                    {imageMode === "upload" && (
                        <div className="form-control mb-6">
                            <label className="label">
                                <span className="label-text font-semibold">
                                    Outfit Image {!outfit && "(Optional)"}
                                </span>
                            </label>
                            <div className="relative">
                                <input
                                    type="file"
                                    accept="image/*"
                                    onChange={handleImageChange}
                                    className="hidden"
                                    id="outfit-image"
                                />
                                <label
                                    htmlFor="outfit-image"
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
                        </div>
                    )}

                    {/* ✅ NEW: AI Try-On Mode */}
                    {imageMode === "tryon" && (
                        <div className="space-y-4 mb-6">
                            <div className="alert alert-info">
                                <Sparkles className="w-5 h-5" />
                                <span className="text-sm">
                                    Upload a model photo to generate outfit image with AI Try-On
                                </span>
                            </div>

                            {/* Model Image Upload */}
                            <div className="form-control">
                                <label className="label">
                                    <span className="label-text font-semibold">Model Image</span>
                                </label>
                                <input
                                    type="file"
                                    accept="image/*"
                                    onChange={handleModelImageChange}
                                    className="hidden"
                                    id="model-image"
                                />
                                <label
                                    htmlFor="model-image"
                                    className="btn btn-outline w-full h-48 flex flex-col items-center justify-center gap-2 cursor-pointer hover:border-accent"
                                >
                                    {modelImagePreview ? (
                                        <img
                                            src={modelImagePreview}
                                            alt="Model"
                                            className="w-full h-full object-contain"
                                        />
                                    ) : (
                                        <>
                                            <Upload className="w-8 h-8" />
                                            <span>Upload model photo</span>
                                        </>
                                    )}
                                </label>
                            </div>

                            {/* Generate Button */}
                            <button
                                type="button"
                                onClick={handleAITryOn}
                                disabled={!modelImageFile || isTryingOn}
                                className="btn btn-accent w-full gap-2"
                            >
                                {isTryingOn ? (
                                    <>
                                        <span className="loading loading-spinner loading-sm"></span>
                                        Generating Try-On...
                                    </>
                                ) : (
                                    <>
                                        <Sparkles className="w-5 h-5" />
                                        Generate AI Try-On
                                    </>
                                )}
                            </button>

                            {/* Try-On Result */}
                            {tryonResult && (
                                <div className="border-2 border-accent rounded-xl p-4">
                                    <p className="text-sm font-semibold mb-2">Result:</p>
                                    <img
                                        src={tryonResult}
                                        alt="Try-on result"
                                        className="w-full h-64 object-contain rounded-lg mb-3"
                                    />
                                    <button
                                        type="button"
                                        onClick={handleUseTryOnResult}
                                        className="btn btn-success w-full"
                                    >
                                        Use This as Outfit Image
                                    </button>
                                </div>
                            )}
                        </div>
                    )}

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
                            placeholder="e.g., Summer Casual Look"
                            required
                        />
                    </div>

                    {/* Description */}
                    <div className="form-control mb-4">
                        <label className="label">
                            <span className="label-text font-semibold">Description</span>
                        </label>
                        <textarea
                            value={description}
                            onChange={(e) => setDescription(e.target.value)}
                            className="textarea textarea-bordered h-24"
                            placeholder="Brief description of this outfit..."
                        />
                    </div>

                    {/* Display Order */}
                    <div className="form-control mb-4">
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

                    {/* Seasons - keep existing code */}
                    {/* ... */}

                    {/* Is Active */}
                    <div className="form-control mb-6">
                        <label className="label cursor-pointer justify-start gap-4">
                            <input
                                type="checkbox"
                                checked={isActive}
                                onChange={(e) => setIsActive(e.target.checked)}
                                className="checkbox checkbox-accent"
                            />
                            <div>
                                <span className="label-text font-semibold">Active</span>
                                <p className="text-sm text-base-content/60">
                                    Show this outfit on the homepage
                                </p>
                            </div>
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
                            ) : outfit ? (
                                "Update Outfit"
                            ) : (
                                "Create Outfit"
                            )}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};