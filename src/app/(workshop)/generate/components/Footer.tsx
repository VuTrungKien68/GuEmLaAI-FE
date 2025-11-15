"use client";

import React, { useState, useEffect } from "react";
import { AnimatePresence, motion } from "framer-motion";

const REMIX_SUGGESTIONS = [
  "Remix idea: Save outfits directly to your inspiration boards.",
  "Remix idea: Add accessories like bags or sunglasses.",
  "Remix idea: Offer a shareable lookbook for your clients.",
  "Remix idea: Let AI suggest complementary pieces from your wardrobe.",
  "Remix idea: Generate different vibe shots for campaign moodboards.",
];

interface FooterProps {
  isOnDressingScreen?: boolean;
}

const Footer: React.FC<FooterProps> = ({ isOnDressingScreen = false }) => {
  const [suggestionIndex, setSuggestionIndex] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setSuggestionIndex(
        (prevIndex) => (prevIndex + 1) % REMIX_SUGGESTIONS.length
      );
    }, 4000);

    return () => clearInterval(interval);
  }, []);

  return (
    <footer
      className={`fixed bottom-0 left-0 right-0 z-50 border-t border-base-300 bg-base-200/90 p-3 backdrop-blur-md ${
        isOnDressingScreen ? "hidden sm:block" : ""
      }`}
    >
      <div className="mx-auto flex max-w-7xl flex-col items-center justify-between px-4 text-xs text-base-content/60 sm:flex-row">
        <p>
          Virtual try-on by{" "}
          <span className="font-semibold text-base-content">Gu Em Là AI</span>
        </p>
        <div className="mt-1 flex h-4 items-center overflow-hidden sm:mt-0">
          <AnimatePresence mode="wait">
            <motion.p
              key={suggestionIndex}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.5, ease: "easeInOut" }}
              className="text-center sm:text-right"
            >
              {REMIX_SUGGESTIONS[suggestionIndex]}
            </motion.p>
          </AnimatePresence>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
