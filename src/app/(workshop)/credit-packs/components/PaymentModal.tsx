import { useState } from "react";
import {
  Rocket,
  Clock,
  CheckCircle2,
  Copy,
} from "lucide-react";
import { CreatePaymentResult } from "../../../types/credit";

interface PaymentModalProps {
  isOpen: boolean;
  paymentResult: CreatePaymentResult | null;
  onClose: () => void;
}

export function PaymentModal({
  isOpen,
  paymentResult,
  onClose,
}: PaymentModalProps) {
  const [copiedField, setCopiedField] = useState<string | null>(null);

  if (!isOpen || !paymentResult) return null;

  const formatVND = (amount: number) => {
    return new Intl.NumberFormat("vi-VN", {
      style: "currency",
      currency: "VND",
    }).format(amount);
  };

  const copyToClipboard = async (text: string, field: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedField(field);
      setTimeout(() => setCopiedField(null), 2000);
    } catch (err) {
      console.error("Failed to copy:", err);
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-70 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-base-200 rounded-xl shadow-2xl w-full max-w-4xl border border-base-300 overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-base-300 bg-gradient-to-r from-accent/10 to-error/10">
          <div className="flex items-center space-x-3">
            <div className="w-12 h-12 bg-accent rounded-full flex items-center justify-center">
              <Rocket className="w-6 h-6 text-accent-content" />
            </div>
            <div>
              <h3 className="text-xl font-bold text-base-content">
                Scan QR Code to Pay
              </h3>
              <p className="text-sm text-base-content/70">
                Order #{paymentResult.orderCode}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="btn btn-sm btn-circle btn-ghost hover:bg-error/20"
          >
            ✕
          </button>
        </div>

        {/* Payment Content */}
        <div className="p-6">
          <div className="grid md:grid-cols-2 gap-6">
            {/* QR Code Section */}
            <div className="flex flex-col items-center justify-center bg-base-100 p-8 rounded-xl border-2 border-base-300">
              <div className="mb-4 bg-white p-4 rounded-lg">
                <img
                  src={`https://img.vietqr.io/image/${paymentResult.bin}-${
                    paymentResult.accountNumber
                  }-compact2.jpg?amount=${
                    paymentResult.amount
                  }&addInfo=${encodeURIComponent(
                    paymentResult.description
                  )}&accountName=${encodeURIComponent(
                    paymentResult.accountName
                  )}`}
                  alt="Payment QR Code"
                  className="w-64 h-64 object-contain"
                />
              </div>
              <p className="text-sm text-center text-base-content/60 mb-2">
                Scan with your banking app
              </p>
              <p className="text-xs text-center text-base-content/50">
                Credits will be added automatically after payment
              </p>
            </div>

            {/* Payment Details Section */}
            <div className="space-y-4">
              <div>
                <h4 className="text-lg font-semibold text-base-content mb-3">
                  Payment Details
                </h4>

                {/* Amount */}
                <div className="bg-gradient-to-r from-accent to-error p-4 rounded-lg mb-4">
                  <p className="text-sm text-accent-content/80 mb-1">
                    Amount to Pay
                  </p>
                  <p className="text-3xl font-bold text-accent-content">
                    {formatVND(paymentResult.amount)}
                  </p>
                </div>

                {/* Bank Details */}
                <div className="space-y-3">
                  <div className="bg-base-100 p-3 rounded-lg border border-base-300">
                    <p className="text-xs text-base-content/60 mb-1">Bank</p>
                    <div className="flex items-center justify-between">
                      <p className="font-semibold text-base-content">
                        {paymentResult.accountName}
                      </p>
                    </div>
                  </div>

                  <div className="bg-base-100 p-3 rounded-lg border border-base-300">
                    <p className="text-xs text-base-content/60 mb-1">
                      Account Number
                    </p>
                    <div className="flex items-center justify-between">
                      <p className="font-mono text-base-content font-semibold">
                        {paymentResult.accountNumber}
                      </p>
                      <button
                        onClick={() =>
                          copyToClipboard(paymentResult.accountNumber, "account")
                        }
                        className="btn btn-xs btn-ghost"
                      >
                        {copiedField === "account" ? (
                          <CheckCircle2 className="w-4 h-4 text-success" />
                        ) : (
                          <Copy className="w-4 h-4" />
                        )}
                      </button>
                    </div>
                  </div>

                  <div className="bg-base-100 p-3 rounded-lg border border-base-300">
                    <p className="text-xs text-base-content/60 mb-1">
                      Transfer Content
                    </p>
                    <div className="flex items-center justify-between">
                      <p className="font-mono text-sm text-base-content">
                        {paymentResult.description}
                      </p>
                      <button
                        onClick={() =>
                          copyToClipboard(
                            paymentResult.description,
                            "description"
                          )
                        }
                        className="btn btn-xs btn-ghost"
                      >
                        {copiedField === "description" ? (
                          <CheckCircle2 className="w-4 h-4 text-success" />
                        ) : (
                          <Copy className="w-4 h-4" />
                        )}
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              {/* Instructions */}
              <div className="bg-info/10 border border-info/20 rounded-lg p-4">
                <h5 className="font-semibold text-base-content mb-2 flex items-center space-x-2">
                  <Clock className="w-4 h-4" />
                  <span>Payment Instructions</span>
                </h5>
                <ol className="text-sm text-base-content/80 space-y-1 list-decimal list-inside">
                  <li>Open your banking app</li>
                  <li>Scan the QR code or enter details manually</li>
                  <li>Confirm the payment information</li>
                  <li>Complete the transaction</li>
                  <li>
                    Credits will be added automatically (usually within seconds)
                  </li>
                </ol>
                <div className="mt-3 p-2 bg-success/10 border border-success/20 rounded text-xs text-base-content/70">
                  💡 You can close this window after payment. Check your
                  notifications or refresh your balance.
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-base-300 bg-base-300/50 flex items-center justify-between">
          <div className="text-sm text-base-content/60">
            Payment will expire in 10 minutes
          </div>
          <button onClick={onClose} className="btn btn-ghost btn-sm">
            Cancel Payment
          </button>
        </div>
      </div>
    </div>
  );
}
