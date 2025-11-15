/**
 * Weather API Type Definitions
 * Matches the backend WeatherController response models
 */

export interface WeatherContext {
  locationName: string;
  temperature: number;
  temperatureUnit: string;
  weatherText: string;
  seasonRecommendation: string;
  hasPrecipitation: boolean;
  precipitationType?: string | null;
}

export interface SuggestedOutfit {
  id: number;
  name?: string | null;
  imagePreviewUrl: string;
  isFavorite: boolean;
  comment?: string | null;
  seasons: string[];
  matchReason: string;
}

export interface OutfitSuggestionResponse {
  weatherContext: WeatherContext;
  suggestedOutfits: SuggestedOutfit[];
  recommendationReason: string;
}

export interface GeolocationCoordinates {
  latitude: number;
  longitude: number;
}
