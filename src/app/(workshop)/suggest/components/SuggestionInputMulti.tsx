"use client";

import React from "react";
import { motion } from "framer-motion";
import { Send, X } from "lucide-react";
import { TryOnResults } from "./TryOnResults";
import { useSuggestMulti } from "../hooks/useSuggestMulti";

export function SuggestionInputMulti() {
    const { tasks, handleSend, handleRegenerate, clearTasks } = useSuggestMulti();
    const [input, setInput] = React.useState("");
    // disable submit while any task is loading
    const isSubmitting = tasks.some((t) => t.isLoading);


    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        // prevent sending again while a request is in-flight
        if (isSubmitting) return;

        if (input.trim()) {
            handleSend(input);
            if (tasks.length > 0) {
                clearTasks();
            }
            // setInput("");
        }
    };

    return (
        <main className="flex-1 flex flex-col items-center justify-center text-center space-y-10">
            <motion.h1
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="text-2xl font-medium text-gray-800"
            >
                What’s on the agenda today?
            </motion.h1>

            {/* Input bar */}
            <form
                onSubmit={handleSubmit}
                className="flex items-center w-full max-w-md bg-white shadow-sm rounded-full border px-4 py-2"
            >
                <input
                    type="text"

                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    placeholder="Tell me what you’d like to wear today..."
                    className="flex-1 px-2 py-1 text-gray-700 outline-none"
                    disabled={isSubmitting}
                />
                <button
                    type="submit"
                    disabled={isSubmitting}
                    aria-disabled={isSubmitting}
                    className={
                        "text-blue-600 hover:text-blue-700 " + (isSubmitting ? "opacity-50 cursor-not-allowed" : "")
                    }
                >
                    <Send size={18} />
                </button>
            </form>

            {/* Results list */}
            <div className="w-full max-w-4xl flex flex-col gap-12 mt-8">
                {tasks.map((task) => (
                    <div
                        key={task.id}>
                        {/* Header */}
                        {/* <div className="flex justify-between items-center mb-4">
                            <h2 className="text-lg font-semibold text-gray-700">
                                Request: {task.query}
                            </h2>
                            <button
                                onClick={() => handleRegenerate(task.id)}
                                className="text-gray-400 hover:text-red-500 transition"
                                title="Remove this suggestion"
                            >
                                <X size={18} />
                            </button>
                        </div> */}

                        {/* TryOnResults for each task */}
                        <TryOnResults
                            isLoading={task.isLoading}
                            thinkingDots={task.thinkingDots}
                            statusLabel={task.statusLabel}
                            generatedImage={task.generatedImage}
                            outfitDetails={task.outfitDetails}
                            outfitItemIds={task.outfitItemIds}
                            handleRegenerate={() => handleRegenerate(task.id)}
                        />

                        {/* Error display */}
                        {task.error && (
                            <div className="text-red-500 text-sm mt-2">{task.error}</div>
                        )}
                    </div>
                ))}
            </div>
        </main>
    );
}
