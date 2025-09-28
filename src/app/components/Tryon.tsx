"use client";

import { useState } from "react";

export default function TryOnPage() {
  // const [cloth, setCloth] = useState<string | null>(null);
  // const [model, setModel] = useState<string | null>(null);
  const [result, setResult] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [model, setModel] = useState<string | null>(null);
  const [shirt, setShirt] = useState<string | null>(null);
  const [pant, setPant] = useState<string | null>(null);

  const handleUpload = (
    e: React.ChangeEvent<HTMLInputElement>,
    type: "model" | "shirt" | "pant"
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (type === "model") setModel(reader.result as string);
      if (type === "shirt") setShirt(reader.result as string);
      if (type === "pant") setPant(reader.result as string);
    };
    reader.readAsDataURL(file);
  };

  const handleTryOn = async () => {
    const images = [model, shirt, pant].filter(Boolean); // send only non-null

    setLoading(true);
    setError(null);
    setResult(null);

    try {
      const response = await fetch(
        "https://localhost:7016/api/Workshop/multiTryOn",
        {
          method: "POST",
          mode: "cors",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            images,
            prompt:
              "Make the person wear the clothes. Keep the background unchanged.",
          }),
        }
      );

      const data = await response.json();
      if (data.imageBase64) {
        setResult(`data:image/png;base64,${data.imageBase64}`);
      } else {
        setResult(data.text || "No image returned");
      }
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-base-200 flex flex-col items-center p-8">
      <h1 className="text-2xl font-bold mb-6 text-black">Virtual Try-On</h1>

      {/* Input boxes */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 w-full max-w-4xl mb-8">
        {/* Model input */}
        <div className="card bg-base-100 shadow p-4 h-64 flex flex-col items-center justify-center">
          <p className="font-semibold mb-2">Model Image</p>
          {model ? (
            <img src={model} alt="model" className="max-h-48 object-contain" />
          ) : (
            <input
              type="file"
              accept="image/*"
              onChange={(e) => handleUpload(e, "model")}
              className="file-input file-input-bordered w-full max-w-xs"
            />
          )}
        </div>

        {/* Shirt input */}
        <div className="card bg-base-100 shadow p-4 h-64 flex flex-col items-center justify-center">
          <p className="font-semibold mb-2">Shirt Image</p>
          {shirt ? (
            <img src={shirt} alt="shirt" className="max-h-48 object-contain" />
          ) : (
            <input
              type="file"
              accept="image/*"
              onChange={(e) => handleUpload(e, "shirt")}
              className="file-input file-input-bordered w-full max-w-xs"
            />
          )}
        </div>

        {/* Pant input */}
        <div className="card bg-base-100 shadow p-4 h-64 flex flex-col items-center justify-center">
          <p className="font-semibold mb-2">Pant Image</p>
          {pant ? (
            <img src={pant} alt="pant" className="max-h-48 object-contain" />
          ) : (
            <input
              type="file"
              accept="image/*"
              onChange={(e) => handleUpload(e, "pant")}
              className="file-input file-input-bordered w-full max-w-xs"
            />
          )}
        </div>
      </div>

      {/* Try On button */}
      <button
        className={`btn btn-primary mb-8 ${loading ? "loading" : ""}`}
        onClick={handleTryOn}
        disabled={!shirt || !pant || !model || loading}
      >
        {loading ? "Processing..." : "Try On"}
      </button>

      {/* Output box */}
      <div className="card bg-base-100 shadow p-4 w-full max-w-2xl h-80 flex items-center justify-center">
        {error && <p className="text-red-500">{error}</p>}
        {!error && result && (
          <img src={result} alt="result" className="max-h-72 object-contain" />
        )}
        {!error && !result && (
          <p className="text-gray-500">Your try-on result will appear here</p>
        )}
      </div>
    </div>
  );
}
