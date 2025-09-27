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
  title: "GuEmLaAi?",
  description: "Phối đồ thông minh với sự trợ giúp của AI",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="vi">
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
      </head>
      <body
        className={`${inter.className} antialiased`}
        suppressHydrationWarning={true}
      >
        <AuthProvider>{children}</AuthProvider>
      </body>
    </html>
  );
}
