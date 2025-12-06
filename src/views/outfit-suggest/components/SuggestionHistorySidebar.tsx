"use client";

import React, { useEffect, useMemo, useState } from "react";
import type { SuggestTask } from "../hooks/useSuggestMulti";

export interface HistoryEntry {
  id: string | number;
  title: string;
  status: string;
  preview: string | null;
  historyId?: string | number;
  sourceTaskId?: string | number;
  createdAt?: string | number | null;
  queryText?: string;
  generatedImages?: string[];
  outfitDetails?: string[][];
  outfitItemIds?: number[][];
  outfitItemCategories?: (string | null)[][];
  outfitItemNames?: string[][];
}

interface SuggestionHistorySidebarProps {
  tasks: SuggestTask[];
  historyEntries?: HistoryEntry[];
  onSelect?: (entry: HistoryEntry) => void;
  onClear?: () => void;
  isOpen?: boolean;
}

const PAGE_SIZE = 8;

const formatDateTime = (timestamp?: number | string | null) => {
  if (!timestamp) return "";

  const toDate = (value: number | string) => {
    // Normalize numbers (seconds vs ms) and strings (missing timezone)
    if (typeof value === "number") {
      const isSeconds = value < 1e12;
      return new Date(isSeconds ? value * 1000 : value);
    }

    const raw = value.trim();
    if (!raw) return null;

    // Detect explicit timezone (+hh:mm, -hhmm or trailing Z)
    const hasTimeZone = /([+-]\d{2}:?\d{2}|Z)$/i.test(raw);
    let normalized = raw.replace(" ", "T");

    // If backend timestamp is missing timezone, treat it as UTC to avoid offset drift
    if (!hasTimeZone) {
      normalized = `${normalized}Z`;
    }

    const parsed = new Date(normalized);
    if (!Number.isNaN(parsed.getTime())) return parsed;

    // Fallback to native parsing
    const fallback = new Date(raw);
    return Number.isNaN(fallback.getTime()) ? null : fallback;
  };

  try {
    const date = toDate(timestamp);
    if (!date) return "";

    return date.toLocaleString(undefined, {
      hour: "2-digit",
      minute: "2-digit",
      month: "short",
      day: "numeric",
    });
  } catch {
    return "";
  }
};

