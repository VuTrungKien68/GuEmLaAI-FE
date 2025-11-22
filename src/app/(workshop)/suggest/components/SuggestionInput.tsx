"use client";

import { motion } from "framer-motion";
import { Send } from "lucide-react";
import { TryOnResults } from "./TryOnResults";
import { useSuggest } from "../hooks/useSuggest";
import { useSuggestMulti } from "../hooks/useSuggestMulti";

export function SuggestionInput() {
    const {
        input,
        setInput,
        isLoading,
        thinkingDots,
        hasSent,
        statusLabel,
        generatedImage,
        outfitDetails,
        outfitItemIds,
        handleSend,
        handleRegenerate,
    } = useSuggest();

    if (!hasSent) {
        return (
            <main className="flex-1 flex flex-col items-center justify-center text-center">
                <motion.h1
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="text-2xl font-medium text-gray-800 mb-8"
                >
                    What’s on the agenda today?
                </motion.h1>

                <form
                    onSubmit={(e) => {
                        e.preventDefault();
                        handleSend();
                    }}
                    className="flex items-center w-full max-w-md bg-white shadow-sm rounded-full border px-4 py-2"
                >
                    <input
                        type="text"
                        value={input}
                        onChange={(e) => setInput(e.target.value)}
                        placeholder="Tell me what you’d like to wear today..."
                        className="flex-1 px-2 py-1 text-gray-700 outline-none"
                    />
                    <button type="submit" disabled={isLoading} className="text-blue-600 hover:text-blue-700">
                        <Send size={18} />
                    </button>
                </form>
            </main>
        );
    }

    return (
        <TryOnResults
            isLoading={isLoading}
            thinkingDots={thinkingDots}
            statusLabel={statusLabel}
            generatedImage={generatedImage}
            outfitDetails={outfitDetails}
            outfitItemIds={outfitItemIds}
            handleRegenerate={handleRegenerate}
        />
    );
}
