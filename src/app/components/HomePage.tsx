"use client";

import React, { useState } from "react";
import WeatherOutfitSection from "./WeatherOutfitSection";
import {
  Play,
  Sparkles,
  Shirt,
  Camera,
  RefreshCw,
  ArrowRight,
  TrendingUp,
} from "lucide-react";
import Link from "next/link";
import PublicCollectionsSection from "./PublicCollectionsSection";
import ResponsiveNavigation from "./ResponsiveNavigation";

interface FeatureCard {
  id: string;
  title: string;
  description: string;
  icon: React.ReactNode;
  gradient: string;
  link: string;
}

const HomePage: React.FC = () => {
  const [hoveredCard, setHoveredCard] = useState<string | null>(null);

  const featureCards: FeatureCard[] = [
    {
      id: "tryon",
      title: "Virtual Try-On",
      description: "AI-powered clothing try-on with realistic visualization",
      icon: <Shirt size={32} />,
      gradient: "from-accent-cyan to-blue-500",
      link: "/generate",
    },
    {
      id: "product",
      title: "Product to Model",
      description: "Transform product images into lifestyle shots",
      icon: <Camera size={32} />,
      gradient: "from-purple-500 to-accent-red",
      link: "/workshop/product-to-model",
    },
    {
      id: "model-swap",
      title: "Model Swap",
      description: "Swap models while keeping the outfit intact",
      icon: <RefreshCw size={32} />,
      gradient: "from-accent-red to-pink-500",
      link: "/workshop/model-swap",
    },
    {
      id: "suggest",
      title: "Outfit Suggest",
      description: "Get AI-powered outfit recommendations",
      icon: <Sparkles size={32} />,
      gradient: "from-accent-gold to-yellow-500",
      link: "/suggest",
    },
    {
      id: "wardrobe",
      title: "Wardrobe",
      description: "Organize and manage your digital wardrobe",
      icon: <Shirt size={32} />,
      gradient: "from-blue-500 to-accent-cyan",
      link: "/wardrobe",
    },
    {
      id: "collections",
      title: "Collections",
      description: "Browse and share outfit collections",
      icon: <Play size={32} />,
      gradient: "from-pink-500 to-accent-red",
      link: "/collections",
    },
  ];

  return (
    <main className="bg-base-100 text-base-content min-h-screen">
      {/* Responsive Navigation */}
      <ResponsiveNavigation />

      {/* Hero Banner Section */}
      <section className="relative overflow-hidden border-b border-base-300 z-0">
        <div className="absolute inset-0 bg-gradient-hero opacity-40"></div>

        {/* Animated background elements */}
        <div className="absolute top-0 left-1/4 w-96 h-96 bg-accent/5 rounded-full blur-3xl"></div>
        <div className="absolute bottom-0 right-1/4 w-96 h-96 bg-error/5 rounded-full blur-3xl"></div>

        <div className="relative  max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-20 lg:py-28">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-16 items-center">
            {/* Text Content */}
            <div className="space-y-6 sm:space-y-8">
              <div className="space-y-2">
                <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight">
                  <span className="bg-gradient-to-r from-accent via-error to-warning bg-clip-text text-transparent">
                    AI-Powered
                  </span>
                  <br />
                  Fashion Studio
                </h1>
                <p className="text-lg sm:text-xl text-base-content/60">
                  Transform your wardrobe with cutting-edge AI technology
                </p>
              </div>

              <p className="text-base-content/60 text-base sm:text-lg leading-relaxed max-w-lg">
                Try clothes virtually, generate outfit ideas, and manage your
                digital wardrobe all in one place. Experience the future of
                fashion with our AI-powered platform.
              </p>
            </div>

            {/* Hero Image Placeholder */}
            <div className="relative h-64 sm:h-96 lg:h-full min-h-80">
              <div className="absolute inset-0 bg-gradient-to-br from-accent/10 to-error/10 rounded-2xl border border-base-300 overflow-hidden">
                <div className="absolute inset-0 flex items-center justify-center">
                  <div className="text-center space-y-4">
                    <div className="w-20 h-20 sm:w-24 sm:h-24 mx-auto bg-gradient-to-br from-accent to-error rounded-full flex items-center justify-center">
                      <Sparkles
                        size={40}
                        className="sm:w-14 sm:h-14 text-accent-content"
                      />
                    </div>
                    <p className="text-base-content/60 text-sm sm:text-base">
                      Hero Image Showcase
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Public Collections Inline Section */}
      <div id="public-collections" className="bg-gradient-hero">
        <PublicCollectionsSection />
      </div>

      <WeatherOutfitSection />
      
      {/* Footer Section */}
      <footer className="bg-base-200 border-t border-base-300 mt-12 sm:mt-16 lg:mt-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 lg:py-20">
          {/* Main Footer Content */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 sm:gap-12 mb-12">
            {/* Brand Section */}
            <div className="space-y-4">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 bg-gradient-to-br from-accent to-error rounded-lg flex items-center justify-center">
                  <Sparkles size={20} className="text-accent-content" />
                </div>
                <h3 className="text-xl font-bold text-base-content">
                  GuEmLaAi
                </h3>
              </div>
              <p className="text-base-content/60 text-sm leading-relaxed">
                AI-powered fashion studio transforming the way you create,
                manage, and share stunning fashion content.
              </p>
              <div className="flex gap-3 pt-2">
                {/* Social Links */}
                <a
                  href="#"
                  className="w-10 h-10 bg-base-300 hover:bg-accent/20 rounded-lg flex items-center justify-center text-base-content/60 hover:text-accent transition-all"
                >
                  <svg
                    className="w-5 h-5"
                    fill="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path d="M23 3a10.9 10.9 0 01-3.14 1.53 4.48 4.48 0 00-7.86 3v1A10.66 10.66 0 013 4s-4 9 5 13a11.64 11.64 0 01-7 2s9 5 20 5a9.5 9.5 0 00-9-5.5c4.75 2.25 7-7 7-7a4.5 4.5 0 01-.08-.83A7.72 7.72 0 0023 3z" />
                  </svg>
                </a>
                <a
                  href="#"
                  className="w-10 h-10 bg-base-300 hover:bg-accent/20 rounded-lg flex items-center justify-center text-base-content/60 hover:text-accent transition-all"
                >
                  <svg
                    className="w-5 h-5"
                    fill="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path d="M18 2h-3a6 6 0 00-6 6v3H7v4h2v8h4v-8h3l1-4h-4V8a2 2 0 012-2h3z" />
                  </svg>
                </a>
                <a
                  href="#"
                  className="w-10 h-10 bg-base-300 hover:bg-accent/20 rounded-lg flex items-center justify-center text-base-content/60 hover:text-accent transition-all"
                >
                  <svg
                    className="w-5 h-5"
                    fill="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <rect x="2" y="2" width="20" height="20" rx="5" ry="5" />
                    <path
                      d="M16.5 7.5a2.5 2.5 0 11-5 0 2.5 2.5 0 015 0z"
                      fill="currentColor"
                      style={{ opacity: 0.5 }}
                    />
                    <circle
                      cx="12"
                      cy="12"
                      r="4"
                      fill="currentColor"
                      style={{ opacity: 0.5 }}
                    />
                  </svg>
                </a>
              </div>
            </div>

            {/* Product Links */}
            <div className="space-y-4">
              <h4 className="text-sm font-bold text-white uppercase tracking-widest">
                Product
              </h4>
              <ul className="space-y-2">
                <li>
                  <a
                    href="/generate"
                    className="text-base-content/60 hover:text-accent text-sm transition-colors"
                  >
                    Virtual Try-On
                  </a>
                </li>
                <li>
                  <a
                    href="/workshop/product-to-model"
                    className="text-base-content/60 hover:text-accent text-sm transition-colors"
                  >
                    Product to Model
                  </a>
                </li>
                <li>
                  <a
                    href="/workshop/model-swap"
                    className="text-base-content/60 hover:text-accent text-sm transition-colors"
                  >
                    Model Swap
                  </a>
                </li>
                <li>
                  <a
                    href="/wardrobe"
                    className="text-base-content/60 hover:text-accent text-sm transition-colors"
                  >
                    Wardrobe
                  </a>
                </li>
              </ul>
            </div>

            {/* Company Links */}
            <div className="space-y-4">
              <h4 className="text-sm font-bold text-base-content uppercase tracking-widest">
                Company
              </h4>
              <ul className="space-y-2">
                <li>
                  <a
                    href="/faq"
                    className="text-base-content/60 hover:text-accent text-sm transition-colors"
                  >
                    FAQ
                  </a>
                </li>
                <li>
                  <a
                    href="#"
                    className="text-base-content/60 hover:text-accent text-sm transition-colors"
                  >
                    About Us
                  </a>
                </li>
                <li>
                  <a
                    href="#"
                    className="text-base-content/60 hover:text-accent text-sm transition-colors"
                  >
                    Blog
                  </a>
                </li>
                <li>
                  <a
                    href="#"
                    className="text-base-content/60 hover:text-accent text-sm transition-colors"
                  >
                    Careers
                  </a>
                </li>
              </ul>
            </div>

            {/* Legal Links */}
            <div className="space-y-4">
              <h4 className="text-sm font-bold text-base-content uppercase tracking-widest">
                Legal
              </h4>
              <ul className="space-y-2">
                <li>
                  <a
                    href="#"
                    className="text-base-content/60 hover:text-accent text-sm transition-colors"
                  >
                    Privacy Policy
                  </a>
                </li>
                <li>
                  <a
                    href="#"
                    className="text-base-content/60 hover:text-accent text-sm transition-colors"
                  >
                    Terms of Service
                  </a>
                </li>
                <li>
                  <a
                    href="#"
                    className="text-base-content/60 hover:text-accent text-sm transition-colors"
                  >
                    Contact
                  </a>
                </li>
                <li>
                  <a
                    href="/referral"
                    className="text-base-content/60 hover:text-accent text-sm transition-colors"
                  >
                    Referral
                  </a>
                </li>
              </ul>
            </div>
          </div>

          {/* Divider */}
          <div className="border-t border-base-300 my-8"></div>

          {/* Bottom Footer */}
          <div className="flex flex-col sm:flex-row justify-between items-center gap-4 text-sm text-base-content/50">
            <p>&copy; 2025 GuEmLaAi. All rights reserved.</p>
            <div className="flex gap-6">
              <a href="#" className="hover:text-accent transition-colors">
                Sitemap
              </a>
              <a href="#" className="hover:text-accent transition-colors">
                Cookie Settings
              </a>
              <a href="#" className="hover:text-accent transition-colors">
                Status
              </a>
            </div>
          </div>
        </div>
      </footer>
    </main>
  );
};

export default HomePage;
