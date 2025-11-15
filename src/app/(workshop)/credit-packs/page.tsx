"use client";

import { Header } from "../../components";
import ResponsiveNavigation from "../../components/ResponsiveNavigation";
import { Sparkles } from "lucide-react";
import { CREDIT_PACKS } from "./constants";
import {
  CreditBalanceCard,
  CreditPackCard,
  PaymentModal,
  RecentTransactions,
  AlertMessage,
} from "./components";
import { useCreditPacks } from "./hooks/useCreditPacks";
import { useSidebar } from "../../contexts/SidebarContext";

export default function CreditPacksPage() {
  const {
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
  } = useCreditPacks();

  const { isMinimized } = useSidebar();

  return (
    <div
      className={`flex flex-col h-screen bg-base-100 transition-all duration-300 ${
        isMinimized ? "lg:pl-16" : "lg:pl-64"
      }`}
    >
      {/* Header */}
      <Header />

      {/* Main Content Area */}
      <div className="flex-1 overflow-auto relative">
        {/* Responsive Navigation */}
        <ResponsiveNavigation />

        {/* Main Content */}
        <main className="p-8 bg-base-100">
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
            <CreditBalanceCard
              balance={balance}
              onRefresh={fetchCreditBalance}
              refreshing={refreshing}
            />

            {/* Success Message */}
            {successMessage && (
              <AlertMessage type="success" message={successMessage} />
            )}

            {/* Error Message */}
            {error && <AlertMessage type="error" message={error} />}

            {/* Credit Packs Grid */}
            <div className="mb-12">
              <h2 className="text-2xl font-bold text-base-content mb-6">
                Choose Your Pack
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                {CREDIT_PACKS.map((pack) => (
                  <CreditPackCard
                    key={pack.id}
                    pack={pack}
                    onPurchase={handlePurchase}
                    loading={loading}
                    isPurchasing={purchasingPackId === pack.id}
                  />
                ))}
              </div>
            </div>

            {/* Recent Transactions */}
            <RecentTransactions transactions={recentTransactions} />

            {/* Payment Modal */}
            <PaymentModal
              isOpen={isPaymentOpen}
              paymentResult={paymentResult}
              onClose={handleClosePayment}
            />
          </div>
        </main>
      </div>
    </div>
  );
}
