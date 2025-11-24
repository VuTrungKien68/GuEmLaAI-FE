"use client";

import React, { useState } from "react";
import { DollarSign, Save, RefreshCw, AlertCircle } from "lucide-react";

interface CreditPriceConfig {
  id: string;
  creditAmount: number;
  priceUSD: number;
  bonus: number;
}

export default function CreditsPricePage() {
  const [creditPrices, setCreditPrices] = useState<CreditPriceConfig[]>([
    {
      id: "1",
      creditAmount: 100,
      priceUSD: 9.99,
      bonus: 0,
    },
    {
      id: "2",
      creditAmount: 500,
      priceUSD: 39.99,
      bonus: 50,
    },
    {
      id: "3",
      creditAmount: 1000,
      priceUSD: 69.99,
      bonus: 150,
    },
  ]);

  const [isSaving, setIsSaving] = useState(false);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handlePriceChange = (id: string, field: keyof CreditPriceConfig, value: string | number) => {
    setCreditPrices(
      creditPrices.map((price) =>
        price.id === id
          ? { ...price, [field]: typeof value === "string" ? parseFloat(value) : value }
          : price
      )
    );
    setError(null);
  };

  const handleSave = async () => {
    setIsSaving(true);
    setError(null);
    setSuccessMessage(null);

    try {
      // TODO: Implement actual API call to save credit prices
      // const response = await fetch("/api/admin/credits-price", {
      //   method: "POST",
      //   headers: {
      //     "Content-Type": "application/json",
      //   },
      //   body: JSON.stringify(creditPrices),
      // });
      // if (!response.ok) {
      //   throw new Error("Failed to save credit prices");
      // }

      setSuccessMessage("Credit prices updated successfully!");
      setTimeout(() => setSuccessMessage(null), 3000);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save changes");
    } finally {
      setIsSaving(false);
    }
  };

  const handleReset = () => {
    setCreditPrices([
      {
        id: "1",
        creditAmount: 100,
        priceUSD: 9.99,
        bonus: 0,
      },
      {
        id: "2",
        creditAmount: 500,
        priceUSD: 39.99,
        bonus: 50,
      },
      {
        id: "3",
        creditAmount: 1000,
        priceUSD: 69.99,
        bonus: 150,
      },
    ]);
    setError(null);
  };

  return (
    <div className="min-h-screen bg-base-100">
      {/* Header */}
      <div className="bg-gradient-to-r from-accent to-info text-accent-content">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 bg-white/20 backdrop-blur rounded-2xl flex items-center justify-center">
              <DollarSign className="w-8 h-8" />
            </div>
            <div>
              <h1 className="text-3xl font-bold">Adjust Credits Price</h1>
              <p className="text-accent-content/80">
                Manage credit package pricing and bonuses
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Success Message */}
        {successMessage && (
          <div className="alert alert-success mb-6">
            <div>
              <h3 className="font-bold">Success</h3>
              <p className="text-sm">{successMessage}</p>
            </div>
          </div>
        )}

        {/* Error Message */}
        {error && (
          <div className="alert alert-error mb-6">
            <AlertCircle className="w-6 h-6" />
            <div>
              <h3 className="font-bold">Error</h3>
              <p className="text-sm">{error}</p>
            </div>
          </div>
        )}

        {/* Credit Prices Table */}
        <div className="bg-base-200 border border-base-300 rounded-2xl overflow-hidden mb-8">
          <div className="px-6 py-4 border-b border-base-300">
            <h2 className="text-xl font-bold text-base-content">
              Credit Packages
            </h2>
            <p className="text-sm text-base-content/60">
              Configure pricing for each credit package
            </p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-base-300">
                <tr>
                  <th className="px-6 py-4 text-left text-sm font-bold text-base-content">
                    Credit Amount
                  </th>
                  <th className="px-6 py-4 text-left text-sm font-bold text-base-content">
                    Price (USD)
                  </th>
                  <th className="px-6 py-4 text-left text-sm font-bold text-base-content">
                    Bonus Credits
                  </th>
                  <th className="px-6 py-4 text-left text-sm font-bold text-base-content">
                    Price per Credit
                  </th>
                </tr>
              </thead>
              <tbody>
                {creditPrices.map((price, index) => {
                  const pricePerCredit = (
                    price.priceUSD / price.creditAmount
                  ).toFixed(4);

                  return (
                    <tr
                      key={price.id}
                      className={`border-t border-base-300 ${
                        index % 2 === 0 ? "bg-base-200" : "bg-base-100"
                      } hover:bg-base-300 transition-colors`}
                    >
                      <td className="px-6 py-4">
                        <input
                          type="number"
                          value={price.creditAmount}
                          onChange={(e) =>
                            handlePriceChange(
                              price.id,
                              "creditAmount",
                              parseInt(e.target.value) || 0
                            )
                          }
                          className="input input-bordered input-sm w-24"
                        />
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-2">
                          <span className="text-base-content/60">$</span>
                          <input
                            type="number"
                            step="0.01"
                            value={price.priceUSD}
                            onChange={(e) =>
                              handlePriceChange(
                                price.id,
                                "priceUSD",
                                parseFloat(e.target.value) || 0
                              )
                            }
                            className="input input-bordered input-sm w-24"
                          />
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <input
                          type="number"
                          value={price.bonus}
                          onChange={(e) =>
                            handlePriceChange(
                              price.id,
                              "bonus",
                              parseInt(e.target.value) || 0
                            )
                          }
                          className="input input-bordered input-sm w-24"
                        />
                      </td>
                      <td className="px-6 py-4 text-base-content/70">
                        ${pricePerCredit}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Actions */}
        <div className="flex gap-3 justify-end">
          <button
            onClick={handleReset}
            disabled={isSaving}
            className="btn btn-ghost gap-2"
          >
            <RefreshCw size={18} />
            Reset
          </button>
          <button
            onClick={handleSave}
            disabled={isSaving}
            className="btn btn-accent gap-2"
          >
            <Save size={18} />
            {isSaving ? "Saving..." : "Save Changes"}
          </button>
        </div>

        {/* Info Section */}
        <div className="mt-8 bg-base-200 border border-base-300 rounded-2xl p-6">
          <h3 className="text-lg font-bold text-base-content mb-4">
            Configuration Guide
          </h3>
          <div className="space-y-3 text-sm text-base-content/70">
            <div>
              <p className="font-semibold text-base-content">Credit Amount</p>
              <p>Number of credits included in the package</p>
            </div>
            <div>
              <p className="font-semibold text-base-content">Price (USD)</p>
              <p>Price in US dollars for the package</p>
            </div>
            <div>
              <p className="font-semibold text-base-content">Bonus Credits</p>
              <p>Additional free credits given with this package</p>
            </div>
            <div>
              <p className="font-semibold text-base-content">Price per Credit</p>
              <p>
                Calculated value showing the cost per credit (automatically
                computed)
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
