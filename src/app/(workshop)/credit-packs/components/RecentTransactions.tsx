import { Clock, TrendingUp, Zap } from "lucide-react";
import { CreditTransaction } from "../../../types/credit";

interface RecentTransactionsProps {
  transactions: CreditTransaction[];
}

export function RecentTransactions({ transactions }: RecentTransactionsProps) {
  if (transactions.length === 0) return null;

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  return (
    <div className="bg-base-200 rounded-xl border border-base-300 p-6 shadow-sm">
      <div className="flex items-center justify-between mb-6">
        <h3 className="text-xl font-bold text-base-content">
          Recent Transactions
        </h3>
        <Clock className="w-5 h-5 text-base-content/40" />
      </div>
      <div className="space-y-4">
        {transactions.map((transaction) => (
          <div
            key={transaction.id}
            className="flex items-center justify-between p-4 bg-base-100 rounded-lg"
          >
            <div className="flex items-center space-x-4">
              <div
                className={`w-10 h-10 rounded-full flex items-center justify-center ${
                  transaction.amount > 0 ? "bg-success/10" : "bg-error/10"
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
                  transaction.amount > 0 ? "text-success" : "text-error"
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
  );
}
