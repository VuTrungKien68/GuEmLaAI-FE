"use client";

import React, { useState, useMemo, useEffect } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Cloud,
  CloudRain,
  Sun,
  CloudSnow,
} from "lucide-react";
import { useAuth } from "@/app/contexts/AuthContext";
import { getForecastByLocation, getUserLocation } from "@/app/lib/api/weather";
import { ForecastResponse, DailyForecast } from "@/app/types/weather";
import { CalendarData, UpcomingEvent } from "../types";

interface CalendarWithUpcomingProps {
  selectedDate: Date;
  onDateSelect: (date: Date) => void;
  calendarData: CalendarData;
  onForecastUpdate?: (forecast: DailyForecast | undefined) => void;
}

type UpcomingFilter = "item" | "outfit" | "event";

const CalendarWithUpcoming: React.FC<CalendarWithUpcomingProps> = ({
  selectedDate,
  onDateSelect,
  calendarData,
  onForecastUpdate,
}) => {
  const { user } = useAuth();
  const [displayDate, setDisplayDate] = useState(selectedDate);
  const [forecast, setForecast] = useState<ForecastResponse | null>(null);
  const [isLoadingForecast, setIsLoadingForecast] = useState(false);
  const [activeFilters, setActiveFilters] = useState<
    Record<UpcomingFilter, boolean>
  >({
    item: true,
    outfit: true,
    event: true,
  });

  // Sync displayDate with selectedDate when selectedDate changes
  useEffect(() => {
    setDisplayDate(selectedDate);
    // Update forecast for selected date
    if (onForecastUpdate && forecast) {
      const selectedForecast = getForecastForDate(selectedDate);
      onForecastUpdate(selectedForecast);
    }
  }, [selectedDate, onForecastUpdate, forecast]);

  // Load forecast data on component mount
  useEffect(() => {
    const loadForecast = async () => {
      if (!user?.accessToken) return;

      try {
        setIsLoadingForecast(true);
        const position = await getUserLocation();
        const { latitude, longitude } = position.coords;

        const forecastData = await getForecastByLocation(
          latitude,
          longitude,
          user.accessToken
        );

        setForecast(forecastData);
      } catch (error) {
        console.error("Error loading weather forecast:", error);
      } finally {
        setIsLoadingForecast(false);
      }
    };

    loadForecast();
  }, [user?.accessToken]);

  // Get all days in the current month
  const calendarDays = useMemo(() => {
    const year = displayDate.getFullYear();
    const month = displayDate.getMonth();

    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const daysInMonth = lastDay.getDate();
    const startingDayOfWeek = firstDay.getDay();

    const dates: (Date | null)[] = [];

    for (let i = startingDayOfWeek - 1; i >= 0; i--) {
      const date = new Date(year, month, -i);
      dates.push(date);
    }

    for (let i = 1; i <= daysInMonth; i++) {
      dates.push(new Date(year, month, i));
    }

    const remainingDays = 42 - dates.length;
    for (let i = 1; i <= remainingDays; i++) {
      dates.push(new Date(year, month + 1, i));
    }

    return dates;
  }, [displayDate]);

  // Get upcoming events
  const upcomingEvents = useMemo(() => {
    const events: UpcomingEvent[] = [];
    const today = new Date(selectedDate);
    today.setHours(0, 0, 0, 0);

    for (let i = 1; i <= 7; i++) {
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
    return filteredEvents.slice(0, 5);
  }, [calendarData, selectedDate, activeFilters]);

  const changeMonth = (direction: "prev" | "next") => {
    const newDate = new Date(displayDate);
    newDate.setMonth(newDate.getMonth() + (direction === "prev" ? -1 : 1));
    setDisplayDate(newDate);
  };

  const isSameDay = (d1: Date, d2: Date) =>
    d1.getFullYear() === d2.getFullYear() &&
    d1.getMonth() === d2.getMonth() &&
    d1.getDate() === d2.getDate();

  const isToday = (date: Date) => {
    const today = new Date();
    return isSameDay(date, today);
  };

  const isCurrentMonth = (date: Date) => {
    return date.getMonth() === displayDate.getMonth();
  };

  const formatDateForComparison = (date: Date) => {
    const year = date.getFullYear();
    const month = (date.getMonth() + 1).toString().padStart(2, "0");
    const day = date.getDate().toString().padStart(2, "0");
    return `${year}-${month}-${day}`;
  };

  const getForecastForDate = (date: Date): DailyForecast | undefined => {
    if (!forecast) {
      return undefined;
    }
    const dateStr = formatDateForComparison(date);

    const matchedForecast = forecast.dailyForecasts.find((f: DailyForecast) => {
      const forecastDate = f.date.split("T")[0];
      return forecastDate === dateStr;
    });

    return matchedForecast;
  };

  const toggleFilter = (filter: UpcomingFilter) => {
    setActiveFilters((prev) => ({
      ...prev,
      [filter]: !prev[filter],
    }));
  };

   const hasContentOnDate = (date: Date): boolean => {
    const dateStr = formatDateForComparison(date);
    const dayData = calendarData[dateStr];
    
    if (!dayData) return false;
    
    return (
      dayData.items.length > 0 ||
      dayData.outfit !== null ||
      dayData.events.length > 0
    );
  };

  const getContentIndicators = (date: Date): { hasItems: boolean; hasOutfit: boolean; hasEvents: boolean } => {
    const dateStr = formatDateForComparison(date);
    const dayData = calendarData[dateStr];
    
    if (!dayData) return { hasItems: false, hasOutfit: false, hasEvents: false };
    
    return {
      hasItems: dayData.items.length > 0,
      hasOutfit: dayData.outfit !== null,
      hasEvents: dayData.events.length > 0,
    };
  };


  const weekDays = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  const monthYear = displayDate.toLocaleDateString("en-US", {
    month: "long",
    year: "numeric",
  });

  return (
    <div className="bg-base-200 rounded-2xl shadow-sm border border-base-300 overflow-hidden flex flex-col h-full gap-0 p-4 md:p-6">
      {/* Calendar Section - Top */}
      <div className="flex-1 min-w-0 flex flex-col">
        <div className="flex items-center justify-between mb-4">
          <button
            onClick={() => changeMonth("prev")}
            className="p-2 rounded-lg hover:bg-base-300 transition-colors text-base-content"
            title="Previous month"
          >
            <ChevronLeft size={20} />
          </button>

          <h2 className="text-lg md:text-xl font-bold text-base-content text-center flex-1">
            {monthYear}
          </h2>

          <button
            onClick={() => changeMonth("next")}
            className="p-2 rounded-lg hover:bg-base-300 transition-colors text-base-content"
            title="Next month"
          >
            <ChevronRight size={20} />
          </button>
        </div>

        {/* Calendar Grid */}
        <div className="bg-base-100 rounded-lg border border-base-300 overflow-hidden flex-1 flex flex-col">
          {/* Weekday Headers */}
          <div className="grid grid-cols-7 gap-0 bg-base-200 border-b border-base-300">
            {weekDays.map((day) => (
              <div
                key={day}
                className="text-center py-2 font-semibold text-xs md:text-sm text-base-content"
              >
                {day}
              </div>
            ))}
          </div>

          {/* Calendar Days Grid */}
          <div className="grid grid-cols-7 gap-0 flex-1">
            {calendarDays.map((date, index) => {
              if (!date) return null;

              const isSelected = isSameDay(date, selectedDate);
              const isTodayDate = isToday(date);
              const isNotCurrentMonth = !isCurrentMonth(date);
              const dayForecast = getForecastForDate(date);
               const contentIndicators = getContentIndicators(date);
              const hasContent = hasContentOnDate(date);

              return (
                <button
                  key={index}
                  onClick={() => onDateSelect(date)}
                  className={`
                   p-1 md:p-2 border border-base-300 flex flex-col items-center justify-start gap-1 transition-all duration-200 ease-in-out text-xs md:text-sm relative
                    ${
                      isSelected
                        ? "bg-gradient-to-br from-accent to-error text-accent-content border-accent shadow-md"
                        : isTodayDate
                        ? "bg-base-content text-base-100 border-base-content ring-2 ring-base-content/30"
                        : isNotCurrentMonth
                        ? "bg-base-200 text-base-content/40 cursor-default"
                        : "bg-base-100 hover:bg-base-200 text-base-content"
                    }
                    ${!isNotCurrentMonth ? "cursor-pointer" : ""}
                  `}
                  disabled={isNotCurrentMonth}
                >
                  {/* Date number */}
                  <span className="font-bold leading-tight">
                    {date.getDate()}
                  </span>
                  {/* Content Indicator Dots */}
                  {hasContent && (
                    <div className="flex gap-0.5 justify-center">
                      {contentIndicators.hasItems && (
                        <div
                          className={`w-1.5 h-1.5 rounded-full transition-colors ${
                            isSelected || isTodayDate
                              ? "bg-accent-content/70"
                              : "bg-blue-500"
                          }`}
                          title="Has items"
                        />
                      )}
                      {contentIndicators.hasOutfit && (
                        <div
                          className={`w-1.5 h-1.5 rounded-full transition-colors ${
                            isSelected || isTodayDate
                              ? "bg-accent-content/70"
                              : "bg-purple-500"
                          }`}
                          title="Has outfit"
                        />
                      )}
                      {contentIndicators.hasEvents && (
                        <div
                          className={`w-1.5 h-1.5 rounded-full transition-colors ${
                            isSelected || isTodayDate
                              ? "bg-accent-content/70"
                              : "bg-green-500"
                          }`}
                          title="Has events"
                        />
                      )}
                    </div>
                  )}

                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Upcoming Section - Bottom */}
      <div className="w-full flex flex-col bg-base-100 rounded-lg border border-base-300 overflow-hidden mt-4 h-64 md:h-80">
        <div className="flex justify-between items-center p-4 border-b border-base-300">
          <h2 className="text-lg font-bold text-base-content">Upcoming</h2>
          <div className="flex space-x-2">
            {(["item", "outfit", "event"] as UpcomingFilter[]).map((filter) => (
              <button
                key={filter}
                onClick={() => toggleFilter(filter)}
                className={`capitalize px-2 md:px-3 py-1 text-xs font-semibold rounded-full transition-colors duration-200 ${
                  activeFilters[filter]
                    ? "bg-gradient-to-r from-accent to-error text-accent-content"
                    : "bg-base-300 text-base-content/60 hover:bg-base-300/80"
                }`}
              >
                {filter[0].toUpperCase()}
              </button>
            ))}
          </div>
        </div>

        {/* Upcoming Events List */}
        <div className="flex-1 overflow-y-auto p-4 scrollbar-hide">
          {upcomingEvents.length > 0 ? (
            <div className="space-y-3">
              {upcomingEvents.map((item, index) => (
                <button
                  key={index}
                  onClick={() => onDateSelect(item.date)}
                  className="w-full text-left p-3 border border-base-300 rounded-lg bg-base-200 transition-all duration-200 hover:bg-accent/10 hover:border-accent/50 hover:shadow-md flex items-center gap-3"
                >
                  <div className="flex-shrink-0 w-8 h-8 rounded-full bg-gradient-to-r from-accent to-error text-accent-content flex items-center justify-center text-xs font-bold">
                    {item.date.getDate()}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-base-content truncate">
                      {item.content}
                    </p>
                    <p className="text-xs text-base-content/60">
                      {item.date.toLocaleDateString("en-US", {
                        month: "short",
                        day: "numeric",
                      })}
                    </p>
                  </div>
                  <div
                    className={`flex-shrink-0 text-xs font-semibold px-2 py-1 rounded-full capitalize ${
                      item.type === "item"
                        ? "bg-blue-100 text-blue-700"
                        : item.type === "outfit"
                        ? "bg-purple-100 text-purple-700"
                        : "bg-green-100 text-green-700"
                    }`}
                  >
                    {item.type}
                  </div>
                </button>
              ))}
            </div>
          ) : (
            <div className="flex items-center justify-center h-full text-center text-base-content/40">
              <p className="text-sm">No upcoming events</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default CalendarWithUpcoming;
