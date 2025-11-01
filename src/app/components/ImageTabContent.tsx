import React from "react";
import {
  Upload,
  FileImage,
  Palette,
  Crop,
  Filter,
  Sparkles,
} from "lucide-react";
import PublicCollectionsSection from "./PublicCollectionsSection";

interface ImageTabContentProps {
  onImageAction?: (action: string, data?: unknown) => void;
}

interface ImageTool {
  id: string;
  icon: React.ComponentType<any>;
  title: string;
  subtitle?: string;
  color: string;
  isNew?: boolean;
}

const imageTools: ImageTool[] = [
  {
    id: "new-image",
    icon: FileImage,
    title: "New image",
    color: "bg-blue-500",
  },
  {
    id: "upload-image",
    icon: Upload,
    title: "Upload image",
    color: "bg-green-500",
  },
  {
    id: "ai-image-generator",
    icon: Sparkles,
    title: "AI image generator",
    color: "bg-purple-500",
    isNew: true,
  },
  {
    id: "background-remover",
    icon: Crop,
    title: "Background remover",
    color: "bg-orange-500",
  },
  {
    id: "image-enhancer",
    icon: Filter,
    title: "Image enhancer",
    color: "bg-pink-500",
  },
  {
    id: "color-palette",
    icon: Palette,
    title: "Color palette",
    color: "bg-teal-500",
  },
];

const defaultCategories = [
  "Recommended",
  "Social media",
  "Marketing",
  "Education",
  "Personal",
];

const ImageTabContent: React.FC<ImageTabContentProps> = ({ onImageAction }) => {
  const [selectedCategory, setSelectedCategory] = React.useState(
    defaultCategories[0]
  );

  return (
    <div>
      {/* Image Tools Section */}
      <section className="p-6">
        <h2 className="text-lg font-semibold text-gray-900 mb-6">
          You may want to try
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4 mb-8">
          {imageTools.map((tool) => (
            <div key={tool.id} className="relative">
              <div
                className="bg-white rounded-xl p-6 shadow-sm hover:shadow-md transition-shadow cursor-pointer group"
                onClick={() => onImageAction?.(tool.id)}
              >
                <div
                  className={`w-16 h-16 ${tool.color} rounded-xl flex items-center justify-center text-white mb-4 group-hover:scale-105 transition-transform`}
                >
                  <tool.icon className="w-8 h-8" />
                </div>
                <h3 className="font-medium text-gray-900 text-sm">
                  {tool.title}
                </h3>
                {tool.subtitle && (
                  <p className="text-xs text-gray-500 mt-1">{tool.subtitle}</p>
                )}
              </div>

              {/* New Badge */}
              {tool.isNew && (
                <span className="absolute -top-2 -right-2 bg-red-500 text-white text-xs px-2 py-1 rounded-full font-medium">
                  NEW
                </span>
              )}
            </div>
          ))}
        </div>
      </section>

      {/* Template Categories for Images */}
      <section className="p-6">
        <h2 className="text-lg font-semibold text-gray-900 mb-6">
          Simplify creation with AI templates
        </h2>

        {/* Template Categories */}
        <div className="flex space-x-4 mb-6">
          {defaultCategories.map((category) => (
            <button
              key={category}
              className={`px-4 py-2 rounded-lg text-sm transition-all ${
                selectedCategory === category
                  ? "bg-gray-900 text-white"
                  : "bg-gray-100 hover:bg-gray-200 text-gray-700"
              }`}
              onClick={() => setSelectedCategory(category)}
            >
              {category}
            </button>
          ))}
        </div>

        {/* Image Templates Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
          {/* Example templates - you can replace with actual data */}
          {[
            { id: "new-image", title: "New image", color: "bg-gray-200" },
            {
              id: "instagram-post",
              title: "Instagram post",
              color: "bg-gradient-to-br from-purple-400 to-pink-400",
            },
            {
              id: "instagram-story",
              title: "Instagram story",
              color: "bg-gradient-to-br from-blue-400 to-purple-400",
            },
            {
              id: "youtube-thumbnail",
              title: "YouTube thumbnail",
              color: "bg-gradient-to-br from-red-400 to-orange-400",
            },
            {
              id: "tiktok",
              title: "TikTok",
              color: "bg-gradient-to-br from-yellow-400 to-pink-400",
            },
          ].map((template, index) => (
            <div
              key={template.id}
              className="bg-white rounded-xl shadow-sm hover:shadow-md transition-shadow cursor-pointer group"
              onClick={() => onImageAction?.("template-select", template.id)}
            >
              <div
                className={`${template.color} h-32 rounded-t-xl flex items-center justify-center`}
              >
                {template.id === "new-image" ? (
                  <div className="w-12 h-12 bg-gray-400 rounded-lg flex items-center justify-center">
                    <FileImage className="w-6 h-6 text-gray-600" />
                  </div>
                ) : (
                  <div className="w-16 h-16 bg-white bg-opacity-20 rounded-lg"></div>
                )}
              </div>
              <div className="p-4">
                <h4 className="font-medium text-sm text-gray-900">
                  {template.title}
                </h4>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Public Collections Section */}
      <PublicCollectionsSection />
    </div>
  );
};

export default ImageTabContent;
