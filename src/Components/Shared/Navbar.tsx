"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";

export default function Navbar() {
  return (
    <div className="navbar bg-base-100 shadow-sm relative z-50">
      <div className="navbar-start">
        <div className="dropdown">
          <div tabIndex={0} role="button" className="btn btn-ghost lg:hidden">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              className="h-5 w-5"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              {" "}
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2"
                d="M4 6h16M4 12h8m-8 6h16"
              />{" "}
            </svg>
          </div>
          <ul
            tabIndex={0}
            className="menu menu-sm dropdown-content bg-base-100 rounded-box z-[1] mt-3 w-52 p-2 shadow"
          >
            <li>
              <a className="text-base-content">Item 1</a>
            </li>
            <li>
              <a className="text-base-content">Parent</a>
              <ul className="p-2">
                <li>
                  <a className="text-base-content">Submenu 1</a>
                </li>
                <li>
                  <a className="text-base-content">Submenu 2</a>
                </li>
              </ul>
            </li>
            <li>
              <a className="text-base-content">Item 3</a>
            </li>
          </ul>
        </div>
        <a className="btn btn-ghost text-xl">
          <Image src="/logo.png" alt="Logo" width={150} height={70} />
        </a>
      </div>
      <div className="navbar-center hidden lg:flex">
        <ul className="menu menu-horizontal px-1 text-base-content">
          <li>
            <Link
              href="/"
              className="relative group text-base-content text-lg px-6 py-3 font-medium hover:bg-transparent transition-all duration-300"
            >
              <span className="relative z-10 bg-gradient-to-r from-purple-600 to-blue-600 bg-clip-text text-transparent group-hover:from-blue-600 group-hover:to-purple-600 transition-all duration-300">
                🏠 Trang Chủ
              </span>
              <div className="absolute inset-0 bg-gradient-to-r from-purple-100 to-blue-100 opacity-0 group-hover:opacity-20 rounded-lg transform -skew-y-1 transition-all duration-300"></div>
              <div className="absolute bottom-0 left-1/2 transform -translate-x-1/2 w-0 h-1 bg-gradient-to-r from-purple-500 to-blue-500 rounded-full group-hover:w-16 transition-all duration-300"></div>
            </Link>
          </li>
          <li>
            <details className="group">
              <summary className="relative group text-base-content text-lg px-6 py-3 font-medium hover:bg-transparent transition-all duration-300 cursor-pointer">
                <span className="relative z-10 bg-gradient-to-r from-emerald-600 to-green-600 bg-clip-text text-transparent group-hover:from-green-600 group-hover:to-emerald-600 transition-all duration-300">
                  ⚙️ Lựa Chọn
                </span>
                <div className="absolute inset-0 bg-gradient-to-r from-emerald-100 to-green-100 opacity-0 group-hover:opacity-20 rounded-lg transform skew-y-1 transition-all duration-300"></div>
                <div className="absolute bottom-0 left-1/2 transform -translate-x-1/2 w-0 h-1 bg-gradient-to-r from-emerald-500 to-green-500 rounded-full group-hover:w-16 transition-all duration-300"></div>
              </summary>
              <ul className="p-2 bg-base-100 shadow-xl border-2 border-dashed border-gray-200 rounded-lg min-w-[250px] mt-2">
                <li>
                  <Link
                    href="/tao-bai-viet"
                    className="relative group text-base-content text-base px-4 py-3 hover:bg-transparent transition-all duration-300 rounded-lg"
                  >
                    <span className="relative z-10 bg-gradient-to-r from-pink-600 to-rose-600 bg-clip-text text-transparent group-hover:from-rose-600 group-hover:to-pink-600 transition-all duration-300">
                      ✏️ Tạo Bài Viết
                    </span>
                    <div className="absolute inset-0 bg-gradient-to-r from-pink-100 to-rose-100 opacity-0 group-hover:opacity-25 rounded-lg transform -skew-y-1 transition-all duration-300"></div>
                  </Link>
                </li>
                <li>
                  <Link
                    href="/quan-ly-mon-an"
                    className="relative group text-base-content text-base px-4 py-3 hover:bg-transparent transition-all duration-300 rounded-lg"
                  >
                    <span className="relative z-10 bg-gradient-to-r from-orange-600 to-yellow-600 bg-clip-text text-transparent group-hover:from-yellow-600 group-hover:to-orange-600 transition-all duration-300">
                      🍽️ Quản Lý Món Ăn
                    </span>
                    <div className="absolute inset-0 bg-gradient-to-r from-orange-100 to-yellow-100 opacity-0 group-hover:opacity-25 rounded-lg transform skew-y-1 transition-all duration-300"></div>
                  </Link>
                </li>
              </ul>
            </details>
          </li>
        </ul>
      </div>
      <div className="navbar-end">
        <div className="relative group">
          <input
            type="text"
            placeholder="🔍 Tìm kiếm..."
            className="input input-bordered w-48 md:w-80 lg:w-96 text-base-content bg-white border-2 border-dashed border-gray-300 focus:border-purple-400 focus:outline-none focus:ring-2 focus:ring-purple-200 transition-all duration-300 rounded-lg shadow-sm group-hover:shadow-md"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-purple-100 to-blue-100 opacity-0 group-hover:opacity-10 rounded-lg pointer-events-none transition-all duration-300"></div>
        </div>
      </div>
    </div>
  );
}
