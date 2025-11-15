import { CheckCircle2 } from "lucide-react";
import { CreditPack } from "../../../types/credit";

interface CreditPackCardProps {
  pack: CreditPack;
  onPurchase: (pack: CreditPack) => void;
  loading: boolean;
  isPurchasing: boolean;
}

export function CreditPackCard({
  pack,
  onPurchase,
  loading,
  isPurchasing,
}: CreditPackCardProps) {
  const formatVND = (amount: number) => {
    return new Intl.NumberFormat("vi-VN", {
      style: "currency",
      currency: "VND",
    }).format(amount);
  };

  return (
    <div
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
            <span className="text-sm text-base-content/80">{feature}</span>
          </li>
        ))}
      </ul>

      {/* Purchase Button */}
      <button
        onClick={() => onPurchase(pack)}
        disabled={loading && isPurchasing}
        className={`w-full py-3 px-6 rounded-lg font-semibold transition-all duration-200 hover:scale-105 ${
          pack.popular
            ? "bg-gradient-to-r from-accent to-error text-accent-content hover:shadow-lg"
            : "bg-base-300 text-base-content hover:bg-base-300/80"
        } ${loading && isPurchasing ? "opacity-50 cursor-not-allowed" : ""}`}
      >
        {loading && isPurchasing ? (
          <div className="flex items-center justify-center space-x-2">
            <div className="animate-spin rounded-full h-4 w-4 border-2 border-current border-t-transparent"></div>
            <span>Processing...</span>
          </div>
        ) : (
          "Purchase Now"
        )}
      </button>
    </div>
  );
}
