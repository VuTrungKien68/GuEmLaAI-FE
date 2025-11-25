"use client";

import React, { useState } from "react";
import { useRouter, usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Upload,
  DollarSign,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";

interface AdminNavItem {
  id: string;
  icon: React.ReactNode;
  label: string;
  link: string;
}

interface AdminSidebarProps {
  isMinimized?: boolean;
  onMinimizedChange?: (minimized: boolean) => void;
}

const AdminSidebar: React.FC<AdminSidebarProps> = ({
  isMinimized: initialIsMinimized = false,
  onMinimizedChange,
}) => {
  const router = useRouter();
  const pathname = usePathname();
  const [isMinimized, setIsMinimized] = useState(initialIsMinimized);

  const adminNavItems: AdminNavItem[] = [
    {
      id: "dashboard",
      icon: <LayoutDashboard size={18} />,
      label: "Dashboard",
      link: "/admin",
    },
    {
      id: "import-items",
      icon: <Upload size={18} />,
      label: "Import Items",
      link: "/admin/import-items",
    },
    {
      id: "credits-price",
      icon: <DollarSign size={18} />,
      label: "Adjust Credits Price",
      link: "/admin/credits-price",
    },
  ];

  const handleNavigation = (link: string) => {
    router.push(link);
  };

  const isActive = (link: string): boolean => {
    return pathname === link;
  };

  const toggleMinimized = () => {
    const newMinimized = !isMinimized;
    setIsMinimized(newMinimized);
    onMinimizedChange?.(newMinimized);
  };

  return (
    <aside
      className={`relative bg-base-200 border-r border-base-300 flex-col transition-all duration-300 ease-in-out overflow-hidden ${
        isMinimized ? "w-16" : "w-64"
      } hidden lg:flex`}
    >
      {/* Navigation Items */}
      <div className="flex-1 overflow-y-auto py-4">
        <ul className={`space-y-1 ${isMinimized ? "px-1" : "px-3"}`}>
          {adminNavItems.map((item) => (
            <li key={item.id}>
              <button
                onClick={() => handleNavigation(item.link)}
                className={`w-full flex items-center ${
                  isMinimized ? "justify-center px-2 py-3" : "gap-3 px-4 py-3"
                } rounded-lg text-left font-medium transition-all duration-200 overflow-hidden ${
                  isActive(item.link)
                    ? "text-accent bg-accent/10 border border-accent/20"
                    : "text-base-content/60 hover:text-base-content hover:bg-base-300"
                }`}
                title={isMinimized ? item.label : undefined}
              >
                <span className="flex-shrink-0">{item.icon}</span>
                {!isMinimized && (
                  <span className="flex-1 whitespace-nowrap">{item.label}</span>
                )}
              </button>
            </li>
          ))}
        </ul>
      </div>

      {/* Toggle Button */}
      <button
        onClick={toggleMinimized}
        className="fixed left-[calc(theme(spacing.16)-theme(spacing.4))] lg:left-[calc(theme(spacing.64)-theme(spacing.4))] top-24 w-8 h-8 bg-gradient-to-r from-accent to-error rounded-full flex items-center justify-center hover:shadow-lg transition-all shadow-xl z-50 border-2 border-base-100"
        style={{
          left: isMinimized ? "calc(4rem - 1rem)" : "calc(16rem - 1rem)",
        }}
        title={isMinimized ? "Expand sidebar" : "Minimize sidebar"}
      >
        {isMinimized ? (
          <ChevronRight size={16} className="text-white" />
        ) : (
          <ChevronLeft size={16} className="text-white" />
        )}
      </button>
    </aside>
  );
};

export default AdminSidebar;
