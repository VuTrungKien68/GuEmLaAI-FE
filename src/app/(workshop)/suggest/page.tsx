"use client";

import { Header, Sidebar } from "../../components";
import { SuggestionInput } from "./components/SuggestionInput";
import { SuggestionInputMulti } from "./components/SuggestionInputMulti";

export default function SuggestPage() {
    return (
        <div className="flex flex-col h-screen bg-gray-50">
            <Header />
            <div className="flex flex-1">
                <Sidebar />
                {/* <SuggestionInput /> */}
                <SuggestionInputMulti />
            </div>
        </div>
    );
}
