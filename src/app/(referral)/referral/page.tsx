"use client";

import React, { useState, useEffect } from "react";
import {
  Copy,
  Check,
  Users,
  Gift,
  TrendingUp,
  Share2,
  Zap,
  X,
  Download,
  Menu,
} from "lucide-react";
import QRCode from "react-qr-code";
import Header from "../../components/shared/Header";
import Sidebar from "../../components/Sidebar";
import { useAuth } from "../../contexts/AuthContext";
import { useRouter } from "next/navigation";
import { API_ENDPOINTS, getAuthHeaders } from "../../lib/api/config";
import { apiFetch } from "../../lib/apiFetch";

// Styles for hiding scrollbar
const styles = `
  .scrollbar-hide {
    -ms-overflow-style: none;
    scrollbar-width: none;
  }
  .scrollbar-hide::-webkit-scrollbar {
    display: none;
  }
`;

export default function ReferralPage() {
  const { user } = useAuth();
  const router = useRouter();
  const [copied, setCopied] = useState(false);
  const [activeTab, setActiveTab] = useState<"overview" | "history">(
    "overview"
  );
  const [showQRModal, setShowQRModal] = useState(false);
  const [manualReferralCode, setManualReferralCode] = useState("");
  const [manualCodeError, setManualCodeError] = useState<string | null>(null);
  const [manualCodeLoading, setManualCodeLoading] = useState(false);
  const [referralLink, setReferralLink] = useState("");
  const [isMounted, setIsMounted] = useState(false);
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
  const [referralData, setReferralData] = useState<{
    referralCode: string;
    referralStatus: string;
    referredById: number;
  } | null>(null);
  const [isLoadingReferral, setIsLoadingReferral] = useState(true);
  const [referralError, setReferralError] = useState<string | null>(null);

  // User stats for verification
  const [userStats, setUserStats] = useState<{
    itemsCreated: number;
    outfitsCreated: number;
    virtualTryOnUsed: number;
  } | null>(null);
  const [isLoadingStats, setIsLoadingStats] = useState(true);
  const [statsError, setStatsError] = useState<string | null>(null);

  // Referee list from API
  const [referees, setReferees] = useState<
    Array<{
      refereeId: string;
      refereeName: string;
      refereeStatus: string;
      createDate: string;
    }>
  >([]);

  // Verification thresholds
  const REQUIRED_ITEMS = 3;
  const REQUIRED_OUTFITS = 1;
  const REQUIRED_VIRTUAL_TRYON = 1;

  // Check if user meets verification requirements
  const isVerified =
    userStats &&
    userStats.itemsCreated >= REQUIRED_ITEMS &&
    userStats.outfitsCreated >= REQUIRED_OUTFITS &&
    userStats.virtualTryOnUsed >= REQUIRED_VIRTUAL_TRYON;

  // Helper function to parse DD/MM/YYYY format
  const parseDateString = (dateString: string): Date => {
    if (!dateString) return new Date();

    // Check if it's DD/MM/YYYY format
    const parts = dateString.split("/");
    if (parts.length === 3) {
      const [day, month, year] = parts;
      // Create date as YYYY-MM-DD which JavaScript can parse correctly
      const isoDateString = `${year}-${month.padStart(2, "0")}-${day.padStart(
        2,
        "0"
      )}`;
      return new Date(isoDateString);
    }

    // Fallback to default parsing
    return new Date(dateString);
  };

  // Fetch referral info from API on mount
  useEffect(() => {
    if (!user) return;

    const fetchReferralInfo = async () => {
      try {
        setIsLoadingReferral(true);
        setIsLoadingStats(true);
        const token = localStorage.getItem("accessToken");

        if (!token) {
          setReferralError("No authentication token found");
          setStatsError("No authentication token found");
          return;
        }

        const response = await apiFetch(API_ENDPOINTS.USER.GET_REFERRAL_INFO, {
          method: "GET",
          headers: getAuthHeaders(token),
          requiresAuth: true,
        });

        if (!response.ok) {
          throw new Error(`Failed to fetch referral info: ${response.status}`);
        }

        const data = await response.json();

        // Debug: Log full API response
        console.log("Full API Response:", data);

        // Debug: Log referees data
        if (data.referees && data.referees.length > 0) {
          console.log("Referees Data:", data.referees);
          console.log("First Referee:", data.referees[0]);
          console.log(
            "First Referee createDate:",
            data.referees[0].createDate,
            "Type:",
            typeof data.referees[0].createDate
          );
          // Try parsing the date
          const testDate = parseDateString(data.referees[0].createDate);
          console.log("Parsed Date:", testDate);
          console.log("Is Valid Date:", !isNaN(testDate.getTime()));
        }

        // Set referral data
        setReferralData(data);
        setReferralError(null);

        // Set user stats from API response
        setUserStats({
          itemsCreated: data.itemsCreatedCount || 0,
          outfitsCreated: data.outfitsCreatedCount || 0,
          virtualTryOnUsed: data.vtoUsedCount || 0,
        });

        // Set referees list from API response
        setReferees(data.referees || []);

        setStatsError(null);
      } catch (error) {
        console.error("Error fetching referral info:", error);
        const errorMsg =
          error instanceof Error
            ? error.message
            : "Failed to load referral info";
        setReferralError(errorMsg);
        setStatsError(errorMsg);
      } finally {
        setIsLoadingReferral(false);
        setIsLoadingStats(false);
      }
    };

    fetchReferralInfo();
  }, [user]);

  // Remove the separate fetchUserStats useEffect since we get everything from API now

  // Use referral code from API response
  const referralCode = referralData?.referralCode || "N/A";

  // Set referral link only on client side after mount
  useEffect(() => {
    const origin = typeof window !== "undefined" ? window.location.origin : "";
    setReferralLink(`${origin}/signup?referralCode=${referralCode}`);
    setIsMounted(true);
  }, [referralCode]);

  const referralStats = {
    totalReferrals: referees.length,
    completedReferrals: referees.filter((r) => r.refereeStatus === "Completed")
      .length,
    pendingReferrals: referees.filter((r) => r.refereeStatus === "Pending")
      .length,
    creditsEarned:
      referees.filter((r) => r.refereeStatus === "Completed").length * 50,
    referralBonus: 50,
  };

  const handleCopyLink = () => {
    navigator.clipboard.writeText(referralLink);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleShareLink = () => {
    if (navigator.share) {
      navigator.share({
        title: "Join GuEmLaAI",
        text: "Check out this amazing AI platform for outfit recommendations!",
        url: referralLink,
      });
    } else {
      handleCopyLink();
    }
  };

  const handleDownloadQR = () => {
    const svg = document.getElementById(
      "qr-code-svg"
    ) as unknown as SVGSVGElement;
    if (!svg) return;

    const svgData = new XMLSerializer().serializeToString(svg);
    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d");
    const img = new Image();

    img.onload = () => {
      canvas.width = img.width;
      canvas.height = img.height;
      ctx?.drawImage(img, 0, 0);
      const link = document.createElement("a");
      link.href = canvas.toDataURL("image/png");
      link.download = `referral-qr-code-${referralCode}.png`;
      link.click();
    };

    img.src = "data:image/svg+xml;base64," + btoa(svgData);
  };

  const handleSidebarAction = (action: string, data?: unknown) => {
    console.log("Sidebar action:", action, data);
  };

  const handleHeaderAction = (action: string) => {
    console.log("Header action:", action);
  };

  const handleSubmitManualReferralCode = async () => {
    if (!manualReferralCode.trim()) {
      setManualCodeError("Please enter a referral code");
      return;
    }

    setManualCodeLoading(true);
    setManualCodeError(null);

    try {
      const token = localStorage.getItem("accessToken");

      if (!token) {
        setManualCodeError("Authentication token not found");
        return;
      }

      // Call API to submit the referral code
      const response = await apiFetch(API_ENDPOINTS.USER.APPLY_REFERRAL, {
        method: "POST",
        headers: getAuthHeaders(token),
        requiresAuth: true,
        body: JSON.stringify({
          referralCode: manualReferralCode.trim(),
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(
          errorData.message ||
            `Failed to apply referral code: ${response.status}`
        );
      }

      const result = await response.json();
      alert("Referral code applied successfully!");
      setManualReferralCode("");

      // Refresh referral data
      setIsLoadingReferral(true);
      const refreshResponse = await apiFetch(
        API_ENDPOINTS.USER.GET_REFERRAL_INFO,
        {
          method: "GET",
          headers: getAuthHeaders(token),
          requiresAuth: true,
        }
      );

      if (refreshResponse.ok) {
        const data = await refreshResponse.json();
        setReferralData(data);
      }
    } catch (error) {
      console.error("Error applying referral code:", error);
      setManualCodeError(
        error instanceof Error ? error.message : "Failed to apply referral code"
      );
    } finally {
      setManualCodeLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <style>{styles}</style>
      {/* Header */}
      <Header
        onUpgrade={() => handleHeaderAction("upgrade")}
        onDownload={() => handleHeaderAction("download")}
        onSettings={() => handleHeaderAction("settings")}
        onNotifications={() => handleHeaderAction("notifications")}
        onHelp={() => handleHeaderAction("help")}
        onProfile={() => handleHeaderAction("profile")}
      />

      <div className="flex h-screen overflow-hidden">
        {/* Mobile Sidebar Backdrop */}
        {isMobileSidebarOpen && (
          <div
            className="fixed inset-0 backdrop-blur-sm bg-opacity-50 z-40 lg:hidden"
            onClick={() => setIsMobileSidebarOpen(false)}
          />
        )}

        {/* Sidebar - Hidden on mobile, slides in when open */}
        <div
          className={`fixed lg:relative inset-y-0 left-0 z-50 h-full transform transition-transform duration-300 ease-in-out lg:translate-x-0 ${
            isMobileSidebarOpen ? "translate-x-0" : "-translate-x-full"
          }`}
        >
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

        {/* Main Content */}
        <main className="flex-1 overflow-y-auto w-full scrollbar-hide">
          <div className="py-4 sm:py-6 lg:py-8 px-4 sm:px-6 lg:px-8">
            <div className="max-w-7xl mx-auto">
              {/* Mobile Menu Button & Page Header */}
              <div className="mb-6 sm:mb-8">
                <div className="flex items-center justify-between mb-2">
                  {/* Mobile Menu Button */}
                  <button
                    onClick={() => setIsMobileSidebarOpen(true)}
                    className="lg:hidden p-2 rounded-lg hover:bg-gray-100 transition-colors"
                    aria-label="Open menu"
                  >
                    <Menu size={24} className="text-gray-900" />
                  </button>
                  <h2 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-gray-900 mb-3 sm:mb-4">
                    Invite & Earn Rewards
                  </h2>
                </div>
              </div>

              {/* Error Message */}
              {referralError && (
                <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg">
                  <p className="text-red-700 text-sm">
                    <strong>Error:</strong> {referralError}
                  </p>
                </div>
              )}

              {/* Referral Link Card */}
              {!isVerified ? (
                // Not Verified UI
                <div className="bg-gradient-to-r from-purple-500 to-pink-500 rounded-2xl p-4 sm:p-6 lg:p-8 text-white mb-8 sm:mb-12 shadow-xl">
                  <div className="text-center mb-6">
                    <div className="inline-flex items-center justify-center w-16 h-16 bg-white/20 rounded-full mb-4">
                      <Zap size={32} className="text-yellow-300" />
                    </div>
                    <h3 className="text-xl sm:text-2xl font-bold mb-2">
                      Complete Requirements to Unlock Referral Program
                    </h3>
                    <p className="text-purple-100 text-sm sm:text-base">
                      You need to meet specific requirements to access the
                      referral features
                    </p>
                  </div>

                  {/* Requirements List */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
                    {/* Items Requirement */}
                    <div className="bg-white/10 backdrop-blur-sm rounded-lg p-4">
                      <div className="flex items-start gap-3">
                        <div
                          className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ${
                            (userStats?.itemsCreated || 0) >= REQUIRED_ITEMS
                              ? "bg-green-400"
                              : "bg-white/20"
                          }`}
                        >
                          {(userStats?.itemsCreated || 0) >= REQUIRED_ITEMS ? (
                            <Check size={16} className="text-white" />
                          ) : (
                            <span className="text-sm font-bold text-white">
                              {userStats?.itemsCreated || 0}/{REQUIRED_ITEMS}
                            </span>
                          )}
                        </div>
                        <div>
                          <p className="text-sm font-medium">Create Items</p>
                          <p className="text-xs text-purple-100">
                            Minimum {REQUIRED_ITEMS} items
                          </p>
                        </div>
                      </div>
                    </div>

                    {/* Outfit Requirement */}
                    <div className="bg-white/10 backdrop-blur-sm rounded-lg p-4">
                      <div className="flex items-start gap-3">
                        <div
                          className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ${
                            (userStats?.outfitsCreated || 0) >= REQUIRED_OUTFITS
                              ? "bg-green-400"
                              : "bg-white/20"
                          }`}
                        >
                          {(userStats?.outfitsCreated || 0) >=
                          REQUIRED_OUTFITS ? (
                            <Check size={16} className="text-white" />
                          ) : (
                            <span className="text-sm font-bold text-white">
                              {userStats?.outfitsCreated || 0}/
                              {REQUIRED_OUTFITS}
                            </span>
                          )}
                        </div>
                        <div>
                          <p className="text-sm font-medium">Create Outfits</p>
                          <p className="text-xs text-purple-100">
                            Minimum {REQUIRED_OUTFITS} outfits
                          </p>
                        </div>
                      </div>
                    </div>

                    {/* Virtual Try-On Requirement */}
                    <div className="bg-white/10 backdrop-blur-sm rounded-lg p-4">
                      <div className="flex items-start gap-3">
                        <div
                          className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ${
                            (userStats?.virtualTryOnUsed || 0) >=
                            REQUIRED_VIRTUAL_TRYON
                              ? "bg-green-400"
                              : "bg-white/20"
                          }`}
                        >
                          {(userStats?.virtualTryOnUsed || 0) >=
                          REQUIRED_VIRTUAL_TRYON ? (
                            <Check size={16} className="text-white" />
                          ) : (
                            <span className="text-sm font-bold text-white">
                              {userStats?.virtualTryOnUsed || 0}/
                              {REQUIRED_VIRTUAL_TRYON}
                            </span>
                          )}
                        </div>
                        <div>
                          <p className="text-sm font-medium">
                            Try Virtual Try-On
                          </p>
                          <p className="text-xs text-purple-100">
                            Minimum {REQUIRED_VIRTUAL_TRYON} times
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
                // Verified UI - Show referral link
                <div className="bg-gradient-to-r from-purple-500 to-pink-500 rounded-2xl p-4 sm:p-6 lg:p-8 text-white mb-8 sm:mb-12 shadow-xl">
                  <div className="mb-4 sm:mb-6">
                    <p className="text-purple-100 text-xs sm:text-sm mb-2 font-medium">
                      YOUR REFERRAL LINK
                    </p>
                    {isLoadingReferral ? (
                      <div className="flex items-center justify-center gap-2 bg-white/20 backdrop-blur-sm rounded-lg p-3 sm:p-4 min-h-12">
                        <div className="animate-spin h-4 w-4 border-2 border-white border-t-transparent rounded-full"></div>
                        <span className="text-sm text-purple-100">
                          Loading referral code...
                        </span>
                      </div>
                    ) : (
                      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 bg-white/20 backdrop-blur-sm rounded-lg p-3 sm:p-4">
                        <code className="text-xs sm:text-sm font-mono flex-1 truncate">
                          {referralLink}
                        </code>
                        <button
                          onClick={handleCopyLink}
                          className="flex items-center justify-center sm:justify-start space-x-2 bg-white/30 hover:bg-white/40 px-3 sm:px-4 py-2 rounded-lg transition-colors text-sm sm:text-base whitespace-nowrap"
                        >
                          {copied ? (
                            <>
                              <Check size={16} className="sm:w-5 sm:h-5" />
                              <span>Copied!</span>
                            </>
                          ) : (
                            <>
                              <Copy size={16} className="sm:w-5 sm:h-5" />
                              <span>Copy</span>
                            </>
                          )}
                        </button>
                      </div>
                    )}
                  </div>

                  <div className="flex flex-col sm:flex-row gap-3">
                    <button
                      onClick={handleShareLink}
                      disabled={isLoadingReferral}
                      className="flex items-center justify-center space-x-2 bg-white/30 hover:bg-white/40 px-4 sm:px-6 py-2 sm:py-3 rounded-lg font-medium transition-colors text-sm sm:text-base disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      <Share2 size={18} className="sm:w-5 sm:h-5" />
                      <span>Share Link</span>
                    </button>
                    <button
                      onClick={() => setShowQRModal(true)}
                      disabled={isLoadingReferral}
                      className="flex items-center justify-center space-x-2 bg-white text-purple-600 hover:bg-gray-100 px-4 sm:px-6 py-2 sm:py-3 rounded-lg font-medium transition-colors text-sm sm:text-base disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      <Zap size={18} className="sm:w-5 sm:h-5" />
                      <span>View QR Code</span>
                    </button>
                  </div>
                </div>
              )}

              {/* User Stats Card */}
              <div className="bg-white rounded-2xl border border-gray-200 p-4 sm:p-6 lg:p-8 mb-8 sm:mb-12 shadow-sm">
                <div className="mb-6">
                  <h2 className="text-xl sm:text-2xl lg:text-3xl font-bold text-gray-900 mb-2">
                    Your Activity
                  </h2>
                </div>

                {isLoadingStats ? (
                  <div className="flex items-center justify-center py-12">
                    <div className="animate-spin h-8 w-8 border-3 border-purple-200 border-t-purple-600 rounded-full"></div>
                  </div>
                ) : statsError ? (
                  <div className="p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
                    <p className="text-yellow-700 text-sm">{statsError}</p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-6">
                    {/* Items Card */}
                    <div className="bg-gradient-to-br from-blue-50 to-blue-100 rounded-xl p-6 border border-blue-200">
                      <div className="flex items-center justify-between mb-3">
                        <h3 className="text-gray-700 font-semibold text-sm sm:text-base">
                          Items Created
                        </h3>
                        <div className="w-10 h-10 bg-blue-500 rounded-lg flex items-center justify-center">
                          <Users className="w-5 h-5 text-white" />
                        </div>
                      </div>
                      <div className="flex items-baseline gap-2">
                        <p className="text-3xl sm:text-4xl font-bold text-blue-600">
                          {userStats?.itemsCreated || 0}
                        </p>
                        <p className="text-xs sm:text-sm text-gray-600">
                          items
                        </p>
                      </div>
                      <p className="text-xs text-gray-600 mt-3">
                        {userStats && userStats.itemsCreated >= REQUIRED_ITEMS
                          ? "✓ Requirement met"
                          : `${
                              REQUIRED_ITEMS - (userStats?.itemsCreated || 0)
                            } more needed`}
                      </p>
                    </div>

                    {/* Outfits Card */}
                    <div className="bg-gradient-to-br from-purple-50 to-purple-100 rounded-xl p-6 border border-purple-200">
                      <div className="flex items-center justify-between mb-3">
                        <h3 className="text-gray-700 font-semibold text-sm sm:text-base">
                          Outfits Created
                        </h3>
                        <div className="w-10 h-10 bg-purple-500 rounded-lg flex items-center justify-center">
                          <Gift className="w-5 h-5 text-white" />
                        </div>
                      </div>
                      <div className="flex items-baseline gap-2">
                        <p className="text-3xl sm:text-4xl font-bold text-purple-600">
                          {userStats?.outfitsCreated || 0}
                        </p>
                        <p className="text-xs sm:text-sm text-gray-600">
                          outfits
                        </p>
                      </div>
                      <p className="text-xs text-gray-600 mt-3">
                        {userStats &&
                        userStats.outfitsCreated >= REQUIRED_OUTFITS
                          ? "✓ Requirement met"
                          : `${
                              REQUIRED_OUTFITS -
                              (userStats?.outfitsCreated || 0)
                            } more needed`}
                      </p>
                    </div>

                    {/* Virtual Try-On Card */}
                    <div className="bg-gradient-to-br from-pink-50 to-pink-100 rounded-xl p-6 border border-pink-200">
                      <div className="flex items-center justify-between mb-3">
                        <h3 className="text-gray-700 font-semibold text-sm sm:text-base">
                          Virtual Try-On Used
                        </h3>
                        <div className="w-10 h-10 bg-pink-500 rounded-lg flex items-center justify-center">
                          <Zap className="w-5 h-5 text-white" />
                        </div>
                      </div>
                      <div className="flex items-baseline gap-2">
                        <p className="text-3xl sm:text-4xl font-bold text-pink-600">
                          {userStats?.virtualTryOnUsed || 0}
                        </p>
                        <p className="text-xs sm:text-sm text-gray-600">
                          times
                        </p>
                      </div>
                      <p className="text-xs text-gray-600 mt-3">
                        {userStats &&
                        userStats.virtualTryOnUsed >= REQUIRED_VIRTUAL_TRYON
                          ? "✓ Requirement met"
                          : `${
                              REQUIRED_VIRTUAL_TRYON -
                              (userStats?.virtualTryOnUsed || 0)
                            } more needed`}
                      </p>
                    </div>
                  </div>
                )}
              </div>

              {/* Stats Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 sm:gap-4 lg:gap-6 mb-8 sm:mb-12">
                {/* Total Referrals */}
                <div className="bg-white rounded-xl border border-gray-200 p-4 sm:p-6 shadow-sm hover:shadow-md transition-shadow">
                  <div className="flex items-center justify-between mb-3">
                    <p className="text-gray-600 text-xs sm:text-sm font-medium">
                      Total Referrals
                    </p>
                    <div className="w-10 h-10 bg-blue-50 rounded-lg flex items-center justify-center">
                      <Users className="w-5 h-5 text-blue-500" />
                    </div>
                  </div>
                  <p className="text-2xl sm:text-3xl font-bold text-gray-900">
                    {referralStats.totalReferrals}
                  </p>
                  <p className="text-xs text-gray-500 mt-2">All time</p>
                </div>

                {/* Completed Referrals */}
                <div className="bg-white rounded-xl border border-gray-200 p-4 sm:p-6 shadow-sm hover:shadow-md transition-shadow">
                  <div className="flex items-center justify-between mb-3">
                    <p className="text-gray-600 text-xs sm:text-sm font-medium">
                      Completed
                    </p>
                    <div className="w-10 h-10 bg-green-50 rounded-lg flex items-center justify-center">
                      <Check className="w-5 h-5 text-green-500" />
                    </div>
                  </div>
                  <p className="text-2xl sm:text-3xl font-bold text-gray-900">
                    {referralStats.completedReferrals}
                  </p>
                  <p className="text-xs text-gray-500 mt-2">Active referrals</p>
                </div>

                {/* Pending Referrals */}
                <div className="bg-white rounded-xl border border-gray-200 p-4 sm:p-6 shadow-sm hover:shadow-md transition-shadow">
                  <div className="flex items-center justify-between mb-3">
                    <p className="text-gray-600 text-xs sm:text-sm font-medium">
                      Pending
                    </p>
                    <div className="w-10 h-10 bg-yellow-50 rounded-lg flex items-center justify-center">
                      <TrendingUp className="w-5 h-5 text-yellow-500" />
                    </div>
                  </div>
                  <p className="text-2xl sm:text-3xl font-bold text-gray-900">
                    {referralStats.pendingReferrals}
                  </p>
                  <p className="text-xs text-gray-500 mt-2">
                    Awaiting activation
                  </p>
                </div>

                {/* Credits Earned */}
                <div className="bg-white rounded-xl border border-gray-200 p-4 sm:p-6 shadow-sm hover:shadow-md transition-shadow">
                  <div className="flex items-center justify-between mb-3">
                    <p className="text-gray-600 text-xs sm:text-sm font-medium">
                      Credits Earned
                    </p>
                    <div className="w-10 h-10 bg-purple-50 rounded-lg flex items-center justify-center">
                      <Zap className="w-5 h-5 text-purple-500" />
                    </div>
                  </div>
                  <p className="text-2xl sm:text-3xl font-bold text-gray-900">
                    {referralStats.creditsEarned}
                  </p>
                  <p className="text-xs text-gray-500 mt-2">Total earned</p>
                </div>

                {/* Per Referral Bonus */}
                <div className="bg-white rounded-xl border border-gray-200 p-4 sm:p-6 shadow-sm hover:shadow-md transition-shadow">
                  <div className="flex items-center justify-between mb-3">
                    <p className="text-gray-600 text-xs sm:text-sm font-medium">
                      Per Referral
                    </p>
                    <div className="w-10 h-10 bg-pink-50 rounded-lg flex items-center justify-center">
                      <Gift className="w-5 h-5 text-pink-500" />
                    </div>
                  </div>
                  <p className="text-2xl sm:text-3xl font-bold text-gray-900">
                    {referralStats.referralBonus}
                  </p>
                  <p className="text-xs text-gray-500 mt-2">Credits/person</p>
                </div>
              </div>

              {/* How It Works Section
              <div className="bg-white rounded-xl border border-gray-200 p-4 sm:p-6 lg:p-8 mb-8 sm:mb-12 shadow-sm">
                <h2 className="text-xl sm:text-2xl lg:text-3xl font-bold text-gray-900 mb-6 sm:mb-8">
                  How It Works
                </h2>
                <div className="join join-vertical w-full">
                  {[
                    {
                      step: 1,
                      title: "Share Your Link",
                      description:
                        "Send your unique referral link to friends via email, social media, or messaging",
                    },
                    {
                      step: 2,
                      title: "Friend Signs Up",
                      description:
                        "Your friend creates an account using your referral link",
                    },
                    {
                      step: 3,
                      title: "Create First Outfit",
                      description:
                        "They create and upload their first outfit post",
                    },
                    {
                      step: 4,
                      title: "Earn Rewards",
                      description:
                        "You both receive bonus credits immediately!",
                    },
                  ].map((item, index) => (
                    <div
                      key={item.step}
                      className="collapse collapse-plus join-item border border-gray-200"
                    >
                      <input
                        type="radio"
                        name="how-it-works"
                        defaultChecked={index === 0}
                      />
                      <div className="collapse-title text-base sm:text-lg font-semibold text-gray-900 flex items-center gap-3">
                        <div className="inline-flex items-center justify-center w-8 h-8 bg-gradient-to-r from-cyan-400 to-blue-500 text-white rounded-full font-bold text-sm">
                          {item.step}
                        </div>
                        {item.title}
                      </div>
                      <div className="collapse-content">
                        <p className="text-gray-600 text-sm sm:text-base pt-2">
                          {item.description}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div> */}

              {/* Referral History / Rewards Section */}
              <div className="bg-white rounded-xl border border-gray-200 overflow-hidden shadow-sm">
                {/* Tabs */}
                <div className="border-b border-gray-200 px-4 sm:px-6 py-3 sm:py-4 overflow-x-auto">
                  <div className="flex space-x-6 sm:space-x-8 min-w-max">
                    <button
                      onClick={() => setActiveTab("overview")}
                      className={`pb-3 px-1 font-medium text-xs sm:text-sm border-b-2 transition-colors whitespace-nowrap ${
                        activeTab === "overview"
                          ? "text-cyan-600 border-cyan-600"
                          : "text-gray-600 border-transparent hover:text-gray-900"
                      }`}
                    >
                      Referral History
                    </button>
                    <button
                      onClick={() => setActiveTab("history")}
                      className={`pb-3 px-1 font-medium text-xs sm:text-sm border-b-2 transition-colors whitespace-nowrap ${
                        activeTab === "history"
                          ? "text-cyan-600 border-cyan-600"
                          : "text-gray-600 border-transparent hover:text-gray-900"
                      }`}
                    >
                      Rewards Tracker
                    </button>
                  </div>
                </div>

                {/* Content */}
                <div className="p-3 sm:p-6">
                  {activeTab === "overview" && (
                    <div className="overflow-x-auto">
                      {referees && referees.length > 0 ? (
                        <table className="w-full text-xs sm:text-sm">
                          <thead>
                            <tr className="border-b border-gray-200">
                              <th className="text-left py-3 px-2 sm:px-4 font-semibold text-gray-700">
                                Name
                              </th>
                              <th className="text-left py-3 px-2 sm:px-4 font-semibold text-gray-700 hidden md:table-cell">
                                Date Joined
                              </th>
                              <th className="text-left py-3 px-2 sm:px-4 font-semibold text-gray-700">
                                Status
                              </th>
                              <th className="text-right py-3 px-2 sm:px-4 font-semibold text-gray-700">
                                Credits
                              </th>
                            </tr>
                          </thead>
                          <tbody>
                            {referees.map((referee) => {
                              // Debug: Log each referee's data
                              console.log(`Referee: ${referee.refereeName}`, {
                                refereeId: referee.refereeId,
                                refereeName: referee.refereeName,
                                refereeStatus: referee.refereeStatus,
                                createDate: referee.createDate,
                                createDateType: typeof referee.createDate,
                                parsedDate: new Date(referee.createDate),
                                isValidDate: !isNaN(
                                  new Date(referee.createDate).getTime()
                                ),
                              });

                              return (
                                <tr
                                  key={referee.refereeId}
                                  className="border-b border-gray-100 hover:bg-gray-50 transition-colors"
                                >
                                  <td className="py-3 px-2 sm:px-4">
                                    <p className="font-medium text-gray-900 truncate">
                                      {referee.refereeName}
                                    </p>
                                  </td>
                                  <td className="py-3 px-2 sm:px-4 text-gray-600 hidden md:table-cell">
                                    <p className="text-xs sm:text-sm">
                                      {parseDateString(
                                        referee.createDate
                                      ).toLocaleDateString()}
                                    </p>
                                  </td>
                                  <td className="py-3 px-2 sm:px-4">
                                    <span
                                      className={`inline-flex items-center px-2 sm:px-3 py-1 rounded-full text-xs font-medium ${
                                        referee.refereeStatus === "Completed"
                                          ? "bg-green-50 text-green-700"
                                          : "bg-yellow-50 text-yellow-700"
                                      }`}
                                    >
                                      {referee.refereeStatus}
                                    </span>
                                  </td>
                                  <td className="py-3 px-2 sm:px-4 text-right">
                                    <p className="font-semibold text-gray-900">
                                      {referee.refereeStatus === "Completed"
                                        ? "+50"
                                        : "-"}
                                    </p>
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      ) : (
                        <div className="py-12 text-center">
                          <Users className="w-12 h-12 text-gray-300 mx-auto mb-3" />
                          <p className="text-gray-600 font-medium mb-1">
                            No referrals yet
                          </p>
                          <p className="text-gray-500 text-sm">
                            Share your referral link to start earning rewards!
                          </p>
                        </div>
                      )}
                    </div>
                  )}

                  {activeTab === "history" && (
                    <div className="space-y-3 sm:space-y-4">
                      <div className="bg-gradient-to-r from-cyan-50 to-blue-50 rounded-lg p-4 sm:p-6 border border-cyan-200">
                        <p className="text-xs sm:text-sm text-gray-600 mb-2">
                          Total Rewards This Month
                        </p>
                        <p className="text-2xl sm:text-3xl font-bold text-cyan-600">
                          +
                          {referees.filter(
                            (r) => r.refereeStatus === "Completed"
                          ).length * 50}{" "}
                          credits
                        </p>
                        <p className="text-xs text-gray-500 mt-2">
                          From{" "}
                          {
                            referees.filter(
                              (r) => r.refereeStatus === "Completed"
                            ).length
                          }{" "}
                          completed referrals
                        </p>
                      </div>

                      <div className="space-y-2 sm:space-y-3">
                        {referees
                          .filter((r) => r.refereeStatus === "Completed")
                          .map((referee) => (
                            <div
                              key={referee.refereeId}
                              className="flex items-center justify-between p-3 sm:p-4 bg-gray-50 rounded-lg border border-gray-200"
                            >
                              <div className="flex items-center space-x-2 sm:space-x-4 min-w-0">
                                <div className="w-8 h-8 sm:w-10 sm:h-10 bg-gradient-to-br from-cyan-400 to-blue-500 rounded-full flex items-center justify-center flex-shrink-0">
                                  <Zap className="w-4 h-4 sm:w-5 sm:h-5 text-white" />
                                </div>
                                <div className="min-w-0">
                                  <p className="font-medium text-gray-900 text-sm truncate">
                                    {referee.refereeName}
                                  </p>
                                  <p className="text-xs text-gray-500">
                                    {parseDateString(
                                      referee.createDate
                                    ).toLocaleDateString()}
                                  </p>
                                </div>
                              </div>
                              <p className="text-base sm:text-lg font-bold text-green-600 flex-shrink-0">
                                +50
                              </p>
                            </div>
                          ))}
                      </div>

                      {referees.filter((r) => r.refereeStatus === "Completed")
                        .length === 0 && (
                        <div className="py-8 text-center">
                          <Gift className="w-12 h-12 text-gray-300 mx-auto mb-3" />
                          <p className="text-gray-600 font-medium mb-1">
                            No completed referrals yet
                          </p>
                          <p className="text-gray-500 text-sm">
                            Your rewards will appear here once your referrals
                            are completed.
                          </p>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>

              {/* FAQ Section */}
              <div className="mt-8 sm:mt-12 bg-white rounded-xl border border-gray-200 p-4 sm:p-6 lg:p-8 shadow-sm">
                <h2 className="text-xl sm:text-2xl lg:text-3xl font-bold text-gray-900 mb-6 sm:mb-8">
                  Frequently Asked Questions
                </h2>
                <div className="join join-vertical w-full">
                  {[
                    {
                      question: "How much can I earn?",
                      answer:
                        "You earn 50 credits for each successful referral. There's no limit to how many friends you can refer!",
                    },
                    {
                      question: "What counts as a successful referral?",
                      answer:
                        "A referral is completed when your friend signs up using your link AND creates their first outfit post.",
                    },
                    {
                      question: "When do I get the credits?",
                      answer:
                        "Credits are awarded instantly when your referred friend creates their first outfit.",
                    },
                  ].map((item, index) => (
                    <div
                      key={index}
                      className="collapse collapse-plus join-item border border-gray-200"
                    >
                      <input type="radio" name="faq-accordion" />
                      <div className="collapse-title text-base sm:text-lg font-semibold text-gray-900">
                        {item.question}
                      </div>
                      <div className="collapse-content">
                        <p className="text-gray-600 text-sm sm:text-base pt-2">
                          {item.answer}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </main>
      </div>

      {/* QR Code Modal */}
      {showQRModal && (
        <div
          className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4"
          onClick={() => setShowQRModal(false)}
        >
          <div
            className="bg-white rounded-xl shadow-2xl w-full max-w-md p-4 sm:p-6 lg:p-8"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="flex items-center justify-between mb-4 sm:mb-6">
              <h3 className="text-lg sm:text-xl lg:text-2xl font-bold text-gray-900">
                Your Referral QR Code
              </h3>
              <button
                onClick={() => setShowQRModal(false)}
                className="text-gray-400 hover:text-gray-600 transition-colors p-1"
              >
                <X size={24} />
              </button>
            </div>

            {/* QR Code Container */}
            <div className="bg-white border-2 border-gray-200 rounded-lg p-4 sm:p-6 mb-4 sm:mb-6 flex justify-center overflow-auto">
              <QRCode
                id="qr-code-svg"
                value={referralLink}
                size={200}
                level="H"
                bgColor="#FFFFFF"
                fgColor="#000000"
              />
            </div>

            {/* Referral Link Display */}
            <div className="mb-4 sm:mb-6 p-3 sm:p-4 bg-gray-50 rounded-lg">
              <p className="text-xs text-gray-600 mb-2 font-medium">
                REFERRAL LINK
              </p>
              <p className="text-xs sm:text-sm font-mono text-gray-900 break-all">
                {referralLink}
              </p>
            </div>

            {/* Action Buttons */}
            <div className="flex flex-col sm:flex-row gap-3">
              <button
                onClick={handleDownloadQR}
                className="flex items-center justify-center space-x-2 flex-1 bg-gradient-to-r from-purple-500 to-pink-500 text-white hover:from-purple-600 hover:to-pink-600 px-4 py-2 sm:py-3 rounded-lg font-medium transition-all text-sm sm:text-base"
              >
                <Download size={18} />
                <span>Download QR</span>
              </button>
              <button
                onClick={() => setShowQRModal(false)}
                className="flex items-center justify-center space-x-2 flex-1 bg-gray-100 text-gray-900 hover:bg-gray-200 px-4 py-2 sm:py-3 rounded-lg font-medium transition-colors text-sm sm:text-base"
              >
                <span>Close</span>
              </button>
            </div>

            {/* Info Text */}
            <p className="text-xs text-gray-500 text-center mt-4">
              Share this QR code with friends. They can scan it to join with
              your referral code.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
