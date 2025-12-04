"use client";

import React, { useMemo } from "react";
import type { SuggestTask } from "../hooks/useSuggestMulti";

interface HistoryEntry {
  id: string | number;
  title: string;
  status: string;
  preview: string | null;
  createdAt?: string | number | null;
}

interface SuggestionHistorySidebarProps {
  tasks: SuggestTask[];
  historyEntries?: HistoryEntry[];
  onSelect?: (taskId: string | number) => void;
  onClear?: () => void;
  isOpen?: boolean;
}

const formatDateTime = (timestamp?: number) => {
  if (!timestamp) return "";
  try {
    const date = new Date(timestamp);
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
  const taskEntries: HistoryEntry[] = useMemo(
    () =>
      tasks.map((task) => ({
        id: task.id,
        title: task.query || "Untitled",
        status: task.isLoading ? "Generating..." : task.error ? "Error" : "Done",
        preview: task.generatedImage?.[0] ?? null,
      })),
    [tasks]
  );

  const entries = useMemo(() => [...historyEntries, ...taskEntries], [historyEntries, taskEntries]);

  return (
    <aside
      className={`hidden lg:flex flex-col border-l border-gray-200 bg-gray-50/60 transition-all duration-300 ease-in-out dark:bg-gray-900/60 dark:border-gray-800 ${isOpen ? "w-72 min-w-[16rem] opacity-100" : "w-0 min-w-0 opacity-0 pointer-events-none"}`}
    >
      <div className="flex items-center justify-between px-4 py-3 border-b border-gray-200 dark:border-gray-800">
        <div>
          <p className="text-xs uppercase tracking-wide text-gray-500 dark:text-gray-400">History</p>
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Outfit suggestions</h3>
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
          entries.map((entry) => (
            <button
              key={entry.id}
              onClick={() => onSelect?.(entry.id)}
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
                    {formatDateTime()}
                  </p>
                </div>
              </div>
            </button>
          ))
        )}
      </div>
    </aside>
  );
};
