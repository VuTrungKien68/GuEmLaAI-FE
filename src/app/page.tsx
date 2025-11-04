"use client";

import React, { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "./contexts/AuthContext";
import { CapCutDashboard } from "./components";
import { ActionData } from "./types/capcut";

export default function Home() {
  const router = useRouter();
  const { setUser } = useAuth();

  useEffect(() => {
    // Check if there are Google auth parameters in the URL
    const urlParams = new URLSearchParams(window.location.search);
    const accessToken = urlParams.get("accessToken");
    const displayName = urlParams.get("displayName");
    const id = urlParams.get("id");
    const role = urlParams.get("role");

    if (accessToken && displayName && id && role) {
      // Google authentication data found in URL
      const userData = {
        id: parseInt(id),
        displayName: displayName, // Use displayName consistently
        email: urlParams.get("email") || "",
        role: parseInt(role),
        accessToken: accessToken,
        referralCode: urlParams.get("referralCode") || "",
        referralStatus: urlParams.get("referralStatus") || "",
        referredById: urlParams.get("referredById")
          ? parseInt(urlParams.get("referredById")!)
          : undefined,
        itemUploadCount: urlParams.get("itemUploadCount")
          ? parseInt(urlParams.get("itemUploadCount")!)
          : 0,
        outfitUploadCount: urlParams.get("outfitUploadCount")
          ? parseInt(urlParams.get("outfitUploadCount")!)
          : 0,
        virtualTryOnUsedCount: urlParams.get("virtualTryOnUsedCount")
          ? parseInt(urlParams.get("virtualTryOnUsedCount")!)
          : 0,
      };

      // Store in localStorage and auth context
      localStorage.setItem("user", JSON.stringify(userData));
      localStorage.setItem("accessToken", accessToken);
      setUser(userData);

      // Clean URL by removing auth parameters
      const cleanUrl = window.location.origin + window.location.pathname;
      window.history.replaceState({}, document.title, cleanUrl);
    }
  }, [setUser]);
  // Handler for all CapCut dashboard actions
  const handleCapCutAction = (section: string, data?: ActionData) => {
    console.log(`CapCut ${section} action:`, data);

    // Here you can implement specific logic for different actions
    switch (section) {
      case "header":
        handleHeaderAction(data);
        break;
      case "sidebar":
        handleSidebarAction(data);
        break;
      case "tool":
        handleToolAction(data);
        break;
      case "voiceover":
        handleVoiceoverAction(data);
        break;
      case "tab-change":
        handleTabChange(data);
        break;
      case "template":
        handleTemplateAction(data);
        break;
      default:
        console.log("Unknown action:", section, data);
    }
  };

  // Individual action handlers
  const handleHeaderAction = (data?: ActionData) => {
    const action = data?.action;
    switch (action) {
      case "upgrade":
        // Implement upgrade logic
        console.log("Upgrade clicked");
        break;
      case "settings":
        // Open settings modal
        console.log("Settings clicked");
        break;
      case "profile":
        // Open profile menu
        console.log("Profile clicked");
        break;
      // Add more cases as needed
    }
  };

  const handleSidebarAction = (data?: ActionData) => {
    const action = data?.action;
    const actionData = data?.data;
    switch (action) {
      case "create-new":
        // Open create new modal/workflow
        console.log("Create new project");
        break;
      case "navigation":
        // Handle navigation
        console.log("Navigate to:", actionData);
        break;
      case "invite-members":
        // Open invite modal
        console.log("Invite members");
        break;
      // Add more cases as needed
    }
  };

  const handleToolAction = (data?: ActionData) => {
    const toolId = data?.toolId;
    switch (toolId) {
      case "new-video":
        // Navigate to video editor
        console.log("Create new video");
        break;
      case "free-ai-video":
        // Open AI video maker
        console.log("Open AI video maker");
        break;
      case "ai-captions":
        // Open AI captions tool
        console.log("Open AI captions");
        break;
      // Add more cases as needed
    }
  };

  const handleVoiceoverAction = (data?: ActionData) => {
    const voiceoverId = data?.voiceoverId;
    console.log("Open voiceover tool:", voiceoverId);
    // Implement voiceover tool logic
  };

  const handleTabChange = (data?: ActionData) => {
    const tab = data?.tab;
    console.log("Tab changed to:", tab);
    // Handle tab change logic
  };

  const handleTemplateAction = (data?: ActionData) => {
    const action = data?.action;
    const actionData = data?.data;
    console.log("Template action:", action, actionData);
    // Handle template actions
  };

  return (
    <main>
      <CapCutDashboard onToolAction={handleCapCutAction} />
    </main>
  );
}
