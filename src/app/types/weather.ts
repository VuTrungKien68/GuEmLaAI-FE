/**
 * Weather-related types and interfaces
 */

/**
 * Daily forecast data for a specific day
 */
export interface DailyForecast {
  date: string;
  maxTemperature: number;
  minTemperature: number;
  weatherText: string;
  weatherIcon: number;
  hasPrecipitation: boolean;
  precipitationType?: string;
  relativeHumidity: number;
  windSpeed: number;
  uvIndex: number;
  isDayTime: boolean;
}

/**
 * Weather response for current conditions
 */
export interface WeatherResponse {
  locationName: string;
  temperature: number;
  temperatureUnit: string;
  weatherText: string;
  weatherIcon: number;
  hasPrecipitation: boolean;
  precipitationType?: string;
  isDayTime: boolean;
  relativeHumidity: number;
  windSpeed: number;
  windDirection: string;
  uvIndex: number;
  uvIndexText: string;
}

/**
 * Five-day forecast response from the API
 */
export interface ForecastResponse {
  locationName: string;
  dailyForecasts: DailyForecast[];
}

/**
 * Weather context information from the API (for outfit suggestions)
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

/**
 * Individual outfit suggestion
 */
export default interface SuggestedOutfit  {
  id: number;
  name?: string;
  imagePreviewUrl: string;
  isFavorite: boolean;
  matchReason: string;
  seasons: string[];
  comment?: string;
}



/**
 * Full outfit suggestion response from the API
 */
export interface OutfitSuggestionResponse {
  weatherContext: WeatherContext;
  suggestedOutfits: SuggestedOutfit[];
  recommendationReason: string;
}
