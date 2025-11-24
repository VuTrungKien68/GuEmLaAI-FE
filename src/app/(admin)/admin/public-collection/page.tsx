"use client";

import React, { useEffect, useState } from "react";
import {
  Plus,
  Edit,
  Trash2,
  Eye,
  EyeOff,
  Package,
  RefreshCw,
} from "lucide-react";
import { useAdminAuth } from "@/app/hooks/useAdminAuth";
import {
  adminGetOutfits,
  adminDeleteOutfit,
} from "@/app/lib/api/publicCollection";
import { PublicOutfitResponse } from "@/app/types/publicCollection";
import { AdminOutfitModal } from "./components/AdminOutfitModal";
import { AdminItemsModal } from "./components/AdminItemsModal";

export default function AdminPublicCollectionPage() {
  const { isAdmin: isUserAdmin, user, loading: authLoading } = useAdminAuth();
  const [outfits, setOutfits] = useState<PublicOutfitResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Modal states
  const [showOutfitModal, setShowOutfitModal] = useState(false);
  const [editingOutfit, setEditingOutfit] = useState<PublicOutfitResponse | null>(null);
  const [showItemsModal, setShowItemsModal] = useState(false);
  const [selectedOutfitId, setSelectedOutfitId] = useState<number | null>(null);

  useEffect(() => {
    if (user?.accessToken && isUserAdmin) {
      loadOutfits();
    }
  }, [user, isUserAdmin]);

  const loadOutfits = async () => {
    if (!user?.accessToken) return;

    setLoading(true);
    setError(null);

    try {
      const data = await adminGetOutfits(user.accessToken);
      setOutfits(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load outfits");
    } finally {
      setLoading(false);
    }
  };

  const handleCreateOutfit = () => {
    setEditingOutfit(null);
    setShowOutfitModal(true);
  };

  const handleEditOutfit = (outfit: PublicOutfitResponse) => {
    setEditingOutfit(outfit);
    setShowOutfitModal(true);
  };

  const handleDeleteOutfit = async (outfitId: number) => {
    if (!user?.accessToken) return;

    if (!confirm("Are you sure you want to delete this outfit? This will also delete all items in it.")) {
      return;
    }

    try {
      await adminDeleteOutfit(outfitId, user.accessToken);
      await loadOutfits();
    } catch (err) {
      alert(err instanceof Error ? err.message : "Failed to delete outfit");
    }
  };

  const handleManageItems = (outfitId: number) => {
    setSelectedOutfitId(outfitId);
    setShowItemsModal(true);
  };

  const handleOutfitSaved = () => {
    setShowOutfitModal(false);
    setEditingOutfit(null);
    loadOutfits();
  };

  if (authLoading) {
    return (
      <div className="min-h-screen bg-base-100 flex items-center justify-center">
        <div className="text-center">
          <div className="loading loading-spinner loading-lg text-accent"></div>
          <p className="text-base-content/60 mt-4">Checking authentication...</p>
        </div>
      </div>
    );
  }

  if (!isUserAdmin) {
    return (
      <div className="min-h-screen bg-base-100 flex items-center justify-center">
        <div className="text-center">
          <div className="loading loading-spinner loading-lg text-accent"></div>
          <p className="text-base-content/60 mt-4">Redirecting...</p>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-base-100 flex items-center justify-center">
        <div className="text-center">
          <div className="loading loading-spinner loading-lg text-accent"></div>
          <p className="text-base-content/60 mt-4">Loading public collections...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-base-100 flex items-center justify-center p-4">
        <div className="alert alert-error max-w-md">
          <div>
            <h3 className="font-bold">Error</h3>
            <div className="text-sm">{error}</div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-base-100 p-8">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold text-base-content mb-2">
              Public Collection Management
            </h1>
            <p className="text-base-content/60">
              Manage public outfits displayed on the homepage
            </p>
          </div>
          <div className="flex gap-3">
            <button
              onClick={loadOutfits}
              className="btn btn-ghost btn-circle"
              title="Refresh"
            >
              <RefreshCw className="w-5 h-5" />
            </button>
            <button
              onClick={handleCreateOutfit}
              className="btn btn-accent gap-2"
            >
              <Plus className="w-5 h-5" />
              Create Outfit
            </button>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <div className="bg-base-200 rounded-2xl p-6 border border-base-300">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-accent/20 rounded-xl flex items-center justify-center">
                <Package className="w-6 h-6 text-accent" />
              </div>
              <div>
                <p className="text-base-content/60 text-sm">Total Outfits</p>
                <p className="text-2xl font-bold text-base-content">
                  {outfits.length}
                </p>
              </div>
            </div>
          </div>
          <div className="bg-base-200 rounded-2xl p-6 border border-base-300">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-success/20 rounded-xl flex items-center justify-center">
                <Eye className="w-6 h-6 text-success" />
              </div>
              <div>
                <p className="text-base-content/60 text-sm">Active</p>
                <p className="text-2xl font-bold text-base-content">
                  {outfits.filter((o) => o.isActive).length}
                </p>
              </div>
            </div>
          </div>
          <div className="bg-base-200 rounded-2xl p-6 border border-base-300">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-error/20 rounded-xl flex items-center justify-center">
                <EyeOff className="w-6 h-6 text-error" />
              </div>
              <div>
                <p className="text-base-content/60 text-sm">Inactive</p>
                <p className="text-2xl font-bold text-base-content">
                  {outfits.filter((o) => !o.isActive).length}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Outfits Grid */}
        {outfits.length === 0 ? (
          <div className="bg-base-200 rounded-2xl p-12 text-center border border-base-300">
            <Package className="w-16 h-16 text-base-content/30 mx-auto mb-4" />
            <h3 className="text-xl font-semibold text-base-content mb-2">
              No public outfits yet
            </h3>
            <p className="text-base-content/60 mb-6">
              Create your first public outfit to display on the homepage
            </p>
            <button onClick={handleCreateOutfit} className="btn btn-accent gap-2">
              <Plus className="w-5 h-5" />
              Create Outfit
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {outfits.map((outfit) => (
              <div
                key={outfit.id}
                className="bg-base-200 rounded-2xl overflow-hidden border border-base-300 hover:border-accent transition-colors"
              >
                {/* Image */}
                <div className="relative h-64 bg-base-300">
                  <img
                    src={outfit.imageUrl}
                    alt={outfit.name}
                    className="w-full h-full object-cover"
                  />
                  {/* Active Badge */}
                  <div className="absolute top-3 right-3">
                    <span
                      className={`px-3 py-1 rounded-full text-xs font-semibold ${
                        outfit.isActive
                          ? "bg-success text-success-content"
                          : "bg-error text-error-content"
                      }`}
                    >
                      {outfit.isActive ? "Active" : "Inactive"}
                    </span>
                  </div>
                  {/* Display Order Badge */}
                  <div className="absolute top-3 left-3">
                    <span className="px-3 py-1 rounded-full text-xs font-semibold bg-accent/90 text-accent-content">
                      Order: {outfit.displayOrder}
                    </span>
                  </div>
                </div>

                {/* Content */}
                <div className="p-5">
                  <h3 className="text-lg font-bold text-base-content mb-2 line-clamp-1">
                    {outfit.name}
                  </h3>
                  {outfit.description && (
                    <p className="text-base-content/60 text-sm mb-3 line-clamp-2">
                      {outfit.description}
                    </p>
                  )}

                  {/* Seasons */}
                  {outfit.seasons && outfit.seasons.length > 0 && (
                    <div className="flex flex-wrap gap-2 mb-4">
                      {outfit.seasons.slice(0, 3).map((season) => (
                        <span
                          key={season}
                          className="px-2 py-1 bg-base-300 text-base-content text-xs rounded-full"
                        >
                          {season}
                        </span>
                      ))}
                      {outfit.seasons.length > 3 && (
                        <span className="px-2 py-1 bg-base-300 text-base-content text-xs rounded-full">
                          +{outfit.seasons.length - 3}
                        </span>
                      )}
                    </div>
                  )}

                  {/* Actions */}
                  <div className="flex gap-2">
                    <button
                      onClick={() => handleManageItems(outfit.id)}
                      className="btn btn-sm btn-primary flex-1 gap-2"
                    >
                      <Package className="w-4 h-4" />
                      Items
                    </button>
                    <button
                      onClick={() => handleEditOutfit(outfit)}
                      className="btn btn-sm btn-ghost btn-square"
                    >
                      <Edit className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handleDeleteOutfit(outfit.id)}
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

      {/* Modals */}
      <AdminOutfitModal
        isOpen={showOutfitModal}
        onClose={() => {
          setShowOutfitModal(false);
          setEditingOutfit(null);
        }}
        outfit={editingOutfit}
        onSaved={handleOutfitSaved}
        token={user?.accessToken || ""}
      />

      <AdminItemsModal
        isOpen={showItemsModal}
        onClose={() => {
          setShowItemsModal(false);
          setSelectedOutfitId(null);
        }}
        outfitId={selectedOutfitId}
        token={user?.accessToken || ""}
      />
    </div>
  );
}