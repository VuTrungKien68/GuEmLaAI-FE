// Export all CapCut components for easy importing
export { default as Header } from './shared/Header';
export { default as Sidebar } from './Sidebar';
export { default as HeroSection } from './HeroSection';
export { default as ToolsGrid } from './ToolsGrid';
export { default as VoiceoversGrid } from './VoiceoversGrid';
export { default as TemplatesSection } from './TemplatesSection';
export { default as VideoTabContent } from './VideoTabContent';
export { default as ImageTabContent } from './ImageTabContent';
export { default as CapCutDashboard } from './CapCutDashboard';
export { default as PublicCollectionsSection } from './PublicCollectionsSection';
export { default as PublicCollectionPreviewModal } from './PublicCollectionPreviewModal';

// Re-export types
export type { ToolCard, VoiceoverCard, NavigationItem, Space } from '../types/capcut';