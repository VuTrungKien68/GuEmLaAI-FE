"use client";

import React from "react";

interface EmptyDayPanelProps {
  onAddData?: () => void;
}

const EmptyDayPanel: React.FC<EmptyDayPanelProps> = ({ onAddData }) => {
  return (
    <div className="bg-base-200 p-6 rounded-2xl shadow-sm border border-base-300 flex flex-col items-center justify-center min-h-96">
      <div className="text-center">
        <p className="text-2xl font-bold text-base-content mb-2">
          Track today's outfit
        </p>
        <p className="text-base-content/60">Plan tomorrow's</p>
        {onAddData && (
          <button
            onClick={onAddData}
            className="mt-6 px-6 py-2 bg-gradient-to-r from-accent to-error text-accent-content rounded-lg hover:shadow-lg transition-all"
          >
            Add Items / Outfit / Event
          </button>
        )}
      </div>
    </div>
  );
};

export default EmptyDayPanel;
