"use client";

import { Header, Sidebar } from "../../components";
import TryOnComponent from "./components/TryOnComponent";

export default function TryOnPage() {
  const handleSidebarAction = (action: string, data?: unknown) => {
    console.log("Sidebar action:", action, data);
  };

  const handleHeaderAction = (action: string) => {
    console.log("Header action:", action);
  };

  return (
    <div className="flex min-h-screen flex-col bg-gray-50">
      <Header
        onUpgrade={() => handleHeaderAction("upgrade")}
        onDownload={() => handleHeaderAction("download")}
        onSettings={() => handleHeaderAction("settings")}
        onNotifications={() => handleHeaderAction("notifications")}
        onHelp={() => handleHeaderAction("help")}
        onProfile={() => handleHeaderAction("profile")}
      />

      <div className="flex flex-1 overflow-hidden">
        <div className="h-full overflow-y-auto">
          <Sidebar
            onCreateNew={() => handleSidebarAction("create-new")}
            onNavigationClick={(itemId) =>
              handleSidebarAction("navigation", itemId)
            }
            onInviteMembers={() => handleSidebarAction("invite-members")}
            onCreateSpace={() => handleSidebarAction("create-space")}
          />
        </div>

        <main className="flex-1 overflow-hidden">
          <TryOnComponent />
        </main>
      </div>
    </div>
  );
}
