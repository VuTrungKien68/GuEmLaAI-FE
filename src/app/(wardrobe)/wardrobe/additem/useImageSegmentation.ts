import { useRef, useState, useEffect } from "react";
import { Point } from "./itemDataUtils";

export const useImageSegmentation = () => {
  const imageContainerRef = useRef<HTMLDivElement>(null);
  const [showSegment, setShowSegment] = useState(false);
  const [segmentStatus, setSegmentStatus] = useState("Loading...");
  const [points, setPoints] = useState<Point[]>([]);
  const [isEncoded, setIsEncoded] = useState(false);
  const [isDecoding, setIsDecoding] = useState(false);
  const [modelReady, setModelReady] = useState(false);
  const [scores, setScores] = useState<number[] | null>(null);
  const [lastMask, setLastMask] = useState<ImageData | null>(null);
  const [worker, setWorker] = useState<Worker | null>(null);
  const [imageDims, setImageDims] = useState<{ w: number; h: number } | null>(null);
  const [segmentedOutput, setSegmentedOutput] = useState<string | null>(null);
  const [aiResult, setAiResult] = useState<string | null>(null);
  const [aiError, setAiError] = useState<string | null>(null);
  const [isAIProcessing, setIsAIProcessing] = useState(false);

  // Preload states
  const [isPreloading, setIsPreloading] = useState(false);
  const [preloadProgress, setPreloadProgress] = useState(0);
  const [preloadMessage, setPreloadMessage] = useState("");
  const [hasPreloaded, setHasPreloaded] = useState(false);

  // Initialize worker
  useEffect(() => {
    const workerInstance = new Worker("/worker.js", { type: 'module' });
    setWorker(workerInstance);

    workerInstance.onmessage = (e) => {
      const { type, data } = e.data;

      switch (type) {
        case "modelReady":
          setModelReady(true);
          setSegmentStatus("Model ready for segmentation");
          break;
        case "preloadProgress":
          setPreloadProgress(data.progress);
          setPreloadMessage(data.message);
          break;
        case "preloadComplete":
          setIsPreloading(false);
          setHasPreloaded(true);
          setPreloadProgress(100);
          setPreloadMessage("Model preloaded successfully!");
          break;
        case "encoded":
          setIsEncoded(true);
          setSegmentStatus("Image encoded. Click to mark garment areas.");
          break;
        case "decoding":
          setIsDecoding(true);
          setSegmentStatus("Processing segmentation...");
          break;
        case "mask":
          setLastMask(data.mask);
          setScores(data.scores);
          setIsDecoding(false);
          setSegmentStatus("Segmentation complete. Click 'Generate Segment' to apply.");
          break;
        case "error":
          setSegmentStatus(`Error: ${data.message}`);
          setIsDecoding(false);
          break;
      }
    };

    return () => {
      workerInstance.terminate();
    };
  }, []);

  // Handle image click for segmentation
  const handleImageClick = (event: React.MouseEvent<HTMLDivElement>) => {
    if (!isEncoded || !imageContainerRef.current) return;

    const rect = imageContainerRef.current.getBoundingClientRect();
    const x = (event.clientX - rect.left) / rect.width;
    const y = (event.clientY - rect.top) / rect.height;

    // Determine label based on mouse button (left = positive, right = negative)
    const label = event.button === 0 ? 1 : 0;

    const newPoint: Point = { point: [x, y], label };
    setPoints(prev => [...prev, newPoint]);

    // Send point to worker
    if (worker) {
      worker.postMessage({ type: "addPoint", data: newPoint });
    }
  };

  // Generate segment from mask
  const handleGenerateSegment = () => {
    if (!lastMask || !imageDims) return;

    const canvas = document.createElement("canvas");
    canvas.width = imageDims.w;
    canvas.height = imageDims.h;
    const ctx = canvas.getContext("2d");

    if (ctx) {
      // Create mask image
      const maskCanvas = document.createElement("canvas");
      maskCanvas.width = lastMask.width;
      maskCanvas.height = lastMask.height;
      const maskCtx = maskCanvas.getContext("2d");
      if (maskCtx) {
        maskCtx.putImageData(lastMask, 0, 0);

        // Scale mask to original image size
        ctx.drawImage(maskCanvas, 0, 0, imageDims.w, imageDims.h);

        // Get mask data
        const maskData = ctx.getImageData(0, 0, imageDims.w, imageDims.h);

        // Apply mask to original image (assuming we have the original image data)
        // This is a simplified version - you'd need the original image data
        const outputCanvas = document.createElement("canvas");
        outputCanvas.width = imageDims.w;
        outputCanvas.height = imageDims.h;
        const outputCtx = outputCanvas.getContext("2d");

        if (outputCtx) {
          // For now, just create a simple masked output
          // In a real implementation, you'd composite the original image with the mask
          outputCtx.putImageData(maskData, 0, 0);
          setSegmentedOutput(outputCanvas.toDataURL());
          setShowSegment(false);
        }
      }
    }
  };

  // Reset segmentation
  const resetSegmentation = () => {
    setShowSegment(false);
    setPoints([]);
    setIsEncoded(false);
    setLastMask(null);
    setScores(null);
    setSegmentedOutput(null);
    if (worker) worker.postMessage({ type: "reset" });
  };

  // Preload model
  const handlePreloadModel = () => {
    if (!worker || isPreloading) return;
    setIsPreloading(true);
    setPreloadProgress(0);
    setPreloadMessage("Starting preload...");
    worker.postMessage({ type: "preload" });
  };

  return {
    imageContainerRef,
    showSegment,
    setShowSegment,
    segmentStatus,
    setSegmentStatus,
    points,
    isEncoded,
    isDecoding,
    modelReady,
    scores,
    lastMask,
    worker,
    imageDims,
    setImageDims,
    segmentedOutput,
    setSegmentedOutput,
    aiResult,
    aiError,
    setAiError,
    isAIProcessing,
    setIsAIProcessing,
    isPreloading,
    preloadProgress,
    preloadMessage,
    hasPreloaded,
    handleImageClick,
    handleGenerateSegment,
    resetSegmentation,
    handlePreloadModel,
  };
};