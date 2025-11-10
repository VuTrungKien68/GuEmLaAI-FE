"use client";

import React, { useRef, useEffect, useState } from "react";
import {
  Eraser,
  RotateCcw,
  RotateCw,
  RotateCcwSquare,
  Trash2,
  Check,
  X,
} from "lucide-react";

interface ImageEditorProps {
  imageUrl: string;
  onSave: (imageData: string) => void;
  onCancel: () => void;
}

export default function ImageEditor({
  imageUrl,
  onSave,
  onCancel,
}: ImageEditorProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const canvasContainerRef = useRef<HTMLDivElement>(null);
  const [canvas, setCanvas] = useState<HTMLCanvasElement | null>(null);
  const [ctx, setCtx] = useState<CanvasRenderingContext2D | null>(null);
  const [isErasing, setIsErasing] = useState(false);
  const [eraserSize, setEraserSize] = useState(20);
  const [isDrawing, setIsDrawing] = useState(false);
  const [history, setHistory] = useState<ImageData[]>([]);
  const [historyStep, setHistoryStep] = useState(-1);
  const [image, setImage] = useState<HTMLImageElement | null>(null);
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 });

  // Initialize canvas
  useEffect(() => {
    if (!canvasRef.current) return;

    const canvasElement = canvasRef.current;
    const canvasCtx = canvasElement.getContext("2d");

    if (!canvasCtx) return;

    setCanvas(canvasElement);
    setCtx(canvasCtx);

    // Load and draw image
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      // Scale canvas to fit image proportionally
      const maxWidth = 800;
      const maxHeight = 600;
      const scale = Math.min(maxWidth / img.width, maxHeight / img.height);

      canvasElement.width = img.width * scale;
      canvasElement.height = img.height * scale;

      // Create a temporary canvas to check if image has transparency
      const tempCanvas = document.createElement("canvas");
      tempCanvas.width = img.width;
      tempCanvas.height = img.height;
      const tempCtx = tempCanvas.getContext("2d");
      if (tempCtx) {
        tempCtx.drawImage(img, 0, 0);
        const imageData = tempCtx.getImageData(0, 0, img.width, img.height);
        const data = imageData.data;

        // Check if image has transparency (any pixel with alpha < 255)
        let hasTransparency = false;
        for (let i = 3; i < data.length; i += 4) {
          if (data[i] < 255) {
            hasTransparency = true;
            break;
          }
        }

        // Only fill background if image has NO transparency
        if (!hasTransparency) {
          canvasCtx.fillStyle = "#f3f4f6";
          canvasCtx.fillRect(0, 0, canvasElement.width, canvasElement.height);
        }
      }

      canvasCtx.drawImage(img, 0, 0, canvasElement.width, canvasElement.height);

      setImage(img);

      // Save initial state to history
      const imageData = canvasCtx.getImageData(
        0,
        0,
        canvasElement.width,
        canvasElement.height
      );
      setHistory([imageData]);
      setHistoryStep(0);
    };

    img.src = imageUrl;

    return () => {
      // Cleanup
    };
  }, [imageUrl]);

  // Save canvas state to history
  const saveToHistory = () => {
    if (!canvas || !ctx) return;
    const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const newHistory = history.slice(0, historyStep + 1);
    newHistory.push(imageData);
    setHistory(newHistory);
    setHistoryStep(newHistory.length - 1);
  };

  // Handle mouse down
  const handleMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!isErasing || !canvas || !ctx) return;

    setIsDrawing(true);

    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    erase(x, y);
  };

  // Handle touch start
  const handleTouchStart = (e: React.TouchEvent<HTMLCanvasElement>) => {
    if (!isErasing || !canvas || !ctx) return;

    setIsDrawing(true);

    const rect = canvas.getBoundingClientRect();
    const touch = e.touches[0];
    const x = touch.clientX - rect.left;
    const y = touch.clientY - rect.top;

    erase(x, y);
  };

  // Handle mouse move
  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    setMousePos({
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
    });

    if (!isDrawing || !isErasing || !canvas || !ctx) return;

    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    erase(x, y);
  };

  // Handle touch move
  const handleTouchMove = (e: React.TouchEvent<HTMLCanvasElement>) => {
    if (!isDrawing || !isErasing || !canvas || !ctx) return;

    e.preventDefault(); // Prevent default scrolling behavior

    const rect = e.currentTarget.getBoundingClientRect();
    const touch = e.touches[0];
    const x = touch.clientX - rect.left;
    const y = touch.clientY - rect.top;

    setMousePos({
      x,
      y,
    });

    erase(x, y);
  };

  // Handle mouse up
  const handleMouseUp = () => {
    if (isDrawing && isErasing) {
      setIsDrawing(false);
      saveToHistory();
    }
  };

  // Handle touch end
  const handleTouchEnd = () => {
    if (isDrawing && isErasing) {
      setIsDrawing(false);
      saveToHistory();
    }
  };

  // Erase function using circular brush
  const erase = (x: number, y: number) => {
    if (!ctx || !canvas) return;

    const scale = canvas.width / canvas.offsetWidth;
    const scaledX = x * scale;
    const scaledY = y * scale;
    const scaledSize = (eraserSize / 2) * scale;

    // Use circular erase instead of square
    ctx.save();
    ctx.beginPath();
    ctx.arc(scaledX, scaledY, scaledSize, 0, Math.PI * 2);
    ctx.clip();
    ctx.clearRect(
      scaledX - scaledSize,
      scaledY - scaledSize,
      scaledSize * 2,
      scaledSize * 2
    );
    ctx.restore();
  };

  // Toggle eraser mode
  const toggleEraser = () => {
    if (isErasing) {
      setIsErasing(false);
      setIsDrawing(false);
    } else {
      setIsErasing(true);
    }
  };

  // Undo action
  const handleUndo = () => {
    if (historyStep <= 0 || !ctx || !canvas) return;

    const newStep = historyStep - 1;
    ctx.putImageData(history[newStep], 0, 0);
    setHistoryStep(newStep);
  };

  // Redo action
  const handleRedo = () => {
    if (historyStep >= history.length - 1 || !ctx || !canvas) return;

    const newStep = historyStep + 1;
    ctx.putImageData(history[newStep], 0, 0);
    setHistoryStep(newStep);
  };

  // Reset to original
  const handleReset = () => {
    if (!ctx || !canvas || history.length === 0) return;
    ctx.putImageData(history[0], 0, 0);
    setHistoryStep(0);
  };

  // Clear canvas
  const handleClear = () => {
    if (!ctx || !canvas) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    saveToHistory();
  };

  // Save and export
  const handleSave = () => {
    if (!canvas) return;
    const imageData = canvas.toDataURL("image/png");
    onSave(imageData);
  };

  return (
    <div className="w-full bg-white flex flex-col h-full">
      {/* Toolbar */}
      <div className="flex flex-nowrap gap-2 sm:gap-3 items-center overflow-x-auto bg-gradient-to-r from-gray-50 to-gray-100 p-3 sm:p-4 border-b border-gray-200">
        {/* Eraser Toggle */}
        <button
          onClick={toggleEraser}
          className={`p-2 rounded-lg transition-all flex items-center justify-center flex-shrink-0 ${
            isErasing
              ? "bg-red-600 text-white shadow-md"
              : "bg-blue-600 text-white hover:bg-blue-700 shadow-md"
          }`}
          title={isErasing ? "Stop Erasing" : "Start Erasing"}
        >
          <Eraser className="w-5 h-5" />
        </button>

        {/* Divider */}
        <div className="h-6 border-l border-gray-300 flex-shrink-0"></div>

        {/* Eraser Size Control - Show only when erasing */}
        {isErasing && (
          <>
            <div className="flex items-center gap-2 bg-white px-2 sm:px-3 py-1 rounded-lg flex-shrink-0 border border-gray-200">
              <svg
                className="w-4 h-4 text-gray-600 flex-shrink-0"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M7 21a4 4 0 01-4-4V5a2 2 0 012-2h4a2 2 0 012 2v12a4 4 0 01-4 4zm0 0h12a2 2 0 002-2v-4a2 2 0 00-2-2h-2.343M11 7.343l1.657-1.657a2 2 0 012.828 0l2.829 2.829a2 2 0 010 2.828l-8.486 8.485M7 17h.01"
                />
              </svg>
              <input
                type="range"
                min="5"
                max="100"
                value={eraserSize}
                onChange={(e) => setEraserSize(Number(e.target.value))}
                className="w-16 sm:w-20 h-2 bg-gray-300 rounded-lg appearance-none cursor-pointer flex-shrink-0"
              />
              <span className="text-xs sm:text-sm font-semibold text-gray-700 w-5 text-right flex-shrink-0">
                {eraserSize}
              </span>
            </div>
            <div className="h-6 border-l border-gray-300 flex-shrink-0"></div>
          </>
        )}

        {/* History Controls */}
        <button
          onClick={handleUndo}
          disabled={historyStep <= 0}
          className="p-2 bg-gray-500 text-white rounded-lg hover:bg-gray-600 disabled:opacity-50 disabled:cursor-not-allowed transition-all flex items-center justify-center flex-shrink-0 shadow-md"
          title="Undo"
        >
          <RotateCcw className="w-5 h-5" />
        </button>

        <button
          onClick={handleRedo}
          disabled={historyStep >= history.length - 1}
          className="p-2 bg-gray-500 text-white rounded-lg hover:bg-gray-600 disabled:opacity-50 disabled:cursor-not-allowed transition-all flex items-center justify-center flex-shrink-0 shadow-md"
          title="Redo"
        >
          <RotateCw className="w-5 h-5" />
        </button>

        {/* Reset */}
        <button
          onClick={handleReset}
          className="p-2 bg-yellow-500 text-white rounded-lg hover:bg-yellow-600 transition-all flex items-center justify-center flex-shrink-0 shadow-md"
          title="Reset to original"
        >
          <RotateCcwSquare className="w-5 h-5" />
        </button>

        {/* Clear */}
        <button
          onClick={handleClear}
          className="p-2 bg-red-500 text-white rounded-lg hover:bg-red-600 transition-all flex items-center justify-center flex-shrink-0 shadow-md"
          title="Clear all"
        >
          <Trash2 className="w-5 h-5" />
        </button>
      </div>

      {/* Canvas Container */}
      <div
        ref={canvasContainerRef}
        className="flex-1 bg-gray-50 overflow-auto flex items-center justify-center p-3 sm:p-4"
      >
        <div className="bg-white rounded-lg border border-gray-200 shadow-sm overflow-hidden max-w-full max-h-full">
          <canvas
            ref={canvasRef}
            className="block max-w-full max-h-full"
            style={{
              cursor: isErasing
                ? `url('data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="${
                    eraserSize * 2
                  }" height="${eraserSize * 2}" viewBox="0 0 ${
                    eraserSize * 2
                  } ${
                    eraserSize * 2
                  }"><circle cx="${eraserSize}" cy="${eraserSize}" r="${eraserSize}" fill="none" stroke="rgba(220,38,38,0.6)" stroke-width="2"/></svg>') ${eraserSize} ${eraserSize}, auto`
                : "default",
              touchAction: "none", // Prevent default touch behaviors
            }}
            onMouseDown={handleMouseDown}
            onMouseMove={handleMouseMove}
            onMouseUp={handleMouseUp}
            onMouseLeave={handleMouseUp}
            onTouchStart={handleTouchStart}
            onTouchMove={handleTouchMove}
            onTouchEnd={handleTouchEnd}
          />
        </div>
      </div>

      {/* Action Buttons Footer */}
      <div className="flex justify-end gap-2 sm:gap-3 p-4 sm:p-6 border-t bg-gray-50">
        <button
          onClick={onCancel}
          className="px-4 sm:px-6 py-2 bg-gray-300 text-gray-800 rounded-lg hover:bg-gray-400 transition-colors text-sm sm:text-base font-medium"
        >
          Cancel
        </button>
        <button
          onClick={handleSave}
          className="px-4 sm:px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors flex items-center gap-2 text-sm sm:text-base font-medium shadow-md"
        >
          <Check className="w-5 h-5" />
          <span className="hidden sm:inline">Save Edit</span>
          <span className="sm:hidden">Save</span>
        </button>
      </div>
    </div>
  );
}
