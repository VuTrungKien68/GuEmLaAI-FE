"use client";

import React, { useState, useEffect } from "react";
import { Sparkles } from "lucide-react";
import { PublicOutfitCard } from "./PublicOutfitCard";
import { PublicOutfitDetailModal } from "./PublicOutfitDetailModal";
import {
  getPublicOutfits,
  getPublicOutfitDetail,
  saveOutfitToWardrobe,
  saveItemToWardrobe,
} from "@/app/lib/api/publicCollection";
import { PublicOutfitResponse, PublicOutfitDetail } from "@/app/types/publicCollection";
import { useAuth } from "@/app/contexts/AuthContext";
import { useRouter } from "next/navigation";

export const NewPublicCollectionsSection: React.FC = () => {
  const { user } = useAuth();
  const router = useRouter();
  
  const [outfits, setOutfits] = useState<PublicOutfitResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedOutfit, setSelectedOutfit] = useState<PublicOutfitDetail | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [isSavingOutfit, setIsSavingOutfit] = useState(false);
  const [savingItemId, setSavingItemId] = useState<number | null>(null);
  const [savingOutfitId, setSavingOutfitId] = useState<number | null>(null);

  useEffect(() => {
    loadPublicOutfits();
  }, []);

  const loadPublicOutfits = async () => {
    try {
      setLoading(true);
      const data = await getPublicOutfits();
      setOutfits(data);
    } catch (error) {
      console.error("Failed to load public outfits:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleViewDetails = async (outfitId: number) => {
    try {
      const detail = await getPublicOutfitDetail(outfitId);
      setSelectedOutfit(detail);
      setShowModal(true);
    } catch (error) {
      console.error("Failed to load outfit details:", error);
      alert("Failed to load outfit details");
    }
  };

  const handleSaveOutfitFromCard = async (outfitId: number) => {
    if (!user) {
      router.push("/login");
      return;
    }

    try {
      setSavingOutfitId(outfitId);
      const token = localStorage.getItem("accessToken");
      if (!token) throw new Error("Not authenticated");

      await saveOutfitToWardrobe(outfitId, { publicOutfitId: outfitId }, token);
      alert("Outfit saved to your wardrobe!");
    } catch (error) {
      console.error("Failed to save outfit:", error);
      alert("Failed to save outfit");
    } finally {
      setSavingOutfitId(null);
    }
  };

  const handleSaveOutfitFromModal = async (outfitId: number) => {
    if (!user) {
      router.push("/login");
      return;
    }

    try {
      setIsSavingOutfit(true);
      const token = localStorage.getItem("accessToken");
      if (!token) throw new Error("Not authenticated");

      await saveOutfitToWardrobe(outfitId, { publicOutfitId: outfitId }, token);
      alert("Outfit saved to your wardrobe!");
      setShowModal(false);
    } catch (error) {
      console.error("Failed to save outfit:", error);
      alert("Failed to save outfit");
    } finally {
      setIsSavingOutfit(false);
    }
  };

  const handleSaveItem = async (itemId: number) => {
    if (!user) {
      router.push("/login");
      return;
    }

    try {
      setSavingItemId(itemId);
      const token = localStorage.getItem("accessToken");
      if (!token) throw new Error("Not authenticated");

      await saveItemToWardrobe(itemId, { publicItemId: itemId }, token);
      alert("Item saved to your wardrobe!");
    } catch (error) {
      console.error("Failed to save item:", error);
      alert("Failed to save item");
    } finally {
      setSavingItemId(null);
    }
  };

  if (loading) {
    return (
      <section className="py-16 bg-base-100">
        <div className="container mx-auto px-4">
          <div className="flex justify-center items-center h-64">
            <span className="loading loading-spinner loading-lg text-accent"></span>
          </div>
        </div>
      </section>
    );
  }

  if (outfits.length === 0) {
    return null;
  }

  return (
    <>
      <section className="py-16 bg-base-100">
        <div className="container mx-auto px-4">
          {/* Section Header */}
          <div className="text-center mb-12">
            <div className="inline-flex items-center gap-2 px-4 py-2 bg-accent/10 rounded-full mb-4">
              <Sparkles className="w-5 h-5 text-accent" />
              <span className="text-accent font-semibold">Curated Collections</span>
            </div>
            <h2 className="text-4xl font-bold text-base-content mb-4">
              Trending Outfit Inspirations
            </h2>
            <p className="text-base-content/70 text-lg max-w-2xl mx-auto">
              Discover handpicked outfits and save them to your wardrobe with one click
            </p>
          </div>

          {/* Outfits Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {outfits.map((outfit) => (
              <PublicOutfitCard
                key={outfit.id}
                outfit={outfit}
                onViewDetails={handleViewDetails}
                onSaveToWardrobe={handleSaveOutfitFromCard}
                isSaving={savingOutfitId === outfit.id}
              />
            ))}
          </div>
        </div>
      </section>

      {/* Detail Modal */}
      <PublicOutfitDetailModal
        outfit={selectedOutfit}
        isOpen={showModal}
        onClose={() => setShowModal(false)}
        onSaveOutfit={handleSaveOutfitFromModal}
        onSaveItem={handleSaveItem}
        isSavingOutfit={isSavingOutfit}
        savingItemId={savingItemId}
      />
    </>
  );
};