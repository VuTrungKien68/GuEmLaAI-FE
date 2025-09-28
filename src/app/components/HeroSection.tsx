import React from "react";
import { Video, Image } from "lucide-react";

interface HeroSectionProps {
  title?: string;
  subtitle?: string;
  onVideoClick?: () => void;
  onImageClick?: () => void;
  activeTab?: "video" | "image";
}

const HeroSection: React.FC<HeroSectionProps> = ({
  title = "Create stunning fashion visuals with AI",
  subtitle = "Transform your ideas into reality with AI-powered fashion design and virtual try-on technology.",
  onVideoClick,
  onImageClick,
  activeTab = "video",
}) => {
  return (
    <section className="bg-gradient-to-br from-cyan-400 via-blue-500 to-blue-600 text-white p-8 m-6 rounded-xl">
      <div className="max-w-4xl">
        <h1 className="text-4xl font-bold mb-4">{title}</h1>
        <p className="text-xl mb-8 opacity-90">{subtitle}</p>

        <div className="flex justify-center">
          <div className="bg-gradient-to-r from-cyan-500 via-blue-600 to-blue-700 backdrop-blur-sm rounded-full p-1 inline-flex border border-white border-opacity-30 shadow-lg">
            <button
              className={`flex items-center space-x-2 px-6 py-3 rounded-full transition-all font-medium ${
                activeTab === "video"
                  ? "bg-gradient-to-r from-cyan-300 via-blue-400 to-blue-500 !text-white shadow-lg border border-white border-opacity-50"
                  : "!text-white hover:bg-white hover:bg-opacity-20"
              }`}
              onClick={onVideoClick}
            >
              <Video size={20} />
              <span>Video</span>
            </button>
            <button
              className={`flex items-center space-x-2 px-6 py-3 rounded-full transition-all font-medium ${
                activeTab === "image"
                  ? "bg-gradient-to-r from-cyan-300 via-blue-400 to-blue-500 !text-white shadow-lg border border-white border-opacity-50"
                  : "!text-white hover:bg-white hover:bg-opacity-20"
              }`}
              onClick={onImageClick}
            >
              <Image size={20} />
              <span>Image</span>
            </button>
          </div>
        </div>
      </div>
    </section>
  );
};

export default HeroSection;
