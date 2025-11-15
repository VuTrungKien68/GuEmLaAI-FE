"use client";

import React from "react";
import {
  CalendarData,
  DayData,
  Outfit,
  Event as CalendarEvent,
} from "../types";
import { DailyForecast } from "@/app/types/weather";
import ItemOutfitPanel from "./ItemOutfitPanel";
import EventsPanel from "./EventsPanel";
import EmptyDayPanel from "./EmptyDayPanel";

interface DayContentGridProps {
  selectedDayData: DayData;
  calendarData?: CalendarData;
  selectedDate: Date;
  onOpenModal?: () => void;
  onDeleteItem?: (itemId: number) => void;
  onDeleteOutfit?: () => void;
  onDeleteEvent?: (eventId: number) => void;
  onUpdateEvent?: (eventId: number, updatedEvent: CalendarEvent) => void;
  onDateSelect?: (date: Date) => void;
  getEventDisplayTime?: (event: CalendarEvent, dateStr: string) => string;
}

const DayContentGrid: React.FC<DayContentGridProps> = ({
  selectedDayData,
  selectedDate,
  onOpenModal,
  onDeleteItem,
  onDeleteOutfit,
  onDeleteEvent,
  onUpdateEvent,
  getEventDisplayTime,
}) => {
  const isEmpty =
    selectedDayData.items.length === 0 &&
    !selectedDayData.outfit &&
    selectedDayData.events.length === 0;

  return (
    <div className="flex flex-col gap-6 overflow-y-auto h-full">
      {isEmpty ? (
        <EmptyDayPanel onAddData={onOpenModal} />
      ) : (
        <>
          {/* Combined Items & Outfit Panel */}
          {(selectedDayData.items.length > 0 || selectedDayData.outfit) && (
            <ItemOutfitPanel
              items={selectedDayData.items}
              outfit={selectedDayData.outfit}
              onDeleteItem={onDeleteItem}
              onDeleteOutfit={onDeleteOutfit}
              onAddItemOrOutfit={onOpenModal}
            />
          )}

          {/* Events Panel - Only show if events exist */}
          {selectedDayData.events.length > 0 && (
            <EventsPanel
              events={selectedDayData.events}
              currentDate={selectedDate}
              onGetDisplayTime={getEventDisplayTime}
              onUpdateEvent={onUpdateEvent}
              onDeleteEvent={onDeleteEvent}
            />
          )}
        </>
      )}
    </div>
  );
};

export default DayContentGrid;
