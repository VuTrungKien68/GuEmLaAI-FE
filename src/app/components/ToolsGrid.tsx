import React from "react";
import { Video, Sparkles, Type, Lightbulb, Scissors } from "lucide-react";
import { ToolCard } from "../types/capcut";

interface ToolsGridProps {
  title?: string;
  tools?: ToolCard[];
  onToolClick?: (toolId: string) => void;
}

const defaultTools: ToolCard[] = [
  {
    id: "new-video",
    icon: Video,
    title: "New video",
    color: "bg-blue-500",
  },
  {
    id: "free-ai-video",
    icon: Sparkles,
    title: "Free AI video maker",
    color: "bg-purple-500",
    isHot: true,
  },
  {
    id: "ai-captions",
    icon: Type,
    title: "AI captions",
    color: "bg-green-500",
    isHot: true,
  },
  {
    id: "brainstorm",
    icon: Lightbulb,
    title: "Brainstorm with AI",
    color: "bg-orange-500",
    isHot: true,
  },
  {
    id: "long-video-shorts",
    icon: Scissors,
    title: "Long video to shorts",
    color: "bg-red-500",
  },
];

const ToolsGrid: React.FC<ToolsGridProps> = ({
  title = "You may want to try",
  tools = defaultTools,
  onToolClick,
}) => {
  return (
    <section className="p-6">
      <h2 className="text-lg font-semibold text-gray-900 mb-6">{title}</h2>

      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4 mb-8">
        {tools.map((tool) => (
          <div key={tool.id} className="relative">
            <div
              className="bg-white rounded-xl p-6 shadow-sm hover:shadow-md transition-shadow cursor-pointer group"
              onClick={() => onToolClick?.(tool.id)}
            >
              <div
                className={`w-16 h-16 ${tool.color} rounded-xl flex items-center justify-center text-white text-2xl mb-4 group-hover:scale-105 transition-transform`}
              >
                {typeof tool.icon === "string" ? (
                  tool.icon
                ) : (
                  <tool.icon className="w-8 h-8" />
                )}
              </div>
              <h3 className="font-medium text-gray-900 text-sm">
                {tool.title}
              </h3>
              {tool.subtitle && (
                <p className="text-xs text-gray-500 mt-1">{tool.subtitle}</p>
              )}
            </div>

            {/* Hot Badge */}
            {tool.isHot && (
              <span className="absolute -top-2 -right-2 bg-red-500 text-white text-xs px-2 py-1 rounded-full font-medium">
                HOT
              </span>
            )}

            {/* Coming Soon Badge */}
            {tool.comingSoon && (
              <span className="absolute -top-2 -right-2 bg-orange-500 text-white text-xs px-2 py-1 rounded-full font-medium">
                SOON
              </span>
            )}
          </div>
        ))}
      </div>
    </section>
  );
};

export default ToolsGrid;
