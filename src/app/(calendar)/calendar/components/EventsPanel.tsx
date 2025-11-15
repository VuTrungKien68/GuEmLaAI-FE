"use client";

import React, { useState } from "react";
import { Event } from "../types";
import { Trash2, Plus } from "lucide-react";
import SelectGarmentModal from "./SelectGarmentModal";
import EventGarmentCarousel from "./EventGarmentCarousel";

interface EventsPanelProps {
  events: Event[];
  currentDate?: Date;
  onGetDisplayTime?: (event: Event, dateStr: string) => string;
  onUpdateEvent?: (eventId: number, updatedEvent: Event) => void;
  onDeleteEvent?: (eventId: number) => void;
}

const EventsPanel: React.FC<EventsPanelProps> = ({
  events,
  currentDate = new Date(),
  onGetDisplayTime,
  onUpdateEvent,
  onDeleteEvent,
}) => {
  const [selectedEventId, setSelectedEventId] = useState<number | null>(null);
  const [isSelectGarmentModalOpen, setIsSelectGarmentModalOpen] =
    useState(false);
  const [deleteConfirmEventId, setDeleteConfirmEventId] = useState<
    number | null
  >(null);
  const [imageLoadErrors, setImageLoadErrors] = useState<Set<number>>(
    new Set()
  );

  // Helper to format date to YYYY-MM-DD
  const toISODateString = (date: Date) => {
    const year = date.getFullYear();
    const month = (date.getMonth() + 1).toString().padStart(2, "0");
    const day = date.getDate().toString().padStart(2, "0");
    return `${year}-${month}-${day}`;
  };

  const currentDateStr = toISODateString(currentDate);

  // Determine display time for event
  const getDisplayTime = (event: Event) => {
    if (onGetDisplayTime) {
      return onGetDisplayTime(event, currentDateStr);
    }
    // Fallback to event.time
    return event.time || "All Day";
  };

  const handleSelectGarment = (type: "item" | "outfit", garment: any) => {
    if (!selectedEventId) return;

    const event = events.find((ev) => ev.id === selectedEventId);
    if (!event || !onUpdateEvent) return;

    console.log("🎯 Garment received in handleSelectGarment:", garment);

    // Get the image URL - prefer imageUrl over presigned, use imagePreview as fallback
    const imageUrl =
      type === "item"
        ? garment.imageUrl || garment.imagePreview
        : garment.src || garment.imageUrl || garment.imagePreview;

    const newGarment = {
      type,
      id: garment.id,
      imageUrl,
      imageFilename: garment.imagePreview,
      categoryName: type === "item" ? garment.categoryName : undefined,
      name: type === "outfit" ? garment.name : undefined,
    };

    console.log("📍 New garment object created:", newGarment);

    // Get existing garments for this date, ensuring it's an array
    const existingGarments = event.associatedGarments?.[currentDateStr];
    const garmentArray = Array.isArray(existingGarments)
      ? existingGarments
      : [];

    const updatedEvent = {
      ...event,
      associatedGarments: {
        ...(event.associatedGarments || {}),
        [currentDateStr]: [...garmentArray, newGarment],
      },
    };

    console.log("✅ Updated event with garment:", updatedEvent);
    onUpdateEvent(selectedEventId, updatedEvent);
    setSelectedEventId(null);
    setIsSelectGarmentModalOpen(false);
  };

  const handleRemoveImage = (eventId: number, garmentIndex: number) => {
    const event = events.find((ev) => ev.id === eventId);
    if (!event || !onUpdateEvent) return;

    const garments = event.associatedGarments?.[currentDateStr] || [];
    if (garmentIndex < 0 || garmentIndex >= garments.length) return;

    const updatedGarments = garments.filter((_, idx) => idx !== garmentIndex);

    const updatedAssociatedGarments = {
      ...(event.associatedGarments || {}),
    };

    if (updatedGarments.length > 0) {
      updatedAssociatedGarments[currentDateStr] = updatedGarments;
    } else {
      delete updatedAssociatedGarments[currentDateStr];
    }

    const updatedEvent = {
      ...event,
      associatedGarments:
        Object.keys(updatedAssociatedGarments).length > 0
          ? updatedAssociatedGarments
          : undefined,
    };

    onUpdateEvent(eventId, updatedEvent);
  };

  const getImagesForCurrentDate = (event: Event) => {
    return event.associatedGarments?.[currentDateStr] || [];
  };

  const handleDeleteEventConfirm = (eventId: number) => {
    if (onDeleteEvent) {
      onDeleteEvent(eventId);
      setDeleteConfirmEventId(null);
    }
  };

  return (
    <div className="bg-base-200 p-6 rounded-2xl shadow-sm border border-base-300 h-full">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-xl font-bold text-base-content">Event Of Today</h2>
        {selectedEventId && events.find((e) => e.id === selectedEventId) && (
          <button
            onClick={() => setIsSelectGarmentModalOpen(true)}
            className="flex items-center gap-2 px-3 py-1 text-sm bg-accent hover:bg-accent/90 text-accent-content rounded-lg transition"
            title="Add item or outfit to event"
          >
            <Plus size={16} />
            <span>Add</span>
          </button>
        )}
      </div>
      {events.length > 0 ? (
        <div className="space-y-4">
          {events.map((event) => {
            const currentImages = getImagesForCurrentDate(event);
            const hasImages = currentImages.length > 0;

            return (
              <div
                key={event.id}
                onClick={() => setSelectedEventId(event.id)}
                className={`p-4 border rounded-lg relative cursor-pointer transition-all ${
                  selectedEventId === event.id
                    ? "border-accent bg-accent/5 shadow-md"
                    : "border-base-300 bg-base-100 hover:border-accent/50"
                }`}
              >
                {onDeleteEvent && (
                  <button
                    onClick={() => setDeleteConfirmEventId(event.id)}
                    className="absolute top-2 right-2 bg-red-500 hover:bg-red-600 text-white rounded-full p-1 transition"
                    title="Delete event"
                  >
                    <Trash2 size={16} />
                  </button>
                )}
                <div className="flex items-start gap-4 pr-8">
                  <div className="flex flex-col items-center">
                    <div className="bg-gradient-to-r from-accent to-error text-accent-content font-bold text-sm rounded-full w-14 h-14 flex items-center justify-center border-2 border-accent/30">
                      <span className="text-center text-xs">
                        {getDisplayTime(event)}
                      </span>
                    </div>
                  </div>
                  <div className="flex-1">
                    <p className="font-semibold text-base-content">
                      {event.name}
                    </p>

                    {/* Garment Carousel Display */}
                    {hasImages ? (
                      <EventGarmentCarousel
                        garments={currentImages}
                        eventId={event.id}
                        onRemoveGarment={handleRemoveImage}
                        imageLoadErrors={imageLoadErrors}
                      />
                    ) : (
                      <div className="mt-3 p-4 bg-base-300 rounded-md text-center text-base-content/60 text-sm">
                        Select an event to add garments
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="flex items-center justify-center h-full text-center text-base-content/40">
          <p>No events scheduled for this day.</p>
        </div>
      )}

      {/* Select Garment Modal */}
      <SelectGarmentModal
        isOpen={isSelectGarmentModalOpen}
        onClose={() => {
          setIsSelectGarmentModalOpen(false);
          setSelectedEventId(null);
        }}
        onSelect={handleSelectGarment}
        eventName={
          selectedEventId
            ? events.find((ev) => ev.id === selectedEventId)?.name
            : "Event"
        }
      />

      {/* Delete Event Confirmation Modal */}
      {deleteConfirmEventId !== null && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-base-100 rounded-2xl shadow-2xl max-w-sm w-full border border-base-300 overflow-hidden">
            {/* Modal Header */}
            <div className="bg-error/10 px-6 py-5 border-b border-error/20">
              <h3 className="text-xl font-bold text-error">Delete Event?</h3>
            </div>

            {/* Modal Content */}
            <div className="px-6 py-6 space-y-4">
              <p className="text-base-content/80">
                Are you sure you want to delete{" "}
                <span className="font-semibold">
                  "{events.find((ev) => ev.id === deleteConfirmEventId)?.name}"
                </span>
                ?
              </p>
              <div className="bg-warning/10 border border-warning/20 rounded-lg p-4">
                <p className="text-sm text-warning font-medium">⚠️ Warning</p>
                <p className="text-xs text-warning/80 mt-2">
                  Deleting this event will also remove all associated items and
                  outfits linked to this event.
                </p>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="bg-base-200 px-6 py-4 flex gap-3 justify-end border-t border-base-300">
              <button
                onClick={() => setDeleteConfirmEventId(null)}
                className="px-4 py-2 rounded-lg font-medium text-base-content hover:bg-base-300 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={() => handleDeleteEventConfirm(deleteConfirmEventId)}
                className="px-4 py-2 rounded-lg font-medium bg-error text-error-content hover:bg-error/90 transition-colors"
              >
                Delete Event
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default EventsPanel;
