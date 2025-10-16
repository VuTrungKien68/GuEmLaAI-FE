import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { AuthProvider } from "./contexts/AuthContext";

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
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="vi" suppressHydrationWarning>
      <body
        className={`${inter.className} antialiased`}
        suppressHydrationWarning
      >
        <AuthProvider>{children}</AuthProvider>
      </body>
    </html>
  );
}
