"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import Navbar from "./Navbar";
import HeroBanner from "./HeroBanner";

export default function Header() {
  const [searchQuery, setSearchQuery] = useState("");

  return (
    <header className="w-full">
      {/* Top Bar */}
      <div className="bg-base-200 py-2">
        <div className="container mx-auto px-4">
          <div className="flex justify-between items-center text-sm">
            <div className="flex items-center gap-2 text-base-content group">
              <div className="relative">
                <svg
                  className="w-4 h-4 text-blue-500"
                  fill="currentColor"
                  viewBox="0 0 20 20"
                >
                  <path d="M2.003 5.884L10 9.882l7.997-3.998A2 2 0 0016 4H4a2 2 0 00-1.997 1.884z" />
                  <path d="M18 8.118l-8 4-8-4V14a2 2 0 002 2h12a2 2 0 002-2V8.118z" />
                </svg>
              </div>
              <span className="bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent font-medium group-hover:from-purple-600 group-hover:to-blue-600 transition-all duration-300">
                hoacateruy@gmail.com
              </span>
            </div>
            <div className="hidden md:flex items-center gap-6">
              <span className="text-base-content font-medium bg-gradient-to-r from-gray-600 to-gray-800 bg-clip-text text-transparent">
                🌟 Review Quán ăn khắp Việt Nam
              </span>
              <div className="flex gap-3">
                <Link
                  href="/vi-tien"
                  className="relative group hover:text-primary transition-all duration-300 text-base-content px-3 py-1 rounded-lg"
                >
                  <span className="relative z-10 bg-gradient-to-r from-purple-600 to-indigo-600 bg-clip-text text-transparent group-hover:from-indigo-600 group-hover:to-purple-600 transition-all duration-300">
                    📍 Vị trí
                  </span>
                  <div className="absolute inset-0 bg-gradient-to-r from-purple-100 to-indigo-100 opacity-0 group-hover:opacity-20 rounded-lg transform -skew-y-1 transition-all duration-300"></div>
                </Link>
                <Link
                  href="/khieu-nai"
                  className="relative group hover:text-primary transition-all duration-300 text-base-content px-3 py-1 rounded-lg"
                >
                  <span className="relative z-10 bg-gradient-to-r from-emerald-600 to-teal-600 bg-clip-text text-transparent group-hover:from-teal-600 group-hover:to-emerald-600 transition-all duration-300">
                    📝 Khiếu nại
                  </span>
                  <div className="absolute inset-0 bg-gradient-to-r from-emerald-100 to-teal-100 opacity-0 group-hover:opacity-20 rounded-lg transform skew-y-1 transition-all duration-300"></div>
                </Link>
                <Link
                  href="/ca-nhan"
                  className="relative group hover:text-primary transition-all duration-300 text-base-content px-3 py-1 rounded-lg"
                >
                  <span className="relative z-10 bg-gradient-to-r from-pink-600 to-rose-600 bg-clip-text text-transparent group-hover:from-rose-600 group-hover:to-pink-600 transition-all duration-300">
                    👤 Cá nhân
                  </span>
                  <div className="absolute inset-0 bg-gradient-to-r from-pink-100 to-rose-100 opacity-0 group-hover:opacity-20 rounded-lg transform -skew-y-1 transition-all duration-300"></div>
                </Link>
                <Link
                  href="/dang-xuat"
                  className="relative group hover:text-primary transition-all duration-300 text-base-content px-3 py-1 rounded-lg"
                >
                  <span className="relative z-10 bg-gradient-to-r from-red-600 to-orange-600 bg-clip-text text-transparent group-hover:from-orange-600 group-hover:to-red-600 transition-all duration-300">
                    🚪 Đăng Xuất
                  </span>
                  <div className="absolute inset-0 bg-gradient-to-r from-red-100 to-orange-100 opacity-0 group-hover:opacity-20 rounded-lg transform skew-y-1 transition-all duration-300"></div>
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Main Navigation */}
      <Navbar></Navbar>

      <HeroBanner></HeroBanner>
    </header>
  );
}
