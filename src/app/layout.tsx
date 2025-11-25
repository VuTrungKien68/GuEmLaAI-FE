import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { AuthProvider } from "./contexts/AuthContext";
import { ThemeProvider } from "./contexts/ThemeContext";
import { usePageTracking } from './hooks/usePageTracking';
import PageTracker from "./components/PageTracker";
import { SidebarProvider } from "./contexts/SidebarContext";

// Configure Inter font with optimal settings
const inter = Inter({
  subsets: ["latin", "vietnamese"],
  display: "swap", // Improves loading performance
  variable: "--font-inter", // CSS variable for custom usage
  weight: ["100", "200", "300", "400", "500", "600", "700", "800", "900"], // All weight variants
});

export const metadata: Metadata = {
  title: "GuEmLaAI - AI Fashion Design & Virtual Try-On",
  description:
    "Transform your fashion ideas with AI-powered design tools and virtual try-on technology",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="h-full">
      <body className="h-full overflow-y-auto">
        <ThemeProvider>
          <AuthProvider>
            <PageTracker /> 
            <SidebarProvider>
              {children}
            </SidebarProvider>
          </AuthProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
