"use client";

import { useEffect, useState, useCallback, useRef } from "react";

const TOUR_COMPLETED_KEY = "guemlaai_homepage_tour_completed";

export const useHomepageTour = () => {
    const [isReady, setIsReady] = useState(false);
    const [tourCompleted, setTourCompleted] = useState(false);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const tourRef = useRef<any>(null);

    // Check if tour has been completed before
    useEffect(() => {
        if (typeof window !== "undefined") {
            const completed = localStorage.getItem(TOUR_COMPLETED_KEY);
            setTourCompleted(completed === "true");
        }
    }, []);

    // Initialize Shepherd.js
    useEffect(() => {
        const initShepherd = async () => {
            if (typeof window === "undefined") return;

            try {
                // Dynamically import Shepherd.js
                const Shepherd = (await import("shepherd.js")).default;

                // Create tour instance with modal overlay for highlight effect
                const tour = new Shepherd.Tour({
                    useModalOverlay: true,
                    exitOnEsc: true,
                    keyboardNavigation: true,
                    defaultStepOptions: {
                        classes: "shepherd-theme-custom",
                        scrollTo: { behavior: "smooth" as ScrollBehavior, block: "center" as ScrollLogicalPosition },
                        cancelIcon: {
                            enabled: true,
                        },
                        modalOverlayOpeningPadding: 8,
                        modalOverlayOpeningRadius: 8,
                    },
                });

                // Step 1: Welcome (no element attachment - centered modal)
                tour.addStep({
                    id: "welcome",
                    title: "👋 Welcome to GuEmLaAI!",
                    text: "Your AI-powered fashion studio that transforms how you create, manage, and style outfits.<br/><br/>Let's take a quick tour to help you get started!",
                    buttons: [
                        {
                            text: "Skip Tour",
                            action: tour.cancel,
                            secondary: true,
                        },
                        {
                            text: "Let's Go! →",
                            action: tour.next,
                        },
                    ],
                });

                // Step 2: Navigation Sidebar
                tour.addStep({
                    id: "navigation",
                    title: "🧭 Navigation",
                    text: `Use the sidebar to access all features:
                    <ul style="margin-top: 8px; padding-left: 16px; list-style: disc;">
                      <li><strong>Workshop</strong> - Virtual try-on & AI tools</li>
                      <li><strong>Wardrobe</strong> - Manage your items</li>
                      <li><strong>Calendar</strong> - Plan your outfits</li>
                      <li><strong>Credits</strong> - Check your usage</li>
                    </ul>`,
                    attachTo: {
                        element: "#navigation-sidebar",
                        on: "right" as const,
                    },
                    // Skip this step if sidebar is not visible (mobile/tablet)
                    beforeShowPromise: function () {
                        return new Promise<void>((resolve) => {
                            const sidebar = document.querySelector("#navigation-sidebar");
                            if (sidebar && window.getComputedStyle(sidebar).display !== "none") {
                                resolve();
                            } else {
                                // Skip to next step if sidebar is hidden
                                tour.next();
                            }
                        });
                    },
                    buttons: [
                        {
                            text: "← Back",
                            action: tour.back,
                            secondary: true,
                        },
                        {
                            text: "Next →",
                            action: tour.next,
                        },
                    ],
                });

                // Step 3: Hero Section
                tour.addStep({
                    id: "hero-section",
                    title: "🎨 AI-Powered Fashion",
                    text: "This is your fashion command center! Use cutting-edge AI technology to try clothes virtually, generate outfit ideas, and manage your digital wardrobe.",
                    attachTo: {
                        element: "#hero-banner",
                        on: "bottom" as const,
                    },
                    buttons: [
                        {
                            text: "← Back",
                            action: tour.back,
                            secondary: true,
                        },
                        {
                            text: "Next →",
                            action: tour.next,
                        },
                    ],
                });

                // Step 4: Public Collections
                tour.addStep({
                    id: "public-collections",
                    title: "✨ Trending Collections",
                    text: "Discover curated outfit inspirations from our community! Save your favorites to your wardrobe with just one click.",
                    attachTo: {
                        element: "#public-collections",
                        on: "top" as const,
                    },
                    buttons: [
                        {
                            text: "← Back",
                            action: tour.back,
                            secondary: true,
                        },
                        {
                            text: "Next →",
                            action: tour.next,
                        },
                    ],
                });

                // Step 5: Weather Section
                tour.addStep({
                    id: "weather-section",
                    title: "🌤️ Weather-Based Suggestions",
                    text: "Get personalized outfit recommendations based on your local weather! Our AI considers temperature, humidity, and conditions to suggest the perfect outfit.",
                    attachTo: {
                        element: "#weather-outfit-section",
                        on: "top" as const,
                    },
                    buttons: [
                        {
                            text: "← Back",
                            action: tour.back,
                            secondary: true,
                        },
                        {
                            text: "Next →",
                            action: tour.next,
                        },
                    ],
                });

                // Step 6: Help Button
                tour.addStep({
                    id: "help-button",
                    title: "❓ Need Help?",
                    text: "You can restart this tour anytime by clicking the help button. It's always in the bottom-right corner!",
                    attachTo: {
                        element: "#tour-help-button",
                        on: "top-start" as const,
                    },
                    buttons: [
                        {
                            text: "← Back",
                            action: tour.back,
                            secondary: true,
                        },
                        {
                            text: "Finish Tour ✓",
                            action: tour.complete,
                        },
                    ],
                });

                // Handle tour completion
                tour.on("complete", () => {
                    localStorage.setItem(TOUR_COMPLETED_KEY, "true");
                    setTourCompleted(true);
                });

                tour.on("cancel", () => {
                    localStorage.setItem(TOUR_COMPLETED_KEY, "true");
                    setTourCompleted(true);
                });

                tourRef.current = tour;
                setIsReady(true);

                // Auto-start tour for first-time users (after a short delay)
                const hasSeenTour = localStorage.getItem(TOUR_COMPLETED_KEY);
                if (!hasSeenTour) {
                    setTimeout(() => {
                        tour.start();
                    }, 1000);
                }
            } catch (error) {
                console.error("Failed to initialize Shepherd.js:", error);
            }
        };

        initShepherd();

        // Cleanup
        return () => {
            if (tourRef.current && tourRef.current.isActive()) {
                tourRef.current.cancel();
            }
        };
    }, []);

    const startTour = useCallback(() => {
        if (tourRef.current) {
            tourRef.current.start();
        }
    }, []);

    const resetTour = useCallback(() => {
        localStorage.removeItem(TOUR_COMPLETED_KEY);
        setTourCompleted(false);
        if (tourRef.current) {
            tourRef.current.start();
        }
    }, []);

    return {
        isReady,
        tourCompleted,
        startTour,
        resetTour,
    };
};

export default useHomepageTour;