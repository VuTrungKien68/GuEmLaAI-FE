import React from "react";
import { Play } from "lucide-react";
import { VoiceoverCard } from "../types/capcut";

interface VoiceoversGridProps {
  title?: string;
  voiceovers?: VoiceoverCard[];
  onVoiceoverClick?: (voiceoverId: string) => void;
}

const defaultVoiceovers: VoiceoverCard[] = [
  {
    id: "meditation",
    title: "Meditation",
    color: "text-white",
    bgColor: "bg-blue-600",
    tryNowText: "Try now",
  },
  {
    id: "podcast",
    title: "Podcast",
    color: "text-white",
    bgColor: "bg-gray-700",
    tryNowText: "Try now",
  },
  {
    id: "story",
    title: "Story",
    color: "text-white",
    bgColor: "bg-purple-600",
    tryNowText: "Try now",
  },
  {
    id: "advertisement",
    title: "Advertisement",
    color: "text-white",
    bgColor: "bg-orange-600",
    tryNowText: "Try now",
  },
];

const VoiceoversGrid: React.FC<VoiceoversGridProps> = ({
  title = "Create AI voiceovers from text or audio",
  voiceovers = defaultVoiceovers,
  onVoiceoverClick,
}) => {
  return (
    <section className="p-6">
      <h2 className="text-lg font-semibold text-gray-900 mb-6">{title}</h2>

      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 mb-8">
        {voiceovers.map((card) => (
          <div
            key={card.id}
            className={`${card.bgColor} rounded-xl p-6 ${card.color} relative overflow-hidden group cursor-pointer hover:scale-105 transition-transform`}
            onClick={() => onVoiceoverClick?.(card.id)}
          >
            <div className="relative z-10">
              <button className="bg-white bg-opacity-20 hover:bg-opacity-30 px-4 py-2 rounded-lg text-sm transition-all mb-4 pointer-events-none flex items-center gap-2">
                <Play className="w-4 h-4" /> {card.tryNowText}
              </button>
              <h3 className="font-medium text-lg">{card.title}</h3>
            </div>

            {/* Optional background pattern or decoration */}
            <div className="absolute inset-0 bg-gradient-to-br from-transparent to-black opacity-10"></div>
          </div>
        ))}
      </div>
    </section>
  );
};

export default VoiceoversGrid;
