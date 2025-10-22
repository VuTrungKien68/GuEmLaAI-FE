import { useEffect, useState } from "react";

interface ViewportState {
  width: number;
  height: number;
  isMobile: boolean;
  isTablet: boolean;
  isDesktop: boolean;
  isLargeDesktop: boolean;
}

export const useResponsive = () => {
  const [viewport, setViewport] = useState<ViewportState>({
    width: typeof window !== "undefined" ? window.innerWidth : 0,
    height: typeof window !== "undefined" ? window.innerHeight : 0,
    isMobile: false,
    isTablet: false,
    isDesktop: false,
    isLargeDesktop: false,
  });

  useEffect(() => {
    const handleResize = () => {
      const width = window.innerWidth;
      const height = window.innerHeight;

      setViewport({
        width,
        height,
        isMobile: width < 768, // < md
        isTablet: width >= 768 && width < 1024, // md to lg
        isDesktop: width >= 1024 && width < 1536, // lg to 2xl
        isLargeDesktop: width >= 1536, // 2xl+
      });
    };

    // Initial call
    handleResize();

    // Add event listener
    window.addEventListener("resize", handleResize);

    // Cleanup
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  return viewport;
};

// Hook for checking specific breakpoint
export const useBreakpoint = (breakpoint: "sm" | "md" | "lg" | "xl" | "2xl") => {
  const [matches, setMatches] = useState(false);

  useEffect(() => {
    const breakpoints = {
      sm: 640,
      md: 768,
      lg: 1024,
      xl: 1280,
      "2xl": 1536,
    };

    const query = `(min-width: ${breakpoints[breakpoint]}px)`;
    const media = window.matchMedia(query);

    const handleChange = () => {
      setMatches(media.matches);
    };

    // Initial check
    handleChange();

    // Listen for changes
    media.addEventListener("change", handleChange);

    return () => media.removeEventListener("change", handleChange);
  }, [breakpoint]);

  return matches;
};

// Hook for media query
export const useMediaQuery = (query: string) => {
  const [matches, setMatches] = useState(false);

  useEffect(() => {
    const media = window.matchMedia(query);

    const handleChange = () => {
      setMatches(media.matches);
    };

    // Initial check
    handleChange();

    // Listen for changes
    media.addEventListener("change", handleChange);

    return () => media.removeEventListener("change", handleChange);
  }, [query]);

  return matches;
};
