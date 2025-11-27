"use client";

import React, { useState, useMemo, useEffect } from "react";
import {
  CalendarData,
  GarmentItem,
  Outfit,
  Event as CalendarEvent,
} from "./types";
import { DailyForecast } from "@/app/types/weather";
import { Header, ResponsiveNavigation, NavigationSidebar } from "@/app/components";
import { Cloud, RefreshCw } from "lucide-react";
import DayContentGrid from "./components/DayContentGrid";
import CalendarWithUpcoming from "./components/CalendarWithUpcoming";
import AddDataModal from "./components/AddDataModal";
import { Plus } from "lucide-react";
import { fetchUserCalendar, updateUserCalendar } from "@/app/lib/api/calendar";

const App: React.FC = () => {
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [currentForecast, setCurrentForecast] = useState<
    DailyForecast | undefined
  >(undefined);

  const [calendarData, setCalendarData] = useState<CalendarData>({});

  const toISODateString = (date: Date) => {
    // This function creates a 'YYYY-MM-DD' string based on the date's local timezone parts,
    const year = date.getFullYear();
    const month = (date.getMonth() + 1).toString().padStart(2, "0");
    const day = date.getDate().toString().padStart(2, "0");
    return `${year}-${month}-${day}`;
  };

  const debugCalendarData = () => {
    console.group("📅 Calendar Data Structure");
    console.log("Total Days:", Object.keys(calendarData).length);

    Object.entries(calendarData).forEach(([dateKey, dayData]) => {
      console.group(`📆 ${dateKey}`);
      console.log("Items Count:", dayData.items.length);
      if (dayData.items.length > 0) {
        console.table(dayData.items);
        dayData.items.forEach((item) => {
          console.log(
            `  - Item ID: ${item.id}, Category: ${item.categoryName || "N/A"}`
          );
        });
      }
      console.log("Outfit Count:", dayData.outfit ? 1 : 0);
      if (dayData.outfit) {
        console.table([dayData.outfit]);
        console.log(
          `  - Outfit ID: ${dayData.outfit.id}, Name: ${
            dayData.outfit.name || "N/A"
          }`
        );
      }
      console.log("Events Count:", dayData.events.length);
      if (dayData.events.length > 0) {
        dayData.events.forEach((event) => {
          console.group(`Event: ${event.name} (ID: ${event.id})`);
          console.log("Time:", event.time);
          console.log("Start Date:", event.startDate);
          console.log("End Date:", event.endDate);
          console.log("Start Time:", event.startTime);
          console.log("End Time:", event.endTime);
          console.log("Is All Day:", event.isAllDay);
          console.log("Associated Garments:", event.associatedGarments);
          console.groupEnd();
        });
      }
      console.groupEnd();
    });

    console.groupEnd();
  };

  // Helper function to determine what time to display for an event on a given date
  const getEventDisplayTime = (
    event: CalendarEvent,
    currentDateStr: string
  ) => {
    const startDate = event.startDate || "";
    const endDate = event.endDate || startDate;
    const startTime = event.startTime || "09:00";
    const endTime = event.endTime || "17:00";
    const isAllDay = event.isAllDay || false;

    // If it's an all-day event, always show "All Day"
    if (isAllDay) {
      return "All Day";
    }

    // If it's a single-day event, show the start time
    if (startDate === endDate) {
      return startTime;
    }

    if (currentDateStr === startDate) {
      return startTime;
    } else if (currentDateStr === endDate) {
      return endTime;
    } else {
      return "All Day";
    }
  };

  // Log calendar data whenever it changes
  React.useEffect(() => {
    debugCalendarData();
  }, [calendarData]);

  useEffect(() => {
    const loadCalendarData = async () => {
      try {
        setIsLoading(true);
        const data = await fetchUserCalendar();
        setCalendarData(data);
      } catch (error) {
        if (
          error instanceof Error &&
          !error.message.includes("session") &&
          !error.message.includes("Unauthorized")
        ) {
        }
        setCalendarData({});
      } finally {
        setIsLoading(false);
      }
    };

    loadCalendarData();
  }, []);

  const handleDateSelect = (date: Date) => {
    setSelectedDate(date);
  };

  const handleAddData = (
    type: "item" | "outfit" | "event",
    data: GarmentItem[] | Outfit | CalendarEvent
  ) => {
    const dateKey = toISODateString(selectedDate);

    if (type === "item" && Array.isArray(data)) {
      const dayData = calendarData[dateKey] || {
        items: [],
        outfit: null,
        events: [],
      };
      const updatedDayData = { ...dayData, items: [...dayData.items, ...data] };
      setCalendarData((prev) => ({
        ...prev,
        [dateKey]: updatedDayData,
      }));
    } else if (type === "outfit" && !Array.isArray(data)) {
      const dayData = calendarData[dateKey] || {
        items: [],
        outfit: null,
        events: [],
      };
      const updatedDayData = { ...dayData, outfit: data as Outfit };
      setCalendarData((prev) => ({
        ...prev,
        [dateKey]: updatedDayData,
      }));
    } else if (type === "event" && !Array.isArray(data)) {
      const event = data as CalendarEvent;
      const startDate = new Date(event.startDate || dateKey);
      const endDate = new Date(event.endDate || dateKey);

      const updatedCalendarData = { ...calendarData };
      const currentDate = new Date(startDate);

      while (currentDate <= endDate) {
        const currentDateKey = toISODateString(currentDate);
        const dayData = updatedCalendarData[currentDateKey] || {
          items: [],
          outfit: null,
          events: [],
        };
        updatedCalendarData[currentDateKey] = {
          ...dayData,
          events: [...dayData.events, event],
        };
        currentDate.setDate(currentDate.getDate() + 1);
      }

      setCalendarData(updatedCalendarData);
    }
    setIsModalOpen(false);
  };

  const handleUpdateEvent = (eventId: number, updatedEvent: CalendarEvent) => {
    const updatedCalendarData = { ...calendarData };

    // Update the event in all days where it appears
    Object.keys(updatedCalendarData).forEach((dateKey) => {
      const dayData = updatedCalendarData[dateKey];
      dayData.events = dayData.events.map((ev) =>
        ev.id === eventId ? updatedEvent : ev
      );
    });

    setCalendarData(updatedCalendarData);
  };

  // Delete handlers
  const handleDeleteItem = (itemId: number) => {
    const dateKey = toISODateString(selectedDate);
    const dayData = calendarData[dateKey];

    if (dayData) {
      const updatedItems = dayData.items.filter((item) => item.id !== itemId);
      setCalendarData((prev) => ({
        ...prev,
        [dateKey]: { ...dayData, items: updatedItems },
      }));
    }
  };

  const handleDeleteOutfit = () => {
    const dateKey = toISODateString(selectedDate);
    const dayData = calendarData[dateKey];

    if (dayData) {
      setCalendarData((prev) => ({
        ...prev,
        [dateKey]: { ...dayData, outfit: null },
      }));
    }
  };

  const handleDeleteEvent = (eventId: number) => {
    const updatedCalendarData = { ...calendarData };

    Object.keys(updatedCalendarData).forEach((dateKey) => {
      const dayData = updatedCalendarData[dateKey];
      dayData.events = dayData.events.filter((ev) => ev.id !== eventId);
    });

    setCalendarData(updatedCalendarData);
  };

  useEffect(() => {
    if (isLoading || Object.keys(calendarData).length === 0) {
      return;
    }

    const saveTimeout = setTimeout(async () => {
      try {
        setIsSaving(true);
        await updateUserCalendar(calendarData);
      } catch (error) {
        // Could optionally show a toast notification to the user
      } finally {
        setIsSaving(false);
      }
    }, 500);

    // Cleanup the timeout if component unmounts or calendarData changes again
    return () => clearTimeout(saveTimeout);
  }, [calendarData, isLoading]);

  const handleRefreshCalendar = async () => {
    try {
      setIsRefreshing(true);
      const freshData = await fetchUserCalendar();
      setCalendarData(freshData);
    } catch (error) {
      if (
        error instanceof Error &&
        !error.message.includes("session") &&
        !error.message.includes("Unauthorized")
      ) {
        console.error("Failed to refresh calendar:", error);
      }
    } finally {
      setIsRefreshing(false);
    }
  };

  const selectedDayData = useMemo(() => {
    const dateKey = toISODateString(selectedDate);
    return calendarData[dateKey] || { items: [], outfit: null, events: [] };
  }, [selectedDate, calendarData]);

  return (
    <div className="flex flex-col min-h-screen bg-base-100">
      <Header
        onUpgrade={() => console.log("upgrade")}
        onDownload={() => console.log("download")}
        onSettings={() => console.log("settings")}
        onNotifications={() => console.log("notifications")}
        onHelp={() => console.log("help")}
        onProfile={() => console.log("profile")}
      />

      <ResponsiveNavigation />

      <div className="flex flex-1 overflow-hidden">
          {/* Desktop Sidebar */}
        <NavigationSidebar />
        {isMobileSidebarOpen && (
          <div
            className="fixed inset-0 backdrop-blur-sm bg-opacity-50 z-40 lg:hidden"
            onClick={() => setIsMobileSidebarOpen(false)}
          />
        )}

        {/* Main Content */}
        <main className="flex-1 overflow-y-auto w-full">
          {/* Loading State */}
          {isLoading && (
            <div className="flex items-center justify-center h-screen">
              <div className="text-center">
                <div className="inline-block">
                  <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-accent"></div>
                </div>
                <p className="mt-4 text-lg text-base-content/70">
                  Loading your calendar...
                </p>
              </div>
            </div>
          )}

          {/* Saving Indicator */}
          {isSaving && !isLoading && (
            <div className="fixed top-4 right-4 bg-base-100 border border-base-300 rounded-lg p-3 shadow-lg flex items-center gap-2 z-40">
              <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-accent"></div>
              <span className="text-sm text-base-content">Saving...</span>
            </div>
          )}

          {!isLoading && (
            <>
              <div className="w-full py-4 sm:py-6 lg:py-8 px-4 sm:px-6 lg:px-8">
                <div className="max-w-7xl mx-auto w-full">
                  {/* Mobile Menu Button & Page Header */}
                  <div className="mb-6 sm:mb-8">
                    <div className="flex items-center justify-between mb-2">
                      <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-base-content flex-1 lg:flex-none">
                        Your Calendar
                      </h1>
                      <div className="flex items-center gap-3">
                        {/* Refresh Button */}
                        <button
                          onClick={handleRefreshCalendar}
                          disabled={isRefreshing}
                          className="p-2 rounded-lg hover:bg-base-200 transition-colors text-base-content disabled:opacity-50"
                          title="Refresh calendar data"
                        >
                          <RefreshCw
                            size={20}
                            className={isRefreshing ? "animate-spin" : ""}
                          />
                        </button>
                        {/* Temperature Display - Top Right */}
                        {currentForecast && (
                          <div className="flex items-center gap-2 bg-base-200 px-4 py-2 rounded-lg border border-base-300">
                            <Cloud size={20} className="text-base-content/60" />
                            <div className="text-right">
                              <div className="text-sm font-semibold text-base-content">
                                {Math.round(currentForecast.maxTemperature)}°F
                              </div>
                              <div className="text-xs text-base-content/60">
                                {selectedDate.toLocaleDateString("en-US", {
                                  month: "short",
                                  day: "numeric",
                                })}
                              </div>
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Main Layout - Two Columns: Content Left, Calendar Right */}
                  <div className="flex flex-col lg:flex-row gap-6 h-full">
                    {/* Left Column - Item, Outfit, Event Panels (Expandable) */}
                    <div className="flex-1 min-w-0">
                      <DayContentGrid
                        selectedDayData={selectedDayData}
                        selectedDate={selectedDate}
                        onOpenModal={() => setIsModalOpen(true)}
                        onDeleteItem={handleDeleteItem}
                        onDeleteOutfit={handleDeleteOutfit}
                        onDeleteEvent={handleDeleteEvent}
                        onUpdateEvent={handleUpdateEvent}
                        getEventDisplayTime={getEventDisplayTime}
                      />
                    </div>

                    {/* Right Column - Calendar & Upcoming (Fixed Height) */}
                    <div className="w-full lg:w-96 flex flex-col lg:sticky lg:top-0 lg:h-fit">
                      <CalendarWithUpcoming
                        selectedDate={selectedDate}
                        onDateSelect={setSelectedDate}
                        calendarData={calendarData}
                        onForecastUpdate={setCurrentForecast}
                      />
                    </div>
                  </div>
                </div>
              </div>
            </>
          )}
        </main>
      </div>

      {/* Floating Action Button */}
      <button
        onClick={() => setIsModalOpen(true)}
        className="fixed bottom-8 right-8 bg-gradient-to-r from-accent to-error text-accent-content p-4 rounded-full shadow-lg hover:shadow-xl transition-all transform hover:scale-110 focus:outline-none focus:ring-4 focus:ring-accent/30 z-50"
        aria-label="Add new item, outfit, or event"
      >
        <Plus size={28} />
      </button>

      {/* Add Data Modal */}
      {isModalOpen && (
        <AddDataModal
          onClose={() => setIsModalOpen(false)}
          onAdd={handleAddData}
          selectedDate={selectedDate}
        />
      )}
    </div>
  );
};

export default App;
