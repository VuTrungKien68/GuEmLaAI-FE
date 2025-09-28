// Main CapCut Dashboard Layout Component
import React, { useState } from "react";
import { usePathname } from "next/navigation";
import Header from "./shared/Header";
import Sidebar from "./Sidebar";
import HeroSection from "./HeroSection";
import VideoTabContent from "./VideoTabContent";
import ImageTabContent from "./ImageTabContent";
import { ActionData } from "../types/capcut";

interface CapCutDashboardProps {
  onToolAction?: (action: string, data?: ActionData) => void;
}

const CapCutDashboard: React.FC<CapCutDashboardProps> = ({ onToolAction }) => {
  const [activeTab, setActiveTab] = useState<"video" | "image">("video");
  const pathname = usePathname();

  // Handler functions for different actions
  const handleHeaderAction = (action: string) => {
    console.log("Header action:", action);
    onToolAction?.("header", { action });
  };

  const handleSidebarAction = (action: string, data?: unknown) => {
    console.log("Sidebar action:", action, data);
    onToolAction?.("sidebar", { action, data });
  };

  const handleToolClick = (toolId: string) => {
    console.log("Tool clicked:", toolId);
    onToolAction?.("tool", { toolId });
  };

  const handleVoiceoverClick = (voiceoverId: string) => {
    console.log("Voiceover clicked:", voiceoverId);
    onToolAction?.("voiceover", { voiceoverId });
  };

  const handleTabChange = (tab: "video" | "image") => {
    setActiveTab(tab);
    onToolAction?.("tab-change", { tab });
  };

  const handleImageAction = (action: string, data?: unknown) => {
    console.log("Image action:", action, data);
    onToolAction?.("image", { action, data });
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
        {/* Sidebar */}
        <Sidebar
          onCreateNew={() => handleSidebarAction("create-new")}
          onNavigationClick={(itemId) =>
            handleSidebarAction("navigation", itemId)
          }
          onInviteMembers={() => handleSidebarAction("invite-members")}
          onCreateSpace={() => handleSidebarAction("create-space")}
        />

        {/* Main Content */}
        <main className="flex-1 overflow-y-auto">
          {/* Hero Section */}
          <HeroSection
            activeTab={activeTab}
            onVideoClick={() => handleTabChange("video")}
            onImageClick={() => handleTabChange("image")}
          />

          {/* Tab Content */}
          {activeTab === "video" ? (
            <VideoTabContent
              onToolClick={handleToolClick}
              onVoiceoverClick={handleVoiceoverClick}
              onTemplateAction={handleImageAction}
            />
          ) : (
            <ImageTabContent onImageAction={handleImageAction} />
          )}
        </main>
      </div>
    </div>
  );
};

export default CapCutDashboard;
