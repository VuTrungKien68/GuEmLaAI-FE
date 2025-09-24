import React from "react";
import {
  Play,
  FileText,
  Clock,
  Palette,
  Share2,
  Wrench,
  Plus,
  Users,
} from "lucide-react";
import { NavigationItem, Space } from "../types/capcut";

interface SidebarProps {
  navigationItems?: NavigationItem[];
  currentSpace?: Space;
  onCreateNew?: () => void;
  onNavigationClick?: (itemId: string) => void;
  onInviteMembers?: () => void;
  onCreateSpace?: () => void;
}

const defaultNavigationItems: NavigationItem[] = [
  { id: "start", icon: Play, label: "Start" },
  { id: "templates", icon: FileText, label: "Templates" },
  { id: "recent", icon: Clock, label: "Recent projects" },
  { id: "ai-hub", icon: Palette, label: "AI asset hub" },
  { id: "share", icon: Share2, label: "Share and schedule" },
  { id: "ai-tools", icon: Wrench, label: "AI tools" },
];

const Sidebar: React.FC<SidebarProps> = ({
  navigationItems = defaultNavigationItems,
  currentSpace,
  onCreateNew,
  onNavigationClick,
  onInviteMembers,
  onCreateSpace,
}) => {
  const defaultSpace: Space = {
    id: "personal",
    name: "Lê Nhật Huy Ti...",
    type: "personal",
    initial: "L",
    color: "bg-cyan-400",
  };

  const space = currentSpace || defaultSpace;

  return (
    <aside className="w-64 bg-white border-r border-gray-200 flex flex-col">
      {/* Create New Button */}
      <div className="p-4">
        <button
          className="w-full btn btn-primary bg-cyan-400 hover:bg-cyan-500 border-none text-white flex items-center justify-center space-x-2"
          onClick={onCreateNew}
        >
          <Plus size={18} />
          <span>Create new</span>
        </button>
      </div>

      {/* Navigation Menu */}
      <nav className="flex-1 px-4">
        <ul className="space-y-2">
          {navigationItems.map((item) => (
            <li key={item.id}>
              <button
                className={`w-full flex items-center space-x-3 px-3 py-2 text-left rounded-lg transition-colors ${
                  item.active ? "bg-cyan-50 text-cyan-700" : "hover:bg-gray-100"
                }`}
                onClick={() => onNavigationClick?.(item.id)}
              >
                <span className="w-5 h-5 flex items-center justify-center">
                  {typeof item.icon === "string" ? (
                    item.icon
                  ) : (
                    <item.icon size={18} />
                  )}
                </span>
                <span className="font-semibold">{item.label}</span>
              </button>
            </li>
          ))}
        </ul>
      </nav>

      {/* Spaces Section */}
      <div className="p-4 border-t border-gray-200">
        <h3 className="text-sm font-medium text-gray-600 mb-3">Spaces</h3>

        {/* Current Space */}
        <div className="flex items-center space-x-2 p-2 bg-cyan-50 rounded-lg">
          <div
            className={`w-6 h-6 ${space.color} rounded flex items-center justify-center text-white text-xs font-bold`}
          >
            {space.initial}
          </div>
          <div>
            <div className="text-sm font-medium">{space.name}</div>
            <div className="text-xs text-gray-500">
              {space.type === "personal" ? "Personal space" : "Team space"}
            </div>
          </div>
        </div>

        {/* Space Actions */}
        <div className="mt-4 space-y-2">
          <button
            className="w-full flex items-center space-x-2 px-2 py-1 text-left hover:bg-gray-100 rounded text-sm transition-colors"
            onClick={onInviteMembers}
          >
            <Users size={16} />
            <span>Invite members</span>
          </button>
          <button
            className="w-full flex items-center space-x-2 px-2 py-1 text-left hover:bg-gray-100 rounded text-sm transition-colors"
            onClick={onCreateSpace}
          >
            <Plus size={16} />
            <span>Create new space</span>
          </button>
        </div>
      </div>
    </aside>
  );
};

export default Sidebar;
