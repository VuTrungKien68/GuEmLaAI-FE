// Types for CapCut-like interface components

export interface ToolCard {
  id: string;
  icon: string | React.ComponentType<any>;
  title: string;
  subtitle?: string;
  color: string;
  isHot?: boolean;
  comingSoon?: boolean;
}

export interface VoiceoverCard {
  id: string;
  title: string;
  color: string;
  bgColor: string;
  tryNowText: string;
}

export interface NavigationItem {
  id: string;
  icon: string | React.ComponentType<any>;
  label: string;
  active?: boolean;
  subItems?: NavigationItem[];
  expanded?: boolean;
  parentId?: string;
}

export interface Space {
  id: string;
  name: string;
  type: 'personal' | 'team';
  initial: string;
  color: string;
}

// Action handler types
export interface ActionData {
  action?: string;
  data?: unknown;
  toolId?: string;
  voiceoverId?: string;
  tab?: 'video' | 'image';
  [key: string]: unknown;
}

export interface Template {
  id: string;
  title: string;
  category: string;
  thumbnail?: string;
  description?: string;
}