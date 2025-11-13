"use client";

import React, { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "./contexts/AuthContext";
import HomePage from "./components/HomePage";
import Header from "./components/shared/Header";
import { ActionData } from "./types/capcut";

export default function Home() {
  const router = useRouter();
  const { setUser } = useAuth();

  useEffect(() => {
    // Check if there are Google auth parameters in the URL
    const urlParams = new URLSearchParams(window.location.search);
    const accessToken = urlParams.get("accessToken");
    const displayName = urlParams.get("displayName");
    const id = urlParams.get("id");
    const role = urlParams.get("role");

    if (accessToken && displayName && id && role) {
      // Google authentication data found in URL
      const userData = {
        id: parseInt(id),
        displayName: displayName,
        email: urlParams.get("email") || "",
        role: parseInt(role),
        accessToken: accessToken,
        referralCode: urlParams.get("referralCode") || "",
        referralStatus: urlParams.get("referralStatus") || "",
        referredById: urlParams.get("referredById")
          ? parseInt(urlParams.get("referredById")!)
          : undefined,
        itemUploadCount: urlParams.get("itemUploadCount")
          ? parseInt(urlParams.get("itemUploadCount")!)
          : 0,
        outfitUploadCount: urlParams.get("outfitUploadCount")
          ? parseInt(urlParams.get("outfitUploadCount")!)
          : 0,
        virtualTryOnUsedCount: urlParams.get("virtualTryOnUsedCount")
          ? parseInt(urlParams.get("virtualTryOnUsedCount")!)
          : 0,
      };

      // Store in localStorage and auth context
      localStorage.setItem("user", JSON.stringify(userData));
      localStorage.setItem("accessToken", accessToken);
      localStorage.setItem("userRole", role);
      setUser(userData);

      // Clean URL by removing auth parameters
      const cleanUrl = window.location.origin + window.location.pathname;
      window.history.replaceState({}, document.title, cleanUrl);

      console.log("🔍 Dangdeptrai Google OAuth - User role:", userData.role);

      if (userData.role === 1) {
      console.log("✅ Admin user - redirecting to /admin");
      router.push("/admin");
    }
    }
  }, [setUser, router]);

  // Handler for all actions
  const handleAction = (section: string, data?: ActionData) => {
    console.log(`Action:`, section, data);
  };

  return (
    <div className="flex flex-col h-screen bg-dark-primary 2xl:pl-64">
      {/* Header */}
      <Header />

      {/* Main Content Area */}
      <div className="flex-1 overflow-auto relative">
        <HomePage />
      </div>
    </div>
  );
}
