"use client";
import React, { useRef, useState, useEffect } from "react";

// Path to worker.js in public folder (copy your worker.js there)
const WORKER_PATH = "/worker.js";

// Example image URL (can be replaced)
const EXAMPLE_URL =
  "https://huggingface.co/datasets/Xenova/transformers.js-docs/resolve/main/corgi.jpg";

// Types
interface Point {
  point: [number, number];
  label: 0 | 1; // 1 = positive, 0 = negative
}

const SegmentAnythingPage = () => {
  const [status, setStatus] = useState("Loading...");
  const [imageData, setImageData] = useState<string | null>(null);
  const [mask, setMask] = useState<ImageData | null>(null);
  const [points, setPoints] = useState<Point[]>([]);
  const [isEncoded, setIsEncoded] = useState(false);
  const [isDecoding, setIsDecoding] = useState(false);
  const [modelReady, setModelReady] = useState(false);
  const [scores, setScores] = useState<number[] | null>(null);
  const [lastMask, setLastMask] = useState<ImageData | null>(null);
  const [worker, setWorker] = useState<Worker | null>(null);
  const [multiMaskMode, setMultiMaskMode] = useState(false);
  const [imageDims, setImageDims] = useState<{ w: number; h: number } | null>(
    null
  );

  const fileInputRef = useRef<HTMLInputElement>(null);
  const maskCanvasRef = useRef<HTMLCanvasElement>(null);
  const imageContainerRef = useRef<HTMLDivElement>(null);

  // Load worker
  useEffect(() => {
    const w = new Worker(WORKER_PATH, { type: "module" });
    setWorker(w);
    return () => w.terminate();
  }, []);

  // Worker message handler
  useEffect(() => {
    if (!worker) return;
    worker.onmessage = (e) => {
      const { type, data } = e.data;
      if (type === "ready") {
        setModelReady(true);
        setStatus("Ready");
      } else if (type === "segment_result") {
        if (data === "start") setStatus("Extracting image embedding...");
        else {
          setStatus("Embedding extracted!");
          setIsEncoded(true);
        }
      } else if (type === "decode_result") {
        setIsDecoding(false);
        if (!isEncoded) return;
        const { mask: maskObj, scores } = data;
        setScores(scores);
        // Draw mask - using original demo approach
        if (maskCanvasRef.current && maskObj && maskObj.data) {
          const canvas = maskCanvasRef.current;
          const ctx = canvas.getContext("2d")!;

          // Set canvas size to match mask dimensions (same as image)
          if (
            canvas.width !== maskObj.width ||
            canvas.height !== maskObj.height
          ) {
            canvas.width = maskObj.width;
            canvas.height = maskObj.height;
          }

          // Create image data at mask size
          const imageData = ctx.createImageData(canvas.width, canvas.height);

          // Find best mask
          const numMasks = scores.length;
          let bestIdx = 0;
          for (let i = 1; i < numMasks; ++i) {
            if (scores[i] > scores[bestIdx]) bestIdx = i;
          }

          // Fill mask with color
          const pixelData = imageData.data;
          for (let i = 0; i < pixelData.length; i += 4) {
            const pixelIndex = i / 4;
            if (maskObj.data[numMasks * pixelIndex + bestIdx] === 1) {
              pixelData[i] = 0; // red
              pixelData[i + 1] = 114; // green
              pixelData[i + 2] = 189; // blue
              pixelData[i + 3] = 255; // alpha
            }
          }

          // Draw image data to canvas
          ctx.putImageData(imageData, 0, 0);
          setLastMask(imageData);
          setStatus(`Segment score: ${scores[bestIdx].toFixed(2)}`);
        }
      }
    };
  }, [worker, isEncoded]);

  // Handle image upload
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      setImageData(ev.target?.result as string);
      setIsEncoded(false);
      setPoints([]);
      setMask(null);
      setScores(null);
      setStatus("Ready");
      // Reset file input so the same file can be uploaded again
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    };
    reader.readAsDataURL(file);
  };

  // Handle example image
  const handleExample = () => {
    setImageData(EXAMPLE_URL);
    setIsEncoded(false);
    setPoints([]);
    setMask(null);
    setScores(null);
    setStatus("Ready");
  };

  // Send image to worker for embedding
  useEffect(() => {
    if (worker && imageData) {
      setStatus("Loading model...");
      worker.postMessage({ type: "segment", data: imageData });
      setIsEncoded(false);
      setPoints([]);
      setMask(null);
      setScores(null);
    }
  }, [imageData, worker]);

  // Add point on image click
  const handleImageClick = (
    e: React.MouseEvent<HTMLDivElement, MouseEvent>
  ) => {
    if (!isEncoded || !imageDims) return;
    const rect = (e.target as HTMLDivElement).getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width;
    const y = (e.clientY - rect.top) / rect.height;
    const label = e.button === 2 ? 0 : 1;
    setPoints((prev) => [...prev, { point: [x, y], label }]);
    setMultiMaskMode(true);
  };

  // Send decode request to worker when points change
  useEffect(() => {
    if (worker && isEncoded && points.length > 0) {
      setIsDecoding(true);
      worker.postMessage({ type: "decode", data: points });
    }
  }, [points, isEncoded, worker]);

  // Get image dimensions
  useEffect(() => {
    if (!imageData) return;
    const img = new window.Image();
    img.onload = () => {
      setImageDims({ w: img.width, h: img.height });
      console.log("Image loaded:", img.width, "x", img.height);
    };
    img.src = imageData;
  }, [imageData]);

  // Reset all
  const handleReset = () => {
    setImageData(null);
    setIsEncoded(false);
    setPoints([]);
    setMask(null);
    setScores(null);
    setStatus("Ready");
    if (worker) worker.postMessage({ type: "reset" });
  };

  // Clear points and mask
  const handleClear = () => {
    setPoints([]);
    setMask(null);
    setScores(null);
    if (maskCanvasRef.current)
      maskCanvasRef.current
        .getContext("2d")
        ?.clearRect(
          0,
          0,
          maskCanvasRef.current.width,
          maskCanvasRef.current.height
        );
  };

  // Download cut-out
  const handleCut = async () => {
    if (!lastMask || !imageData || !imageDims) return;
    const img = new window.Image();
    img.crossOrigin = "anonymous";
    img.onload = async () => {
      const w = imageDims.w,
        h = imageDims.h;
      const imageCanvas = document.createElement("canvas");
      imageCanvas.width = w;
      imageCanvas.height = h;
      const imageCtx = imageCanvas.getContext("2d")!;
      imageCtx.drawImage(img, 0, 0, w, h);
      const imagePixelData = imageCtx.getImageData(0, 0, w, h);
      const cutCanvas = document.createElement("canvas");
      cutCanvas.width = w;
      cutCanvas.height = h;
      const cutCtx = cutCanvas.getContext("2d")!;
      const cutPixelData = cutCtx.getImageData(0, 0, w, h);
      for (let i = 3; i < lastMask.data.length; i += 4) {
        if (lastMask.data[i] > 0) {
          for (let j = 0; j < 4; ++j) {
            const offset = i - j;
            cutPixelData.data[offset] = imagePixelData.data[offset];
          }
        }
      }
      cutCtx.putImageData(cutPixelData, 0, 0);
      const link = document.createElement("a");
      link.download = "cut-image.png";
      link.href = cutCanvas.toDataURL();
      link.click();
    };
    img.src = imageData;
  };

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div
        className="mx-auto p-4 bg-white rounded-lg shadow"
        style={{ width: "fit-content", maxWidth: "90%" }}
      >
        <h1 className="text-2xl font-bold mb-4">Segment Anything Demo</h1>
        <div className="mb-4 flex gap-2">
          <input
            type="file"
            accept=".png,.jpg,.jpeg,.webp,.bmp,.avif"
            ref={fileInputRef}
            style={{ display: "none" }}
            onChange={handleFileChange}
          />
          <button
            className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
            onClick={() => fileInputRef.current?.click()}
          >
            Upload Image
          </button>
          <button
            className="px-4 py-2 bg-green-600 text-white rounded hover:bg-green-700"
            onClick={handleExample}
          >
            Use Example
          </button>
          <button
            className="px-4 py-2 bg-gray-600 text-white rounded hover:bg-gray-700"
            onClick={handleReset}
          >
            Reset
          </button>
          <button
            className="px-4 py-2 bg-yellow-600 text-white rounded hover:bg-yellow-700"
            onClick={handleClear}
            disabled={points.length === 0}
          >
            Clear Points
          </button>
          <button
            className="px-4 py-2 bg-purple-600 text-white rounded hover:bg-purple-700"
            onClick={handleCut}
            disabled={!lastMask}
          >
            Cut Mask
          </button>
        </div>
        <div className="mb-2 text-sm text-gray-700">{status}</div>

        {/* Image preview container - outside parent, responsive to image size */}
        {imageData && imageDims ? (
          <div
            className="relative mx-auto border rounded bg-gray-100"
            style={{
              width: "fit-content",
              maxWidth: "100%",
            }}
          >
            <div
              ref={imageContainerRef}
              style={{
                backgroundImage: `url(${imageData})`,
                backgroundSize: "contain",
                backgroundRepeat: "no-repeat",
                backgroundPosition: "center",
                width: imageDims.w > 800 ? "800px" : `${imageDims.w}px`,
                height:
                  imageDims.w > 800
                    ? `${(800 / imageDims.w) * imageDims.h}px`
                    : `${imageDims.h}px`,
                position: "relative",
                cursor: isEncoded ? "crosshair" : "not-allowed",
              }}
              onClick={handleImageClick}
              onContextMenu={(e) => e.preventDefault()}
            >
              {/* Points overlay */}
              {points.map((pt, idx) => (
                <span
                  key={idx}
                  style={{
                    position: "absolute",
                    left: `${pt.point[0] * 100}%`,
                    top: `${pt.point[1] * 100}%`,
                    transform: "translate(-50%, -50%)",
                    color: pt.label === 1 ? "#0072bd" : "#e53e3e",
                    fontWeight: "bold",
                    fontSize: 24,
                    pointerEvents: "none",
                  }}
                >
                  {pt.label === 1 ? "★" : "✖"}
                </span>
              ))}
              {/* Mask canvas overlay */}
              <canvas
                ref={maskCanvasRef}
                style={{
                  position: "absolute",
                  left: 0,
                  top: 0,
                  width: "100%",
                  height: "100%",
                  pointerEvents: "none",
                }}
              />
            </div>
          </div>
        ) : (
          <div
            className="relative border rounded bg-gray-100 flex items-center justify-center mx-auto"
            style={{ minHeight: 320, width: "100%", maxWidth: "800px" }}
          >
            <div className="text-center text-gray-400">
              <svg
                className="mx-auto h-16 w-16 text-gray-300 mb-4"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
                />
              </svg>
              <p className="text-lg">Upload an image or use the example</p>
            </div>
          </div>
        )}
        <div className="mt-4 text-xs text-gray-500">
          Left click = positive point (★), right click = negative point (✖).
          <br />
          Upload your own image or use the example. Add points, then cut out the
          mask!
        </div>
      </div>
    </div>
  );
};

export default SegmentAnythingPage;
