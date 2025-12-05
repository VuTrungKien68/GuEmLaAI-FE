"use client";

import React from "react";
import { motion } from "framer-motion";
import { TryOnResults } from "./TryOnResults";
import { useSuggestMulti } from "../hooks/useSuggestMulti";
import type { SuggestTask } from "../hooks/useSuggestMulti";

const SUGGESTIONS = [
  "Casual outfit for a coffee date",
  "Professional attire for a job interview",
  "Comfortable look for a long flight",
  "Stylish outfit for a beach party",
  "Evening wear for a gala dinner",
];

interface SuggestionInputMultiProps {
  tasks?: SuggestTask[];
  handleSend?: (query: string) => void | Promise<void>;
  handleRegenerate?: (id: string) => void;
  clearTasks?: () => void;
}

const ChatBubble = ({ text }: { text: string }) => (
  <motion.div
    initial={{ opacity: 0, y: 10 }}
    animate={{ opacity: 1, y: 0 }}
    transition={{ duration: 0.2 }}
    className="flex w-full justify-end"
  >
    <div className="max-w-[80%] rounded-2xl bg-gradient-to-r from-blue-600 to-blue-500 px-4 py-3 text-white shadow-lg ring-1 ring-blue-200 dark:ring-blue-800">
      <p className="whitespace-pre-line text-base leading-relaxed">{text}</p>
    </div>
  </motion.div>
);

export function SuggestionInputMulti(props: SuggestionInputMultiProps = {}) {
  const hook = useSuggestMulti();
  const tasks = props.tasks ?? hook.tasks;
  const handleSend = props.handleSend ?? hook.handleSend;
  const handleRegenerate = props.handleRegenerate ?? hook.handleRegenerate;
  const clearTasks = props.clearTasks ?? hook.clearTasks;
  const [input, setInput] = React.useState("");
  const isSubmitting = tasks.some((t) => t.isLoading);
  const hasTasks = tasks.length > 0;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;

    if (input.trim()) {
      handleSend(input);
      if (tasks.length > 0) {
        clearTasks();
      }
    }
  };

  const handleSuggestionClick = (suggestion: string) => {
    setInput(suggestion);
  };

  const showInputForm = tasks.length === 0;

  return (
    <main
      className={`flex-1 flex flex-col items-center ${showInputForm ? "justify-center" : "justify-start"} min-h-[80vh] relative p-4`}
    >
      <div
        className={`relative z-10 w-full max-w-4xl flex flex-col items-center space-y-8 ${hasTasks ? "pt-12" : ""}`}
      >
        {hasTasks && clearTasks ? (
          <div className="absolute left-0 top-0">
            <button
              onClick={clearTasks}
              className="flex items-center gap-2 rounded-full border border-gray-200 bg-white px-4 py-2 text-xs font-semibold text-gray-700 shadow-sm transition hover:-translate-y-0.5 hover:border-primary hover:text-primary dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200"
              type="button"
            >
              <i className="tabler-plus text-sm" />
              New chat
            </button>
          </div>
        ) : null}
        {showInputForm && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-center space-y-4"
          >
            <h1 className="text-4xl md:text-5xl font-bold text-gray-900 tracking-tight dark:text-white">
              What&apos;s on the <span className="text-primary">agenda</span> today?
            </h1>
            <p className="text-lg text-gray-600 max-w-2xl mx-auto dark:text-gray-300">
              Describe your occasion, mood, or style, and let AI curate the perfect outfit for you.
            </p>
          </motion.div>
        )}

        {/* Input bar */}
        {showInputForm && (
          <motion.form
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.1 }}
            onSubmit={handleSubmit}
            className={`flex items-center w-full max-w-2xl bg-white shadow-xl rounded-2xl border border-gray-100 p-2 transition-all duration-300 dark:bg-gray-800 dark:border-gray-700 ${isSubmitting ? "opacity-70" : "hover:shadow-2xl"}`}
          >
            <div className="pl-4 text-gray-400">
              <i className="tabler-sparkles text-xl" />
            </div>
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Tell me what you&apos;d like to wear today..."
              className="flex-1 px-4 py-3 text-lg text-gray-700 outline-none bg-transparent placeholder:text-gray-400 dark:text-white"
              disabled={isSubmitting}
            />
            <button
              type="submit"
              disabled={isSubmitting || !input.trim()}
              className={`p-3 rounded-xl flex items-center justify-center transition-all duration-200 ${input.trim() && !isSubmitting
                ? "bg-primary text-white shadow-md hover:shadow-lg transform hover:-translate-y-0.5"
                : "bg-gray-100 text-gray-400 cursor-not-allowed dark:bg-gray-700 dark:text-gray-500"
                }`}
            >
              <i className="tabler-send text-xl" />
            </button>
          </motion.form>
        )}

        {/* Suggestions Chips */}
        {showInputForm && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.3 }}
            className="flex flex-wrap justify-center gap-3"
          >
            {SUGGESTIONS.map((suggestion, idx) => (
              <button
                key={idx}
                onClick={() => handleSuggestionClick(suggestion)}
                className="px-4 py-2 bg-white/80 backdrop-blur-sm border border-gray-200 rounded-full text-sm text-gray-600 hover:bg-white hover:border-primary hover:text-primary hover:shadow-md transition-all duration-200 dark:bg-gray-800 dark:border-gray-700 dark:text-gray-300 dark:hover:border-primary dark:hover:text-primary"
              >
                {suggestion}
              </button>
            ))}
          </motion.div>
        )}

        {/* Results list */}
        <div className="w-full flex flex-col gap-12 mt-8">
          {tasks.map((task) => (
            <div key={task.id} className="w-full flex flex-col gap-6">
              <ChatBubble text={task.query} />
              <TryOnResults
                isLoading={task.isLoading}
                thinkingDots={task.thinkingDots}
                statusLabel={task.statusLabel}
                generatedImage={task.generatedImage}
                outfitDetails={task.outfitDetails}
                outfitItemIds={task.outfitItemIds}
                outfitItemCategories={task.outfitItemCategories}
                handleRegenerate={() => handleRegenerate(task.id)}
              />
              {task.error && (
                <div className="text-red-500 text-center mt-4 bg-red-50 p-3 rounded-lg border border-red-100">
                  {task.error}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </main>
  );
}