export const SuggestionHistorySidebar: React.FC<SuggestionHistorySidebarProps> = ({
  tasks,
  historyEntries = [],
  onSelect,
  onClear,
  isOpen = true,
}) => {
  // Only surface completed tasks with results; hide in-progress placeholders
  const taskEntries: HistoryEntry[] = useMemo(() => {
    const completed = tasks.filter(
      (task) => !task.isLoading && !task.error && task.generatedImage && task.generatedImage.length
    );

    // Newest task first
    return [...completed].reverse().map((task) => ({
      id: task.id,
      historyId: task.historyId,
      sourceTaskId: task.id,
      title: task.query || "Untitled",
      status: "Done",
      preview: task.generatedImage?.[0] ?? null,
      queryText: task.query,
      generatedImages: task.generatedImage ?? [],
      outfitDetails: task.outfitDetails,
      outfitItemIds: task.outfitItemIds,
      outfitItemCategories: task.outfitItemCategories,
      createdAt: undefined,
    }));
  }, [tasks]);

  const sortedHistoryEntries = useMemo(() => {
    return [...historyEntries].sort((a, b) => {
      const aTime = a.createdAt ? new Date(a.createdAt).getTime() : 0;
      const bTime = b.createdAt ? new Date(b.createdAt).getTime() : 0;
      return bTime - aTime;
    });
  }, [historyEntries]);

  const dedupedTaskEntries = useMemo(() => {
    const historyIds = new Set(sortedHistoryEntries.map((h) => h.id?.toString()).filter(Boolean));

    return taskEntries.filter((entry) => {
      if (entry.historyId && historyIds.has(entry.historyId.toString())) {
        return false;
      }
      return true;
    });
  }, [sortedHistoryEntries, taskEntries]);

  // Show live tasks first, then saved history (newest first)
  const entries = useMemo(
    () => [...dedupedTaskEntries, ...sortedHistoryEntries],
    [dedupedTaskEntries, sortedHistoryEntries]
  );
  const [currentPage, setCurrentPage] = useState(1);
  const totalPages = Math.max(1, Math.ceil(entries.length / PAGE_SIZE));

  useEffect(() => {
    // Ensure current page stays within range when entries change
    setCurrentPage((prev) => Math.min(prev, totalPages));
  }, [entries.length, totalPages]);

  // Reset to first page when a new batch of history arrives
  useEffect(() => {
    setCurrentPage(1);
  }, [historyEntries.length]);

  const pageEntries = useMemo(() => {
    const start = (currentPage - 1) * PAGE_SIZE;
    return entries.slice(start, start + PAGE_SIZE);
  }, [entries, currentPage]);

  return (
    <aside
      className={`hidden lg:flex flex-col border-l border-gray-200 bg-gray-50/60 transition-all duration-300 ease-in-out dark:bg-gray-900/60 dark:border-gray-800 rounded-2xl overflow-hidden ${isOpen ? "w-72 min-w-[16rem] opacity-100" : "w-0 min-w-0 opacity-0 pointer-events-none"}`}
    >
      <div className="flex items-center justify-between px-4 py-3 border-b border-gray-200 dark:border-gray-800">
        <div className="flex items-center">
          <div>
            <p className="text-xs uppercase tracking-wide text-gray-500 dark:text-gray-400">
              History
            </p>
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
              Outfit suggestions
            </h3>
          </div>
        </div>
        <button
          onClick={onClear}
          className="text-xs px-3 py-1.5 rounded-full bg-white shadow-sm border border-gray-200 text-gray-700 hover:border-primary hover:text-primary transition dark:bg-gray-800 dark:border-gray-700 dark:text-gray-200"
          type="button"
        >
          Clear
        </button>
      </div>

      <div className="flex-1 overflow-y-auto px-2 py-3 space-y-2">
        {entries.length === 0 ? (
          <div className="mx-2 rounded-lg border border-dashed border-gray-200 bg-white/70 p-4 text-center text-sm text-gray-500 dark:border-gray-800 dark:bg-gray-800/60 dark:text-gray-300">
            No history yet. Generate your first suggestion to see it here.
          </div>
        ) : (
          pageEntries.map((entry) => (
            <button
              key={entry.id}
              onClick={() => onSelect?.(entry)}
              className="group w-full text-left rounded-xl border border-transparent bg-white/80 p-3 shadow-sm transition hover:-translate-y-0.5 hover:border-primary/30 hover:shadow-lg dark:bg-gray-800/70 dark:hover:border-primary/50"
              type="button"
            >
              <div className="flex items-start gap-3">
                <div className="relative h-14 w-12 overflow-hidden rounded-md bg-gray-100 dark:bg-gray-700">
                  {entry.preview ? (
                    <img
                      src={entry.preview}
                      alt={entry.title}
                      className="h-full w-full object-cover transition group-hover:scale-105"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center text-xs text-gray-400">
                      N/A
                    </div>
                  )}
                  <span className="absolute bottom-1 left-1 rounded-full bg-white px-2 py-0.5 text-[10px] font-semibold text-gray-700 shadow-sm dark:bg-gray-900 dark:text-gray-200">
                    {entry.status}
                  </span>
                </div>
                <div className="flex-1 space-y-1">
                  <p className="line-clamp-2 text-sm font-medium text-gray-900 dark:text-white">
                    {entry.title}
                  </p>
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    {formatDateTime(entry.createdAt)}
                  </p>
                </div>
              </div>
            </button>
          ))
        )}
      </div>

      {entries.length > PAGE_SIZE && (
        <div className="flex items-center justify-between border-t border-gray-200 bg-white/80 px-4 py-2 text-xs text-gray-600 dark:border-gray-800 dark:bg-gray-900/80 dark:text-gray-300">
          <button
            type="button"
            onClick={() => setCurrentPage((prev) => Math.max(1, prev - 1))}
            disabled={currentPage === 1}
            className="rounded-full border border-gray-200 bg-white px-2 py-1 font-medium transition hover:border-primary hover:text-primary disabled:cursor-not-allowed disabled:opacity-50 dark:border-gray-700 dark:bg-gray-800"
          >
            Prev
          </button>
          <span className="font-medium">
            Page {currentPage} / {totalPages}
          </span>
          <button
            type="button"
            onClick={() => setCurrentPage((prev) => Math.min(totalPages, prev + 1))}
            disabled={currentPage === totalPages}
            className="rounded-full border border-gray-200 bg-white px-2 py-1 font-medium transition hover:border-primary hover:text-primary disabled:cursor-not-allowed disabled:opacity-50 dark:border-gray-700 dark:bg-gray-800"
          >
            Next
          </button>
        </div>
      )}
    </aside>
  );
};
