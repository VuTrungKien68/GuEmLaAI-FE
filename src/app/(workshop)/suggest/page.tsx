"use client";

import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { Send, Sparkles } from "lucide-react";
import { API } from "../../lib/api";
import { Header, Sidebar } from "../../components";

type Message = {
    role: "user" | "assistant";
    content: string;
};

export default function SuggestPage() {
    const handleSidebarAction = (action: string, data?: unknown) => {
        console.log("Sidebar action:", action, data);
    };

    const handleHeaderAction = (action: string) => {
        console.log("Header action:", action);
    };

    const [messages, setMessages] = useState<Message[]>([
        {
            role: "assistant",
            content:
                "👗 Xin chào! Tôi là GuEmLa AI — stylist của bạn. Bạn cần gợi ý trang phục cho dịp nào hôm nay?",
        },
    ]);
    const [input, setInput] = useState("");
    const [isLoading, setIsLoading] = useState(false);
    const [thinkingDots, setThinkingDots] = useState("");

    // 🌀 Animate "Thinking..." dots
    useEffect(() => {
        if (!isLoading) return;
        let count = 0;
        const interval = setInterval(() => {
            count = (count + 1) % 4; // cycles 0–3
            setThinkingDots(".".repeat(count));
        }, 500);
        return () => clearInterval(interval);
    }, [isLoading]);

    const handleSend = async () => {
        if (!input.trim()) return;

        const userMsg: Message = { role: "user", content: input };
        setMessages((prev) => [...prev, userMsg]);
        setInput("");
        setIsLoading(true);

        const token = localStorage.getItem("accessToken");

        try {
            const res = await fetch(API.ENDPOINTS.WORKSHOP.SUGGEST, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${token}`,
                },
                body: JSON.stringify({ query: input }),
            });

            if (res.status === 401) {
                setMessages((prev) => [
                    ...prev,
                    {
                        role: "assistant",
                        content: "Please login to use this feature.",
                    },
                ]);
                setIsLoading(false);
                setThinkingDots("");
                return;
            }

            if (!res.ok) throw new Error(`Server error: ${res.status}`);

            const data = await res.json();

            const suggestion =
                data.suggestion ||
                "❌ Không thể lấy được gợi ý trang phục. Vui lòng thử lại.";

            setMessages((prev) => [
                ...prev,
                { role: "assistant", content: suggestion },
            ]);
        } catch (err) {
            console.error("Error fetching from FastAPI:", err);
            setMessages((prev) => [
                ...prev,
                {
                    role: "assistant",
                    content:
                        "⚠️ Lỗi khi kết nối đến máy chủ stylist. Hãy đảm bảo backend đang chạy tại http://localhost:8000.",
                },
            ]);
        } finally {
            setIsLoading(false);
            setThinkingDots("");
        }
    };

    return (
        <div className="flex flex-col h-screen bg-gray-50">
            {/* Header */}
            <Header
                onUpgrade={() => handleHeaderAction("upgrade")}
                onDownload={() => handleHeaderAction("download")}
                onSettings={() => handleHeaderAction("settings")}
                onNotifications={() => handleHeaderAction("notifications")}
                onHelp={() => handleHeaderAction("help")}
                onProfile={() => handleHeaderAction("profile")}
            />

            <div className="flex flex-1 h-full">
                {/* Sidebar */}
                <Sidebar
                    onCreateNew={() => handleSidebarAction("create-new")}
                    onNavigationClick={(itemId) =>
                        handleSidebarAction("navigation", itemId)
                    }
                    onInviteMembers={() => handleSidebarAction("invite-members")}
                    onCreateSpace={() => handleSidebarAction("create-space")}
                />

                {/* Chat area */}
                <main className="flex-1 flex flex-col">
                    <header className="border-b bg-white p-4 text-lg font-medium text-gray-700">
                        Outfit Suggestion
                    </header>

                    <div className="flex-1 overflow-y-auto p-6 space-y-4 bg-gray-100">
                        {messages.map((msg, i) => (
                            <motion.div
                                key={i}
                                initial={{ opacity: 0, y: 10 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ duration: 0.2 }}
                                className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"
                                    }`}
                            >
                                <div
                                    className={`max-w-lg p-3 rounded-2xl text-sm whitespace-pre-wrap ${msg.role === "user"
                                        ? "bg-blue-600 text-white rounded-br-none"
                                        : "bg-white text-gray-800 border rounded-bl-none"
                                        }`}
                                >
                                    {msg.content}
                                </div>
                            </motion.div>
                        ))}

                        {isLoading && (
                            <motion.div
                                initial={{ opacity: 0.3 }}
                                animate={{ opacity: [0.3, 1, 0.3] }}
                                transition={{ duration: 1.2, repeat: Infinity }}
                                className="flex justify-start"
                            >
                                <div className="bg-white border text-gray-500 p-3 rounded-2xl rounded-bl-none">
                                    Thinking{thinkingDots}
                                </div>
                            </motion.div>
                        )}
                    </div>

                    <footer className="border-t bg-white p-4">
                        <form
                            onSubmit={(e) => {
                                e.preventDefault();
                                handleSend();
                            }}
                            className="flex gap-2"
                        >
                            <input
                                type="text"
                                value={input}
                                onChange={(e) => setInput(e.target.value)}
                                placeholder="Mô tả dịp, thời tiết hoặc phong cách bạn muốn..."
                                className="flex-1 border rounded-xl px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                            />
                            <button
                                type="submit"
                                disabled={isLoading}
                                className="bg-blue-600 text-white px-4 py-2 rounded-xl hover:bg-blue-700 transition disabled:opacity-50"
                            >
                                <Send size={16} />
                            </button>
                        </form>
                    </footer>
                </main>
            </div>
        </div>
    );
}
