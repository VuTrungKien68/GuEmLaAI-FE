"use client";

import React, {
  useState,
  useEffect,
  useRef,
  useCallback,
  useMemo,
} from "react";
import { AnimatePresence, motion } from "framer-motion";
import { DotsVerticalIcon } from "../icons";
import { cn } from "../utils/classNames";

interface CompareProps {
  firstImage?: string;
  secondImage?: string;
  className?: string;
  firstImageClassName?: string;
  secondImageClassname?: string;
  initialSliderPercentage?: number;
  slideMode?: "hover" | "drag";
  showHandlebar?: boolean;
  autoplay?: boolean;
  autoplayDuration?: number;
}

const SparklesCore = () => (
  <div className="h-full w-full rounded-full bg-gradient-to-r from-white/70 via-white/10 to-white/70 opacity-90 blur-[1px] animate-[pulse_2s_ease-in-out_infinite]" />
);

export const Compare: React.FC<CompareProps> = ({
  firstImage = "",
  secondImage = "",
  className,
  firstImageClassName,
  secondImageClassname,
  initialSliderPercentage = 50,
  slideMode = "hover",
  showHandlebar = true,
  autoplay = false,
  autoplayDuration = 5000,
}) => {
  const [sliderXPercent, setSliderXPercent] = useState(initialSliderPercentage);
  const [isDragging, setIsDragging] = useState(false);
  const sliderRef = useRef<HTMLDivElement>(null);
  const autoplayRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const startAutoplay = useCallback(() => {
    if (!autoplay) return;

    const animate = () => {
      const progress =
        ((Date.now() / autoplayDuration) % 2) < 1
          ? ((Date.now() % autoplayDuration) / autoplayDuration) * 100
          : (1 - ((Date.now() % autoplayDuration) / autoplayDuration)) * 100;
      setSliderXPercent(progress);
      autoplayRef.current = setTimeout(animate, 16);
    };

    animate();
  }, [autoplay, autoplayDuration]);

  const stopAutoplay = useCallback(() => {
    if (autoplayRef.current) {
      clearTimeout(autoplayRef.current);
      autoplayRef.current = null;
    }
  }, []);

  useEffect(() => {
    startAutoplay();
    return () => stopAutoplay();
  }, [startAutoplay, stopAutoplay]);

  const handleStart = useCallback(() => {
    if (slideMode === "drag") {
      setIsDragging(true);
    }
    if (autoplay) {
      stopAutoplay();
    }
  }, [slideMode, autoplay, stopAutoplay]);

  const handleEnd = useCallback(() => {
    if (slideMode === "drag") {
      setIsDragging(false);
    }
    if (autoplay) {
      startAutoplay();
    }
  }, [slideMode, autoplay, startAutoplay]);

  const calculatePercent = useCallback(
    (clientX: number) => {
      if (!sliderRef.current) return;
      const rect = sliderRef.current.getBoundingClientRect();
      const x = clientX - rect.left;
      const percent = (x / rect.width) * 100;
      setSliderXPercent(Math.max(0, Math.min(100, percent)));
    },
    []
  );

  const handleMouseMove = useCallback(
    (event: React.MouseEvent) => {
      if (slideMode === "hover" || (slideMode === "drag" && isDragging)) {
        calculatePercent(event.clientX);
      }
    },
    [slideMode, isDragging, calculatePercent]
  );

  const handleTouchMove = useCallback(
    (event: React.TouchEvent) => {
      if (slideMode === "hover" || (slideMode === "drag" && isDragging)) {
        calculatePercent(event.touches[0].clientX);
      }
    },
    [slideMode, isDragging, calculatePercent]
  );

  const cursorClass = useMemo(
    () =>
      slideMode === "drag"
        ? isDragging
          ? "cursor-grabbing"
          : "cursor-grab"
        : "cursor-col-resize",
    [slideMode, isDragging]
  );

  return (
    <div
      ref={sliderRef}
      className={cn("relative h-[400px] w-[400px] overflow-hidden", className)}
      onMouseMove={handleMouseMove}
      onMouseLeave={() => {
        setIsDragging(false);
        if (!autoplay) {
          setSliderXPercent(initialSliderPercentage);
        }
      }}
      onTouchMove={handleTouchMove}
      onMouseDown={handleStart}
      onMouseUp={handleEnd}
      onTouchStart={() => {
        handleStart();
        if (!autoplay) stopAutoplay();
      }}
      onTouchEnd={() => {
        handleEnd();
        if (!autoplay) startAutoplay();
      }}
      style={{ cursor: cursorClass }}
    >
      <AnimatePresence initial={false}>
        <motion.div
          className="absolute top-0 z-30 h-full w-px bg-gradient-to-b from-transparent via-indigo-500 to-transparent"
          style={{ left: `${sliderXPercent}%` }}
          transition={{ duration: 0 }}
        >
          <div className="absolute -left-12 top-1/2 h-full w-24 -translate-y-1/2 bg-gradient-to-r from-indigo-400/50 via-transparent to-transparent blur-3xl" />
          <div className="absolute -right-6 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/80 shadow-md">
            <SparklesCore />
          </div>
          {showHandlebar && (
            <div className="absolute -right-2.5 top-1/2 flex h-5 w-5 -translate-y-1/2 items-center justify-center rounded-md border border-gray-300/80 bg-white">
              <DotsVerticalIcon className="h-4 w-4 text-black" />
            </div>
          )}
        </motion.div>
      </AnimatePresence>

      <div className="pointer-events-none relative z-20 h-full w-full overflow-hidden">
        <AnimatePresence initial={false}>
          {firstImage ? (
            <motion.div
              className={cn(
                "absolute inset-0 z-20 h-full w-full select-none overflow-hidden rounded-2xl",
                firstImageClassName
              )}
              style={{ clipPath: `inset(0 ${100 - sliderXPercent}% 0 0)` }}
              transition={{ duration: 0 }}
            >
              <img
                alt="first image"
                src={firstImage}
                className="absolute inset-0 h-full w-full select-none rounded-2xl object-cover"
                draggable={false}
              />
            </motion.div>
          ) : null}
        </AnimatePresence>
      </div>

      <AnimatePresence initial={false}>
        {secondImage ? (
          <motion.img
            className={cn(
              "absolute top-0 left-0 z-[19] h-full w-full select-none rounded-2xl object-cover",
              secondImageClassname
            )}
            alt="second image"
            src={secondImage}
            draggable={false}
          />
        ) : null}
      </AnimatePresence>
    </div>
  );
};
