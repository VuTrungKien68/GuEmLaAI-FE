/**
 * LoadingOverlay Component
 * 
 * Full-screen loading overlay for mobile devices
 */

import React from "react";
import { AnimatePresence, motion } from "framer-motion";
import Spinner from "./Spinner";

interface LoadingOverlayProps {
  isVisible: boolean;
  message?: string;
}

const LoadingOverlay: React.FC<LoadingOverlayProps> = ({
  isVisible,
  message,
}) => {
  return (
    <AnimatePresence>
      {isVisible && (
        <motion.div
          className="fixed inset-0 z-50 flex items-center justify-center bg-base-100/80 backdrop-blur-md"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          <div className="flex flex-col items-center">
            <Spinner />
            {message && (
              <p className="mt-4 px-4 text-center text-lg text-base-content font-medium">
                {message}
              </p>
            )}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default LoadingOverlay;
