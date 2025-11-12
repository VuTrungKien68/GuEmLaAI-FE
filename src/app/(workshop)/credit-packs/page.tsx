"use client";

import { useState, useEffect } from "react";
import { Header, Sidebar } from "../../components";
import ResponsiveNavigation from "../../components/ResponsiveNavigation";
import { useAuth } from "../../contexts/AuthContext";
import { API } from "../../lib/api";
import {
  CreditPack,
  CreditTransaction,
  PaymentRequest,
  CreatePaymentResult,
} from "../../types/credit";
import {
  Sparkles,
  Zap,
  Rocket,
  Clock,
  CheckCircle2,
  TrendingUp,
} from "lucide-react";

// Define available credit packs
const CREDIT_PACKS: CreditPack[] = [
  {
    id: "starter",
    name: "Starter Pack",
    credits: 10,
    price: 50000, // 50,000 VND
    priceUSD: 2,
    features: [
      "10 AI generations",
      "Basic quality mode",
      "Email support",
      "30-day validity",
    ],
  },
  {
    id: "popular",
    name: "Popular Pack",
    credits: 50,
    price: 200000, // 200,000 VND (20% discount)
    priceUSD: 8,
    popular: true,
    badge: "Best Value",
    features: [
      "50 AI generations",
      "All quality modes",
      "Priority support",
      "60-day validity",
      "Save 20%",
    ],
  },
  {
    id: "pro",
    name: "Pro Pack",
    credits: 100,
    price: 350000, // 350,000 VND (30% discount)
    priceUSD: 14,
    features: [
      "100 AI generations",
      "All quality modes",
      "Priority support",
      "90-day validity",
      "Save 30%",
    ],
  },
  {
    id: "enterprise",
    name: "Enterprise Pack",
    credits: 500,
    price: 1500000, // 1,500,000 VND (40% discount)
    priceUSD: 60,
    badge: "Premium",
    features: [
      "500 AI generations",
      "All quality modes",
      "24/7 Priority support",
      "No expiration",
      "Save 40%",
      "Dedicated account manager",
    ],
  },
];

