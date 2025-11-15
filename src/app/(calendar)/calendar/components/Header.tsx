"use client";

import React from "react";
import { CloudSun } from "lucide-react";

interface HeaderProps {
  selectedDate: Date;
}

const Header: React.FC<HeaderProps> = ({ selectedDate }) => {
  const formattedDate = new Intl.DateTimeFormat("en-US", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(selectedDate);

  return (
    <header className="px-4 md:px-8 pt-6">
      <div className="flex justify-between items-center">
        <div className="flex items-center gap-3">
          <span className="text-3xl font-bold text-gray-700">73.4 F</span>
          <CloudSun size={36} className="text-yellow-500" />
        </div>
        <div className="text-right">
          <p className="text-xl font-semibold text-gray-600">{formattedDate}</p>
        </div>
      </div>
    </header>
  );
};

export default Header;
