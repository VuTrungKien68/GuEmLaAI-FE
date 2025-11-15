"use client";

import { Header } from "../../components";
import NavigationSidebar from "../../components/NavigationSidebar";
import TryOnComponent from "./components/TryOnComponent";

export default function TryOnPage() {
  return (
    <div className="flex flex-col h-screen bg-base-100">
      {/* Header */}
      <Header />

      {/* Main Content Area with Sidebar */}
      <div className="flex flex-1 overflow-hidden">
        <NavigationSidebar />
        <main className="flex-1 overflow-auto">
          <TryOnComponent />
        </main>
      </div>
    </div>
  );
}
