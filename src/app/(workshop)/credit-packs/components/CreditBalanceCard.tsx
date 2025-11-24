import { Zap } from "lucide-react";

interface CreditBalanceCardProps {
  balance: number;
  onRefresh: () => void;
  refreshing: boolean;
}

export function CreditBalanceCard({
  balance,
  onRefresh,
  refreshing,
}: CreditBalanceCardProps) {
  return (
    <div className="bg-gradient-to-r from-accent to-error rounded-2xl p-8 text-accent-content mb-12 shadow-xl">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-accent-content/80 text-xl font-bold mb-2">
            Your Current Balance
          </p>
          <div className="flex items-baseline space-x-3">
            <h2 className="text-5xl font-bold">{balance}</h2>
            <span className="text-2xl text-accent-content/80">credits</span>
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
            onClick={onRefresh}
            disabled={refreshing}
            className="text-sm text-accent-content/80 hover:text-accent-content transition-all border-2 border-accent-content/30 hover:border-accent-content/80 px-3 py-1 rounded-md disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {refreshing ? "Refreshing..." : "Refresh"}
          </button>
        </div>
      </div>
    </div>
  );
}
