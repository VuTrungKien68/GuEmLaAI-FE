import Image from "next/image";
import Link from "next/link";
import { useState } from "react";

export default function HeroBanner() {
  return (
    <div
      className="hero h-20 md:h-26 lg:h-32 relative z-10"
      style={{
        backgroundImage: "url(/blog.jpg)",
      }}
    >
      <div className="hero-overlay bg-opacity-60"></div>
      <div className="hero-content text-neutral-content text-center">
        <div className="max-w-lg">
          <h1 className="mb-5 text-3xl md:text-4xl lg:text-5xl font-bold">
            Tạo bài viết
          </h1>
        </div>
      </div>
    </div>
  );
}
