"use client";

import { Header } from "../../components";
import TryOnComponent from "./components/TryOnComponent";

export default function TryOnPage() {
  const handleSidebarAction = (action: string, data?: unknown) => {
    console.log("Sidebar action:", action, data);
  };

  const handleHeaderAction = (action: string) => {
    console.log("Header action:", action);
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <Header
        onUpgrade={() => handleHeaderAction("upgrade")}
        onDownload={() => handleHeaderAction("download")}
        onSettings={() => handleHeaderAction("settings")}
        onNotifications={() => handleHeaderAction("notifications")}
        onHelp={() => handleHeaderAction("help")}
        onProfile={() => handleHeaderAction("profile")}
      />

      <div className="flex h-screen">
        {/* Main Content */}
        <main className="flex-1 overflow-y-auto">
          <TryOnComponent />
        </main>
      </div>
    </div>
  );
}
