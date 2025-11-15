"use client";

import React, { useState, useEffect } from "react";
import {
  Cloud,
  MapPin,
  Sparkles,
  Heart,
  RefreshCw,
  CloudRain,
  Sun,
  CloudSnow,
} from "lucide-react";
import { useAuth } from "../contexts/AuthContext";
import {
  getUserLocation,
  getWeatherOutfitSuggestions,
} from "../lib/api/weather";
import { OutfitSuggestionResponse, SuggestedOutfit } from "../types/weather";

// Cache key and expiration time (1 hour)
const CACHE_KEY = "weatherOutfitSuggestions";
const CACHE_EXPIRY_MS = 60 * 60 * 1000; // 1 hour

interface CachedSuggestions {
  data: OutfitSuggestionResponse;
  timestamp: number;
  userId: number;
}

const WeatherOutfitSection: React.FC = () => {
  const { user } = useAuth();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [suggestions, setSuggestions] =
    useState<OutfitSuggestionResponse | null>(null);

  // ✅ Load cached suggestions on mount
  useEffect(() => {
    if (!user?.id) return;

    const cachedData = localStorage.getItem(CACHE_KEY);
    if (cachedData) {
      try {
        const cached: CachedSuggestions = JSON.parse(cachedData);
        const now = Date.now();

        // Check if cache is still valid and belongs to current user
        if (
          cached.userId === user.id &&
          now - cached.timestamp < CACHE_EXPIRY_MS
        ) {
          console.log("✅ Loading cached weather suggestions");
          setSuggestions(cached.data);
        } else {
          console.log("⏰ Cache expired or different user - clearing");
          localStorage.removeItem(CACHE_KEY);
        }
      } catch (err) {
        console.error("Failed to parse cached suggestions:", err);
        localStorage.removeItem(CACHE_KEY);
      }
    }
  }, [user]);

  const handleGetSuggestions = async () => {
    if (!user?.accessToken || !user?.id) {
      setError("Please log in to get outfit suggestions");
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      const position = await getUserLocation();
      const { latitude, longitude } = position.coords;

      const response = await getWeatherOutfitSuggestions(
        latitude,
        longitude,
        user.accessToken
      );

      setSuggestions(response);

      // ✅ Cache the suggestions
      const cacheData: CachedSuggestions = {
        data: response,
        timestamp: Date.now(),
        userId: user.id,
      };
      localStorage.setItem(CACHE_KEY, JSON.stringify(cacheData));
      console.log("💾 Cached weather suggestions");
    } catch (err) {
      const errorMessage =
        err instanceof Error ? err.message : "Failed to get suggestions";
      setError(errorMessage);
      console.error("Error getting weather outfit suggestions:", err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleReset = () => {
    setSuggestions(null);
    setError(null);
    // ✅ Clear cache when user resets
    localStorage.removeItem(CACHE_KEY);
    console.log("🗑️ Cleared cached suggestions");
  };

  const getWeatherIcon = (weatherText: string, hasPrecipitation: boolean) => {
    if (hasPrecipitation) {
      if (weatherText.toLowerCase().includes("snow")) {
        return <CloudSnow className="w-8 h-8" />;
      }
      return <CloudRain className="w-8 h-8" />;
    }
    if (
      weatherText.toLowerCase().includes("sun") ||
      weatherText.toLowerCase().includes("clear")
    ) {
      return <Sun className="w-8 h-8" />;
    }
    return <Cloud className="w-8 h-8" />;
  };

  // Show suggestions view (replaces the banner)
  if (suggestions) {
    return (
      <section className="bg-base-200 border-y border-base-300 py-12 sm:py-16 lg:py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {/* Header with Weather Info */}
          <div className="flex items-center justify-between mb-8 flex-wrap gap-4">
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 bg-gradient-to-br from-accent to-info rounded-2xl flex items-center justify-center shadow-lg">
                {getWeatherIcon(
                  suggestions.weatherContext.weatherText,
                  suggestions.weatherContext.hasPrecipitation
                )}
              </div>
              <div>
                <h2 className="text-2xl sm:text-3xl font-bold text-base-content">
                  Your Outfit Suggestions
                </h2>
                <div className="flex items-center gap-2 text-sm text-base-content/60 flex-wrap">
                  <MapPin className="w-4 h-4" />
                  <span>{suggestions.weatherContext.locationName}</span>
                  <span>•</span>
                  <span className="font-semibold text-accent">
                    {suggestions.weatherContext.temperature}°
                    {suggestions.weatherContext.temperatureUnit}
                  </span>
                  <span>•</span>
                  <span>{suggestions.weatherContext.weatherText}</span>
                </div>
              </div>
            </div>

            {/* Refresh Button */}
            <button
              onClick={handleReset}
              className="btn btn-ghost gap-2"
              title="Try another location"
            >
              <RefreshCw className="w-5 h-5" />
              <span className="hidden sm:inline">Try Another Location</span>
            </button>
          </div>

          {/* Weather Recommendation Card */}
          <div className="bg-gradient-to-br from-accent/5 to-info/5 border border-base-300 rounded-2xl p-6 mb-8">
            <div className="flex items-start gap-4">
              <div className="w-16 h-16 bg-gradient-to-br from-accent to-info rounded-xl flex items-center justify-center flex-shrink-0">
                <Cloud className="w-8 h-8 text-accent-content" />
              </div>
              <div className="flex-1 space-y-3">
                <h3 className="font-bold text-lg text-base-content">
                  Weather Recommendation
                </h3>
                <p className="text-base-content/70 text-sm leading-relaxed">
                  {suggestions.recommendationReason}
                </p>
                <div className="flex flex-wrap gap-2">
                  <span className="bg-accent/10 text-accent px-3 py-1 rounded-full text-xs font-medium border border-accent/20">
                    {suggestions.weatherContext.seasonRecommendation}
                  </span>
                  {suggestions.weatherContext.hasPrecipitation && (
                    <span className="bg-info/10 text-info px-3 py-1 rounded-full text-xs font-medium border border-info/20">
                      {suggestions.weatherContext.precipitationType} expected
                    </span>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Suggested Outfits Grid */}
          <div>
            <div className="flex items-center gap-3 mb-6">
              <Sparkles className="w-6 h-6 text-accent" />
              <h3 className="font-bold text-xl text-base-content">
                Recommended Outfits
              </h3>
              <span className="bg-accent/10 text-accent px-3 py-1 rounded-full text-sm font-medium">
                {suggestions.suggestedOutfits.length}
              </span>
            </div>

            {suggestions.suggestedOutfits.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                {suggestions.suggestedOutfits.map((outfit) => (
                  <div
                    key={outfit.id}
                    className="bg-base-100 border border-base-300 rounded-2xl overflow-hidden hover:shadow-xl hover:border-accent/50 transition-all group"
                  >
                    {/* Outfit Image */}
                    <div className="relative aspect-square bg-base-300">
                      <img
                        src={outfit.imagePreviewUrl}
                        alt={outfit.name || "Outfit"}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                      {outfit.isFavorite && (
                        <div className="absolute top-3 right-3 bg-error rounded-full p-2 shadow-lg">
                          <Heart className="w-5 h-5 text-error-content fill-current" />
                        </div>
                      )}
                    </div>

                    {/* Outfit Info */}
                    <div className="p-5 space-y-3">
                      <h4 className="font-bold text-base-content text-lg truncate">
                        {outfit.name || "Untitled Outfit"}
                      </h4>

                      {/* Match Reason */}
                      <div className="flex items-start gap-2">
                        <Sparkles className="w-4 h-4 text-accent flex-shrink-0 mt-0.5" />
                        <p className="text-sm text-accent font-medium">
                          {outfit.matchReason}
                        </p>
                      </div>

                      {/* Seasons */}
                      {outfit.seasons.length > 0 && (
                        <div className="flex flex-wrap gap-2">
                          {outfit.seasons.map((season) => (
                            <span
                              key={season}
                              className="bg-base-200 text-base-content/70 px-2 py-1 rounded-lg text-xs font-medium"
                            >
                              {season}
                            </span>
                          ))}
                        </div>
                      )}

                      {/* Comment */}
                      {outfit.comment && (
                        <p className="text-xs text-base-content/50 line-clamp-2 italic">
                          "{outfit.comment}"
                        </p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-16 bg-base-100 rounded-2xl border border-base-300">
                <Cloud className="w-16 h-16 text-base-content/30 mx-auto mb-4" />
                <p className="text-base-content/60 text-lg font-medium mb-2">
                  No outfits found for current weather
                </p>
                <p className="text-base-content/40 text-sm mb-6">
                  Try adding outfits with season tags to your wardrobe!
                </p>
                <a href="/wardrobe/outfit" className="btn btn-accent btn-sm">
                  Go to Wardrobe
                </a>
              </div>
            )}
          </div>
        </div>
      </section>
    );
  }

  // Initial banner view (before suggestions are loaded)
  return (
    <section className="bg-base-200 border-y border-base-300 py-12 sm:py-16 lg:py-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="text-center mb-12">
          <h2 className="text-3xl sm:text-4xl lg:text-5xl font-bold mb-4">
            <span className="bg-gradient-to-r from-accent via-info to-accent bg-clip-text text-transparent">
              Weather-Based
            </span>{" "}
            Outfit Suggestions
          </h2>
          <p className="text-base-content/60 text-lg max-w-2xl mx-auto">
            Get personalized outfit recommendations based on your local weather
            conditions
          </p>
        </div>

        {/* Main Card */}
        <div className="relative overflow-hidden rounded-3xl border border-base-300 bg-gradient-to-br from-accent/5 via-info/5 to-accent/5 backdrop-blur">
          {/* Animated background elements */}
          <div className="absolute top-0 right-0 w-64 h-64 bg-accent/10 rounded-full blur-3xl"></div>
          <div className="absolute bottom-0 left-0 w-64 h-64 bg-info/10 rounded-full blur-3xl"></div>

          <div className="relative p-8 sm:p-12 lg:p-16">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-12 items-center">
              {/* Left: Icon and Text */}
              <div className="space-y-6 text-center lg:text-left">
                <div className="flex justify-center lg:justify-start">
                  <div className="w-24 h-24 bg-gradient-to-br from-accent to-info rounded-full flex items-center justify-center shadow-lg">
                    <Cloud className="w-12 h-12 text-accent-content" />
                  </div>
                </div>

                <div className="space-y-4">
                  <h3 className="text-2xl sm:text-3xl font-bold text-base-content">
                    What Should I Wear Today?
                  </h3>
                  <p className="text-base-content/70 text-base sm:text-lg leading-relaxed">
                    Let AI analyze current weather conditions at your location
                    and suggest the perfect outfits from your wardrobe. Smart,
                    personalized, and weather-aware.
                  </p>
                </div>

                {/* Features List */}
                <div className="space-y-3 pt-4">
                  {[
                    { icon: MapPin, text: "Uses your current location" },
                    { icon: Cloud, text: "Real-time weather analysis" },
                    { icon: Sparkles, text: "AI-powered recommendations" },
                  ].map((feature, idx) => (
                    <div
                      key={idx}
                      className="flex items-center gap-3 text-base-content/70"
                    >
                      <div className="w-8 h-8 bg-accent/10 rounded-lg flex items-center justify-center">
                        <feature.icon className="w-4 h-4 text-accent" />
                      </div>
                      <span className="text-sm">{feature.text}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Right: CTA */}
              <div className="space-y-6">
                <div className="bg-base-100/50 backdrop-blur rounded-2xl p-8 border border-base-300">
                  <div className="space-y-6">
                    {/* Button */}
                    <button
                      onClick={handleGetSuggestions}
                      disabled={isLoading || !user}
                      className="w-full bg-gradient-to-r from-accent to-info hover:from-accent/90 hover:to-info/90 text-accent-content font-bold py-4 px-8 rounded-xl transition-all disabled:opacity-50 disabled:cursor-not-allowed shadow-lg hover:shadow-xl transform hover:scale-[1.02] flex items-center justify-center gap-3"
                    >
                      {isLoading ? (
                        <>
                          <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-accent-content"></div>
                          <span>Getting suggestions...</span>
                        </>
                      ) : (
                        <>
                          <Sparkles className="w-6 h-6" />
                          <span>Get Outfit Suggestions</span>
                        </>
                      )}
                    </button>

                    {/* Error Message */}
                    {error && (
                      <div className="bg-error/10 border border-error/20 text-error px-4 py-3 rounded-xl text-sm">
                        {error}
                      </div>
                    )}

                    {/* Login Prompt */}
                    {!user && (
                      <div className="bg-warning/10 border border-warning/20 text-warning px-4 py-3 rounded-xl text-sm text-center">
                        Please log in to get personalized outfit suggestions
                      </div>
                    )}

                    {/* Info */}
                    <p className="text-base-content/50 text-xs text-center">
                      We'll request your location permission to provide accurate
                      weather data
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default WeatherOutfitSection;
