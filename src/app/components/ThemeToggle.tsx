"use client";

import React, { Suspense } from "react";
import { Moon, Sun } from "lucide-react";
import { useTheme } from "../contexts/ThemeContext";

const ThemeToggleContent: React.FC = () => {
  const { theme, toggleTheme } = useTheme();
  const [isSpinning, setIsSpinning] = React.useState(false);

  const handleClick = () => {
    setIsSpinning(true);
    toggleTheme();
    // Remove spinning class after animation completes
    setTimeout(() => setIsSpinning(false), 600);
  };

  return (
    <button
      onClick={handleClick}
      className="relative inline-flex items-center justify-center w-10 h-10 rounded-lg bg-dark-tertiary hover:bg-dark-tertiary/80 text-text-secondary hover:text-text-primary transition-all duration-200 hover:scale-110"
      aria-label="Toggle theme"
      title={`Switch to ${theme === "dark" ? "light" : "dark"} mode`}
    >
      {theme === "dark" ? (
        <Sun
          size={20}
          className={`text-accent-gold transition-transform duration-200 ${
            isSpinning ? "rotate-360-spin" : ""
          }`}
        />
      ) : (
        <Moon
          size={20}
          className={`text-accent-cyan transition-transform duration-200 ${
            isSpinning ? "rotate-360-spin" : ""
          }`}
        />
      )}
    </button>
  );
};

const ThemeToggle: React.FC = () => {
  return (
    <Suspense
      fallback={
        <div className="w-10 h-10 rounded-lg bg-dark-tertiary animate-pulse" />
      }
    >
      <ThemeToggleContent />
    </Suspense>
  );
};

export default ThemeToggle;
