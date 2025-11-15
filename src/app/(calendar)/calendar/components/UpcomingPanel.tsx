"use client";

import React, { useMemo, useState } from "react";
import { CalendarData, UpcomingEvent } from "../types";

interface UpcomingPanelProps {
  calendarData: CalendarData;
  currentDate: Date;
  onDateSelect: (date: Date) => void;
}

type UpcomingFilter = "item" | "outfit" | "event";

const UpcomingPanel: React.FC<UpcomingPanelProps> = ({
  calendarData,
  currentDate,
  onDateSelect,
}) => {
  const [activeFilters, setActiveFilters] = useState<
    Record<UpcomingFilter, boolean>
  >({
    item: true,
    outfit: true,
    event: true,
  });

  const toggleFilter = (filter: UpcomingFilter) => {
    setActiveFilters((prev) => ({
      ...prev,
      [filter]: !prev[filter],
    }));
  };

  const upcomingEvents = useMemo(() => {
    const events: UpcomingEvent[] = [];
    const today = new Date(currentDate);
    today.setHours(0, 0, 0, 0);

    for (let i = 1; i <= 7; i++) {
      // Look ahead 7 days
      const date = new Date(today);
      date.setDate(today.getDate() + i);

      const year = date.getFullYear();
      const month = (date.getMonth() + 1).toString().padStart(2, "0");
      const day = date.getDate().toString().padStart(2, "0");
      const dateKey = `${year}-${month}-${day}`;

      const dayData = calendarData[dateKey];

      if (dayData) {
        if (dayData.items.length > 0) {
          events.push({ date, content: "New item added", type: "item" });
        }
        if (dayData.outfit) {
          events.push({ date, content: "Outfit planned", type: "outfit" });
        }
        dayData.events.forEach((event) => {
          events.push({
            date,
            content: `${event.name}`,
            type: "event",
          });
        });
      }
    }

    const filteredEvents = events.filter((event) => activeFilters[event.type]);

    return filteredEvents.slice(0, 5); // Limit to 5 upcoming items for cleaner UI
  }, [calendarData, currentDate, activeFilters]);

  return (
    <div className="bg-base-200 p-6 rounded-2xl shadow-sm border border-base-300 h-full flex flex-col">
      <div className="flex justify-between items-center mb-4">
        <h2 className="text-xl font-bold text-base-content">Upcoming</h2>
        <div className="flex space-x-2">
          {(["item", "outfit", "event"] as UpcomingFilter[]).map((filter) => (
            <button
              key={filter}
              onClick={() => toggleFilter(filter)}
              className={`capitalize px-3 py-1 text-xs font-semibold rounded-full transition-colors duration-200 ${
                activeFilters[filter]
                  ? "bg-gradient-to-r from-accent to-error text-accent-content"
                  : "bg-base-300 text-base-content/60 hover:bg-base-300/80"
              }`}
            >
              {filter}s
            </button>
          ))}
        </div>
      </div>
      <div className="flex-grow overflow-y-auto pr-1 scrollbar-hide">
        {upcomingEvents.length > 0 ? (
          <div className="space-y-3">
            {upcomingEvents.map((item, index) => (
              <button
                key={index}
                onClick={() => onDateSelect(item.date)}
                className="w-full text-left p-3 border border-base-300 rounded-lg bg-base-100 transition-all duration-200 hover:bg-accent/10 hover:border-accent/50 hover:shadow-md flex items-center gap-4"
              >
                <div className="bg-base-300 text-base-content font-bold p-2 rounded-lg flex flex-col items-center w-12 flex-shrink-0 transition-colors duration-200 group-hover:bg-accent/20">
                  <span className="text-xs">
                    {item.date.toLocaleDateString("en-US", { month: "short" })}
                  </span>
                  <span className="text-lg">{item.date.getDate()}</span>
                </div>
                <div>
                  <p className="font-medium text-base-content">
                    {item.content}
                  </p>
                  <p className="text-sm text-base-content/60 capitalize">
                    {item.type}
                  </p>
                </div>
              </button>
            ))}
          </div>
        ) : (
          <div className="flex items-center justify-center h-full text-center text-base-content/40">
            <p>Nothing upcoming based on selected filters.</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default UpcomingPanel;
