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

interface CalendarStripProps {
  selectedDate: Date;
  onDateSelect: (date: Date) => void;
}

const CalendarStrip: React.FC<CalendarStripProps> = ({
  selectedDate,
  onDateSelect,
}) => {
  const { user } = useAuth();
  const [displayDate, setDisplayDate] = useState(selectedDate);
  const [forecast, setForecast] = useState<ForecastResponse | null>(null);
  const [isLoadingForecast, setIsLoadingForecast] = useState(false);

  // Sync displayDate with selectedDate when selectedDate changes
  useEffect(() => {
    setDisplayDate(selectedDate);
  }, [selectedDate]);

  // Load forecast data on component mount
  useEffect(() => {
    const loadForecast = async () => {
      if (!user?.accessToken) return;

      try {
        setIsLoadingForecast(true);
        const position = await getUserLocation();
        const { latitude, longitude } = position.coords;

        console.log("🌍 User Location:", { latitude, longitude });

        const forecastData = await getForecastByLocation(
          latitude,
          longitude,
          user.accessToken
        );

        // Log full forecast data structure
        console.group("📊 Weather Forecast Data");
        console.log("Location:", forecastData.locationName);
        console.log("Total Days:", forecastData.dailyForecasts.length);
        console.groupEnd();

        // Log each day's forecast details
        console.group("📅 Daily Forecasts");
        forecastData.dailyForecasts.forEach((day, index) => {
          console.group(`Day ${index + 1} - ${day.date}`);
          console.log("Weather Text:", day.weatherText);
          console.log("Weather Icon ID:", day.weatherIcon);
          console.log("Temperature - Max:", day.maxTemperature, "°C");
          console.log("Temperature - Min:", day.minTemperature, "°C");
          console.log("Precipitation:", day.hasPrecipitation);
          if (day.precipitationType) {
            console.log("Precipitation Type:", day.precipitationType);
          }
          console.log("Humidity:", day.relativeHumidity, "%");
          console.log("Wind Speed:", day.windSpeed, "km/h");
          console.log("UV Index:", day.uvIndex);
          console.log("Is Day Time:", day.isDayTime);
          console.groupEnd();
        });
        console.groupEnd();

        // Full object log
        console.log("🔍 Full Forecast Object:", forecastData);

        setForecast(forecastData);
      } catch (error) {
        console.error("Error loading weather forecast:", error);
        // Fail silently, calendar will still work without forecast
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

    // First day of month and number of days
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const daysInMonth = lastDay.getDate();
    const startingDayOfWeek = firstDay.getDay();

    // Create array of dates
    const dates: (Date | null)[] = [];

    // Add previous month's days (grayed out)
    for (let i = startingDayOfWeek - 1; i >= 0; i--) {
      const date = new Date(year, month, -i);
      dates.push(date);
    }

    // Add current month's days
    for (let i = 1; i <= daysInMonth; i++) {
      dates.push(new Date(year, month, i));
    }

    // Add next month's days to fill the grid
    const remainingDays = 42 - dates.length; // 6 rows * 7 days
    for (let i = 1; i <= remainingDays; i++) {
      dates.push(new Date(year, month + 1, i));
    }

    return dates;
  }, [displayDate]);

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

    const matchedForecast = forecast.dailyForecasts.find((f) => {
      const forecastDate = f.date.split("T")[0];
      return forecastDate === dateStr;
    });

    return matchedForecast;
  };

  const getWeatherIcon = (
    weatherText: string,
    hasPrecipitation: boolean,
    size: number = 16
  ) => {
    if (!weatherText) {
      return <Cloud size={size} className="text-gray-400" />;
    }

    if (hasPrecipitation) {
      if (weatherText.toLowerCase().includes("snow")) {
        return <CloudSnow size={size} className="text-blue-400" />;
      }
      return <CloudRain size={size} className="text-blue-500" />;
    }
    if (
      weatherText.toLowerCase().includes("sun") ||
      weatherText.toLowerCase().includes("clear")
    ) {
      return <Sun size={size} className="text-yellow-400" />;
    }
    return <Cloud size={size} className="text-gray-400" />;
  };

  const weekDays = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  const monthYear = displayDate.toLocaleDateString("en-US", {
    month: "long",
    year: "numeric",
  });

  return (
    <div className="w-full p-4 md:p-6">
      {/* Header with month/year and navigation */}
      <div className="flex items-center justify-between mb-6">
        <button
          onClick={() => changeMonth("prev")}
          className="p-2 rounded-lg hover:bg-base-300 transition-colors text-base-content"
          title="Previous month"
        >
          <ChevronLeft size={20} />
        </button>

        <h2 className="text-xl md:text-2xl font-bold text-base-content text-center flex-1">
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
      <div className="bg-base-100 rounded-xl border border-base-300 overflow-hidden">
        {/* Weekday Headers */}
        <div className="grid grid-cols-7 gap-0 bg-base-200 border-b border-base-300">
          {weekDays.map((day) => (
            <div
              key={day}
              className="text-center py-3 font-semibold text-sm md:text-base text-base-content"
            >
              {day}
            </div>
          ))}
        </div>

        {/* Calendar Days Grid */}
        <div className="grid grid-cols-7 gap-0">
          {calendarDays.map((date, index) => {
            if (!date) return null;

            const isSelected = isSameDay(date, selectedDate);
            const isTodayDate = isToday(date);
            const isNotCurrentMonth = !isCurrentMonth(date);
            const dayForecast = getForecastForDate(date);

            return (
              <button
                key={index}
                onClick={() => onDateSelect(date)}
                className={`
                  aspect-square p-2 md:p-3 border border-base-300 flex flex-col items-center justify-start transition-all duration-200 ease-in-out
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
                <span className="text-sm md:text-base font-bold leading-tight">
                  {date.getDate()}
                </span>

                {/* Weather Info - Only show for current month dates with forecast */}
                {!isNotCurrentMonth && dayForecast && (
                  <div className="flex flex-col items-center gap-0.5 mt-1 w-full">
                    {/* Weather Icon */}
                    <div className="flex items-center justify-center h-4 md:h-5">
                      {getWeatherIcon(
                        dayForecast.weatherText,
                        dayForecast.hasPrecipitation,
                        12
                      )}
                    </div>

                    {/* Temperature */}
                    <div className="text-[10px] md:text-xs font-semibold leading-tight text-center">
                      <span>{Math.round(dayForecast.maxTemperature)}°</span>
                    </div>
                  </div>
                )}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default CalendarStrip;
