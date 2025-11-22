/**
 * HistoryModal Component
 *
 * Modal for displaying generation history
 */

import React from "react";
import { AnimatePresence, motion } from "framer-motion";
import HistoryPanel from "./HistoryPanel";
import { HistoryBoardImage } from "../../../types/board";

interface HistoryModalProps {
  isOpen: boolean;
  onClose: () => void;
  historyImages: HistoryBoardImage[];
  isLoading: boolean;
  onRefresh: () => void;
  onImageClick: (image: HistoryBoardImage) => void;
}

const HistoryModal: React.FC<HistoryModalProps> = ({
  isOpen,
  onClose,
  historyImages,
  isLoading,
  onRefresh,
  onImageClick,
}) => {
  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
        >
          <motion.div
            className="bg-base-100 rounded-lg shadow-2xl w-[90vw] h-[80vh] max-w-6xl flex flex-col"
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.9, opacity: 0 }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between p-4 border-b border-base-300">
              <h2 className="text-2xl font-bold">Generation History</h2>
              <button
                onClick={onClose}
                className="btn btn-sm btn-circle btn-ghost"
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  className="h-6 w-6"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M6 18L18 6M6 6l12 12"
                  />
                </svg>
              </button>
            </div>
            <div className="flex-1 overflow-hidden">
              <HistoryPanel
                historyImages={historyImages}
                isLoading={isLoading}
                onRefresh={onRefresh}
                onImageClick={onImageClick}
              />
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default HistoryModal;