export default function CreditPacksPage() {
  const { user, isAuthenticated } = useAuth();

  const [balance, setBalance] = useState<number>(0);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [purchasingPackId, setPurchasingPackId] = useState<string | null>(null);
  const [recentTransactions, setRecentTransactions] = useState<
    CreditTransaction[]
  >([]);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [paymentResult, setPaymentResult] =
    useState<CreatePaymentResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // Check for payment status message (from backend redirect or manual check)
  useEffect(() => {
    const checkPaymentStatus = async () => {
      const params = new URLSearchParams(window.location.search);
      const checkPayment = params.get("checkPayment");
      const orderCode = params.get("orderCode");
      
      // If user is redirected back from payment, show status message
      if (checkPayment === "true" && orderCode) {
        try {
          setLoading(true);
          const token = localStorage.getItem("accessToken");
          if (!token) return;

          // Fetch payment info to check status
          const paymentInfo = await API.Credit.getPaymentInfo(token, parseInt(orderCode));
          
          if (paymentInfo && typeof paymentInfo === 'object' && 'status' in paymentInfo) {
            const status = (paymentInfo as { status: string }).status;
            
            if (status === "PAID") {
              setSuccessMessage(
                `✅ Payment successful! Credits have been added. Order: ${orderCode}`
              );
            } else if (status === "CANCELLED") {
              setError(`Payment was cancelled. Order: ${orderCode}`);
            } else {
              setError(`Payment is ${status}. Order: ${orderCode}`);
            }
            
            // Refresh balance and transactions
            fetchCreditBalance();
            fetchRecentTransactions();
          }
        } catch (err) {
          console.error("Error checking payment status:", err);
          setError("Unable to verify payment status. Please check your transaction history.");
        } finally {
          setLoading(false);
          // Clean up URL
          window.history.replaceState({}, "", "/credit-packs");
        }
      }
    };

    checkPaymentStatus();
  }, []);

  // Fetch credit balance on mount
  useEffect(() => {
    if (isAuthenticated) {
      fetchCreditBalance();
      fetchRecentTransactions();
    }
  }, [isAuthenticated]);

  const fetchCreditBalance = async () => {
    setRefreshing(true);
    try {
      const token = localStorage.getItem("accessToken");
      if (!token) return;

      const data = await API.Credit.getCreditBalance(token);
      setBalance(data.balance);
    } catch (err) {
      console.error("Failed to fetch credit balance:", err);
    } finally {
      setRefreshing(false);
    }
  };

  const fetchRecentTransactions = async () => {
    try {
      const token = localStorage.getItem("accessToken");
      if (!token) return;

      const transactions = await API.Credit.getCreditHistory(token, 5);
      setRecentTransactions(transactions);
    } catch (err) {
      console.error("Failed to fetch transactions:", err);
    }
  };

  const handlePurchase = async (pack: CreditPack) => {
    if (!user?.id) {
      setError("Please log in to purchase credits");
      return;
    }

    setPurchasingPackId(pack.id);
    setLoading(true);
    setError(null);

    try {
      const token = localStorage.getItem("accessToken");
      if (!token) {
        throw new Error("Authentication required");
      }

      // Create payment request
      // Note: returnUrl and cancelUrl are optional - backend will use defaults if not provided
      // Backend defaults to: {BACKEND_URL}/api/Payment/process
      const paymentRequest: PaymentRequest = {
        amount: pack.price,
        description: `${pack.credits} credits`, // Max 25 characters for PayOS
        items: [
          {
            name: pack.name,
            quantity: 1,
            price: pack.price,
          },
        ],
      };

      const result = await API.Credit.createPaymentLink(
        token,
        user.id,
        paymentRequest
      );
      setPaymentResult(result);
      setShowPaymentModal(true);

      // Open payment URL in new tab
      if (result.checkoutUrl) {
        window.open(result.checkoutUrl, "_blank");
      }
      
      // Start polling for payment status after opening payment window
      startPaymentStatusPolling(result.orderCode);
    } catch (err) {
      const errorMessage =
        err instanceof Error ? err.message : "Failed to create payment";
      setError(errorMessage);
      console.error("Purchase error:", err);
    } finally {
      setLoading(false);
      setPurchasingPackId(null);
    }
  };

  // Poll for payment status updates
  const startPaymentStatusPolling = (orderCode: number) => {
    let pollCount = 0;
    const maxPolls = 60; // Poll for up to 5 minutes (every 5 seconds)
    
    const pollInterval = setInterval(async () => {
      pollCount++;
      
      if (pollCount > maxPolls) {
        clearInterval(pollInterval);
        return;
      }
      
      try {
        const token = localStorage.getItem("accessToken");
        if (!token) {
          clearInterval(pollInterval);
          return;
        }

        const paymentInfo = await API.Credit.getPaymentInfo(token, orderCode);
        
        if (paymentInfo && typeof paymentInfo === 'object' && 'status' in paymentInfo) {
          const status = (paymentInfo as { status: string }).status;
          
          // Stop polling if payment is complete
          if (status === "PAID") {
            clearInterval(pollInterval);
            setShowPaymentModal(false);
            setSuccessMessage(
              `✅ Payment successful! Credits have been added. Order: ${orderCode}`
            );
            fetchCreditBalance();
            fetchRecentTransactions();
          } else if (status === "CANCELLED" || status === "FAILED") {
            clearInterval(pollInterval);
            setShowPaymentModal(false);
            setError(`Payment ${status.toLowerCase()}. Order: ${orderCode}`);
          }
        }
      } catch (err) {
        console.error("Error polling payment status:", err);
        // Don't stop polling on error, continue trying
      }
    }, 5000); // Poll every 5 seconds
  };

  const handleSidebarAction = (action: string, data?: unknown) => {
    console.log("Sidebar action:", action, data);
  };

  const handleHeaderAction = (action: string) => {
    console.log("Header action:", action);
  };

  const formatVND = (amount: number) => {
    return new Intl.NumberFormat("vi-VN", {
      style: "currency",
      currency: "VND",
    }).format(amount);
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  return (
    <div className="min-h-screen bg-base-100">
      {/* Header */}
      <Header
        onUpgrade={() => handleHeaderAction("upgrade")}
        onDownload={() => handleHeaderAction("download")}
        onSettings={() => handleHeaderAction("settings")}
        onNotifications={() => handleHeaderAction("notifications")}
        onHelp={() => handleHeaderAction("help")}
        onProfile={() => handleHeaderAction("profile")}
      />

      {/* Responsive Navigation */}
      <ResponsiveNavigation />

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
        <main className="flex-1 overflow-y-auto p-8 bg-base-100">
          <div className="max-w-7xl mx-auto">
            {/* Hero Section */}
            <div className="text-center mb-12">
              <div className="inline-flex items-center justify-center w-20 h-20 bg-gradient-to-br from-accent to-error rounded-full mb-6">
                <Sparkles className="w-10 h-10 text-accent-content" />
              </div>
              <h1 className="text-4xl font-bold text-base-content mb-4">
                Power Up Your Creativity
              </h1>
              <p className="text-xl text-base-content/60 max-w-2xl mx-auto">
                Purchase credits to unlock unlimited AI-powered try-on
                generations
              </p>
            </div>

            {/* Current Balance Card */}
            <div className="bg-gradient-to-r from-accent to-error rounded-2xl p-8 text-accent-content mb-12 shadow-xl">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-accent-content/80 text-xl font-bold mb-2">
                    Your Current Balance
                  </p>
                  <div className="flex items-baseline space-x-3">
                    <h2 className="text-5xl font-bold">{balance}</h2>
                    <span className="text-2xl text-accent-content/80">
                      credits
                    </span>
                  </div>
                  <p className="text-accent-content/80 text-sm mt-2">
                    ≈ {balance} AI generations remaining
                  </p>
                </div>
                <div className="text-right">
                  <Zap
                    className={`w-16 h-16 text-accent-content/80 mb-2 ${
                      refreshing ? "animate-spin" : ""
                    }`}
                  />
                  <button
                    onClick={fetchCreditBalance}
                    disabled={refreshing}
                    className="text-sm text-accent-content/80 hover:text-accent-content transition-all border-2 border-accent-content/30 hover:border-accent-content/80 px-3 py-1 rounded-md disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {refreshing ? "Refreshing..." : "Refresh"}
                  </button>
                </div>
              </div>
            </div>

            {/* Success Message */}
            {successMessage && (
              <div className="bg-success/10 border border-success rounded-lg p-4 mb-8">
                <div className="flex items-center space-x-2">
                  <CheckCircle2 className="w-5 h-5 text-success" />
                  <p className="text-success font-medium">{successMessage}</p>
                </div>
              </div>
            )}

            {/* Error Message */}
            {error && (
              <div className="bg-error/10 border border-error rounded-lg p-4 mb-8">
                <div className="flex items-center space-x-2">
                  <svg
                    className="w-5 h-5 text-error"
                    fill="currentColor"
                    viewBox="0 0 20 20"
                  >
                    <path
                      fillRule="evenodd"
                      d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z"
                      clipRule="evenodd"
                    />
                  </svg>
                  <p className="text-error font-medium">{error}</p>
                </div>
              </div>
            )}

            {/* Credit Packs Grid */}
            <div className="mb-12">
              <h2 className="text-2xl font-bold text-base-content mb-6">
                Choose Your Pack
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                {CREDIT_PACKS.map((pack) => (
                  <div
                    key={pack.id}
                    className={`relative bg-base-200 rounded-xl border-2 p-6 transition-all hover:shadow-xl ${
                      pack.popular
                        ? "border-accent shadow-lg scale-105"
                        : "border-base-300 hover:border-accent"
                    }`}
                  >
                    {/* Badge */}
                    {pack.badge && (
                      <div className="absolute -top-3 left-1/2 transform -translate-x-1/2">
                        <span className="inline-flex items-center px-4 py-1 bg-gradient-to-r from-accent to-error text-accent-content text-xs font-semibold rounded-full shadow-lg">
                          {pack.badge}
                        </span>
                      </div>
                    )}

                    {/* Pack Header */}
                    <div className="text-center mb-6 mt-2">
                      <h3 className="text-xl font-bold text-base-content mb-2">
                        {pack.name}
                      </h3>
                      <div className="flex items-baseline justify-center space-x-1">
                        <span className="text-3xl font-bold text-base-content">
                          {pack.credits}
                        </span>
                        <span className="text-base-content/60">credits</span>
                      </div>
                      <div className="mt-3">
                        <span className="text-2xl font-bold text-accent">
                          {formatVND(pack.price)}
                        </span>
                        {pack.priceUSD && (
                          <span className="text-sm text-base-content/60 block mt-1">
                            ≈ ${pack.priceUSD} USD
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Features */}
                    <ul className="space-y-3 mb-6">
                      {pack.features.map((feature, index) => (
                        <li key={index} className="flex items-start space-x-2">
                          <CheckCircle2 className="w-5 h-5 text-accent flex-shrink-0 mt-0.5" />
                          <span className="text-sm text-base-content/80">
                            {feature}
                          </span>
                        </li>
                      ))}
                    </ul>

                    {/* Purchase Button */}
                    <button
                      onClick={() => handlePurchase(pack)}
                      disabled={loading && purchasingPackId === pack.id}
                      className={`w-full py-3 px-6 rounded-lg font-semibold transition-all duration-200 hover:scale-105 ${
                        pack.popular
                          ? "bg-gradient-to-r from-accent to-error text-accent-content hover:shadow-lg"
                          : "bg-base-300 text-base-content hover:bg-base-300/80"
                      } ${
                        loading && purchasingPackId === pack.id
                          ? "opacity-50 cursor-not-allowed"
                          : ""
                      }`}
                    >
                      {loading && purchasingPackId === pack.id ? (
                        <div className="flex items-center justify-center space-x-2">
                          <div className="animate-spin rounded-full h-4 w-4 border-2 border-current border-t-transparent"></div>
                          <span>Processing...</span>
                        </div>
                      ) : (
                        "Purchase Now"
                      )}
                    </button>
                  </div>
                ))}
              </div>
            </div>

            {/* Recent Transactions */}
            {recentTransactions.length > 0 && (
              <div className="bg-base-200 rounded-xl border border-base-300 p-6 shadow-sm">
                <div className="flex items-center justify-between mb-6">
                  <h3 className="text-xl font-bold text-base-content">
                    Recent Transactions
                  </h3>
                  <Clock className="w-5 h-5 text-base-content/40" />
                </div>
                <div className="space-y-4">
                  {recentTransactions.map((transaction) => (
                    <div
                      key={transaction.id}
                      className="flex items-center justify-between p-4 bg-base-100 rounded-lg"
                    >
                      <div className="flex items-center space-x-4">
                        <div
                          className={`w-10 h-10 rounded-full flex items-center justify-center ${
                            transaction.amount > 0
                              ? "bg-success/10"
                              : "bg-error/10"
                          }`}
                        >
                          {transaction.amount > 0 ? (
                            <TrendingUp className="w-5 h-5 text-success" />
                          ) : (
                            <Zap className="w-5 h-5 text-error" />
                          )}
                        </div>
                        <div>
                          <p className="font-medium text-base-content">
                            {transaction.description}
                          </p>
                          <p className="text-sm text-base-content/60">
                            {formatDate(transaction.createdAt)}
                          </p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p
                          className={`text-lg font-semibold ${
                            transaction.amount > 0
                              ? "text-success"
                              : "text-error"
                          }`}
                        >
                          {transaction.amount > 0 ? "+" : ""}
                          {transaction.amount}
                        </p>
                        <p className="text-xs text-base-content/60">
                          {transaction.type}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Payment Modal */}
            {showPaymentModal && paymentResult && (
              <div
                className="fixed inset-0 bg-black bg-opacity-50 backdrop-blur-sm flex items-center justify-center z-50 p-4"
                onClick={() => setShowPaymentModal(false)}
              >
                <div
                  className="bg-base-200 rounded-xl shadow-2xl w-full max-w-md p-8 border border-base-300"
                  onClick={(e) => e.stopPropagation()}
                >
                  <div className="text-center">
                    <div className="mx-auto w-16 h-16 bg-accent/10 rounded-full flex items-center justify-center mb-4">
                      <Rocket className="w-8 h-8 text-accent" />
                    </div>
                    <h3 className="text-xl font-semibold text-base-content mb-2">
                      Payment Link Created!
                    </h3>
                    <p className="text-base-content/60 text-sm mb-6">
                      A payment window has been opened. Complete your payment to
                      receive credits.
                    </p>

                    <div className="bg-base-100 rounded-lg p-4 mb-6 text-left border border-base-300">
                      <p className="text-xs text-base-content/60 mb-2">
                        Order Code:
                      </p>
                      <p className="font-mono text-sm font-semibold text-base-content mb-4">
                        {paymentResult.orderCode}
                      </p>
                      <p className="text-xs text-base-content/60 mb-2">
                        Amount:
                      </p>
                      <p className="text-lg font-bold text-accent">
                        {formatVND(paymentResult.amount)}
                      </p>
                    </div>

                    <div className="flex space-x-3">
                      <button
                        onClick={() => setShowPaymentModal(false)}
                        className="flex-1 px-4 py-3 bg-base-300 text-base-content rounded-lg hover:bg-base-300/80 transition-colors font-medium"
                      >
                        Close
                      </button>
                      <button
                        onClick={() => {
                          if (paymentResult.checkoutUrl) {
                            window.open(paymentResult.checkoutUrl, "_blank");
                          }
                        }}
                        className="flex-1 px-4 py-3 bg-gradient-to-r from-accent to-error text-accent-content rounded-lg hover:shadow-lg transition-all font-medium hover:scale-105"
                      >
                        Open Payment
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </main>
      </div>
    </div>
  );
}
