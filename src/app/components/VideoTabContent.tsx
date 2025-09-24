import React from "react";
import ToolsGrid from "./ToolsGrid";
import VoiceoversGrid from "./VoiceoversGrid";
import TemplatesSection from "./TemplatesSection";

interface VideoTabContentProps {
  onToolClick?: (toolId: string) => void;
  onVoiceoverClick?: (voiceoverId: string) => void;
  onTemplateAction?: (action: string, data?: unknown) => void;
}

const VideoTabContent: React.FC<VideoTabContentProps> = ({
  onToolClick,
  onVoiceoverClick,
  onTemplateAction,
}) => {
  return (
    <div>
      {/* Tools Grid */}
      <ToolsGrid onToolClick={onToolClick} />

      {/* Voiceovers Grid */}
      <VoiceoversGrid onVoiceoverClick={onVoiceoverClick} />

      {/* Templates Section */}
      <TemplatesSection
        onCategorySelect={(category) =>
          onTemplateAction?.("category-select", category)
        }
        onTemplateSelect={(templateId) =>
          onTemplateAction?.("template-select", templateId)
        }
      />
    </div>
  );
};

export default VideoTabContent;
