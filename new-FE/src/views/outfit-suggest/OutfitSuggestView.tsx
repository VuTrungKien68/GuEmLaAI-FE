"use client";

import { SuggestionInputMulti } from "./components/SuggestionInputMulti";

const OutfitSuggestView = () => {
  return (
    <div className="flex flex-col h-full">
      <div className="flex flex-1">
        <SuggestionInputMulti />
      </div>
    </div>
  );
};

export default OutfitSuggestView;
