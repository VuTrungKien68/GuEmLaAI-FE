/**
 * Weather-related type definitions
 */

export interface WeatherContext {
  temperature: number;
  temperatureUnit: string;
  weatherText: string;
  locationName: string;
  hasPrecipitation: boolean;
  precipitationType?: string;
  seasonRecommendation: string;
  humidity?: number;
  windSpeed?: number;
}

export interface SuggestedOutfit {
  id: number;
  name?: string;
  imagePreviewUrl: string;
  matchReason: string;
  seasons: string[];
  comment?: string;
  isFavorite?: boolean;
}

export interface OutfitSuggestionResponse {
  weatherContext: WeatherContext;
  recommendationReason: string;
  suggestedOutfits: SuggestedOutfit[];
}
