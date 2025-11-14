import { useState, useEffect } from "react";
import { useAuth } from "../../../contexts/AuthContext";
import { API } from "../../../lib/api";
import {
  CreditPack,
  CreditTransaction,
  Payment,
  PaymentRequest,
  CreatePaymentResult,
} from "../../../types/credit";

export function useCreditPacks() {
  const { user, isAuthenticated } = useAuth();

  const [balance, setBalance] = useState<number>(0);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [purchasingPackId, setPurchasingPackId] = useState<string | null>(null);
  const [recentTransactions, setRecentTransactions] = useState<
    CreditTransaction[]
  >([]);
  const [recentPayments, setRecentPayments] = useState<Payment[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [isPaymentOpen, setIsPaymentOpen] = useState(false);
  const [paymentResult, setPaymentResult] = useState<CreatePaymentResult | null>(
    null
  );
  const [currentOrderCode, setCurrentOrderCode] = useState<number | null>(null);

  // Fetch credit balance on mount
  useEffect(() => {
    if (isAuthenticated) {
      fetchCreditBalance();
      fetchRecentTransactions();
      fetchRecentPayments();
    }
  }, [isAuthenticated]);

  // Light polling: Check payment status while modal is open
  // NOTE: This polls the DATABASE, not PayOS API directly (efficient!)
  // Backend has a background job to handle EXPIRED/CANCELLED payments
  // since PayOS webhooks typically only fire for successful payments
  useEffect(() => {
    if (!isPaymentOpen || !currentOrderCode) return;

    const pollInterval = setInterval(async () => {
      try {
        const token = localStorage.getItem("accessToken");
        if (!token) return;

        const paymentInfo = await API.Credit.getPaymentInfo(
          token,
          currentOrderCode
        );

        if (
          paymentInfo &&
          typeof paymentInfo === "object" &&
          "status" in paymentInfo
        ) {
          const status = (paymentInfo as { status: string }).status;

          if (status === "PAID") {
            clearInterval(pollInterval);
            setIsPaymentOpen(false);
            setSuccessMessage(`✅ Payment successful! Credits have been added.`);
            fetchCreditBalance();
            fetchRecentTransactions();
          } else if (status === "CANCELLED" || status === "EXPIRED") {
            clearInterval(pollInterval);
            setIsPaymentOpen(false);
          }
        }
      } catch (err) {
        console.error("Error checking payment status:", err);
      }
    }, 3000); // Check every 3 seconds

    return () => clearInterval(pollInterval);
  }, [isPaymentOpen, currentOrderCode]);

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
      const paymentRequest: PaymentRequest = {
        amount: pack.price,
        description: `${pack.credits} credits`,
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
      setCurrentOrderCode(result.orderCode);
      setIsPaymentOpen(true);
      setLoading(false);
      setPurchasingPackId(null);
    } catch (err) {
      const errorMessage =
        err instanceof Error ? err.message : "Failed to create payment";
      setError(errorMessage);
      console.error("Purchase error:", err);
      setLoading(false);
      setPurchasingPackId(null);
    }
  };

  const handleClosePayment = async () => {
    setIsPaymentOpen(false);
    setPurchasingPackId(null);
    setPaymentResult(null);
    setCurrentOrderCode(null);
  };

  return {
    balance,
    loading,
    refreshing,
    purchasingPackId,
    recentTransactions,
    error,
    successMessage,
    isPaymentOpen,
    paymentResult,
    fetchCreditBalance,
    handlePurchase,
    handleClosePayment,
  };
}
