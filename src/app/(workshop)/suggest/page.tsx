"use client";

import { Header, NavigationSidebar, ResponsiveNavigation } from "../../components";
import { SuggestionInput } from "./components/SuggestionInput";
import { SuggestionInputMulti } from "./components/SuggestionInputMulti";

export default function SuggestPage() {
  return (
     <div className="flex flex-col h-screen bg-base-100">
      <Header />
      <ResponsiveNavigation />
      <div className="flex flex-1 overflow-hidden">
        <NavigationSidebar />
        <main className="flex-1 overflow-auto">
          {/* <SuggestionInput /> */}
          <SuggestionInputMulti />
        </main>
      </div>
    </div>
  );
}
