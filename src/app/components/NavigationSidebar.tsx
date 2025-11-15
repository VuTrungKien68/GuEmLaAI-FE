"use client";

import React, { useState } from "react";
import { useRouter, usePathname } from "next/navigation";
import {
  Play,
  FileText,
  Clock,
  Palette,
  Shirt,
  Camera,
  RefreshCw,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Sparkles,
  Coins,
  Gift,
  Calendar,
} from "lucide-react";
import { useSidebar } from "../contexts/SidebarContext";

interface NavItem {
  id: string;
  icon: React.ReactNode;
  label: string;
  link?: string;
  subItems?: NavItem[];
}

const NavigationSidebar: React.FC = () => {
  const router = useRouter();
  const pathname = usePathname();
  const { isMinimized, setIsMinimized } = useSidebar();
  const [expandedItems, setExpandedItems] = useState<Set<string>>(new Set());

  const navItems: NavItem[] = [
    { id: "home", icon: <Play size={18} />, label: "Home", link: "/" },
    {
      id: "workshop",
      icon: <FileText size={18} />,
      label: "Workshop",
      subItems: [
        {
          id: "tryon",
          icon: <Shirt size={16} />,
          label: "Try-On",
          link: "/generate",
        },
        {
          id: "product-to-model",
          icon: <Camera size={16} />,
          label: "Product to Model",
          link: "/workshop/product-to-model",
        },
        {
          id: "model-swap",
          icon: <RefreshCw size={16} />,
          label: "Model Swap",
          link: "/workshop/model-swap",
        },
        {
          id: "suggest",
          icon: <Sparkles size={16} />,
          label: "Outfit Suggest",
          link: "/suggest",
        },
      ],
    },
    {
      id: "wardrobe",
      icon: <Clock size={18} />,
      label: "Wardrobe",
      link: "/wardrobe",
    },
    {
      id: "calendar",
      icon: <Calendar size={18} />,
      label: "Calendar",
      link: "/calendar",
    },
    {
      id: "referral",
      icon: <Gift size={18} />,
      label: "Referral",
      link: "/referral",
    },
    {
      id: "credit-packs",
      icon: <Coins size={18} />,
      label: "Credits",
      link: "/credit-packs",
    },
    { id: "faq", icon: <Palette size={18} />, label: "FAQ", link: "/faq" },
  ];

  const handleNavigation = (link?: string) => {
    if (link) {
      router.push(link);
    }
  };

  const isActive = (link?: string): boolean => {
    if (!link) return false;
    return pathname === link;
  };

  const isParentActive = (item: NavItem): boolean => {
    if (isActive(item.link)) return true;
    if (item.subItems) {
      return item.subItems.some((subItem) => isActive(subItem.link));
    }
    return false;
  };

  const toggleItem = (itemId: string) => {
    const newExpanded = new Set(expandedItems);
    if (newExpanded.has(itemId)) {
      newExpanded.delete(itemId);
    } else {
      newExpanded.add(itemId);
    }
    setExpandedItems(newExpanded);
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
          {navItems.map((item) => (
            <li key={item.id}>
              <button
                onClick={() => {
                  if (item.subItems && !isMinimized) {
                    toggleItem(item.id);
                  } else if (item.link) {
                    handleNavigation(item.link);
                  } else if (item.subItems && isMinimized) {
                    // When minimized and has subitems, expand the sidebar and open the item
                    setIsMinimized(false);
                    setExpandedItems((prev) => {
                      const newSet = new Set(prev);
                      newSet.add(item.id);
                      return newSet;
                    });
                  }
                }}
                className={`w-full flex items-center ${
                  isMinimized ? "justify-center px-2 py-3" : "gap-3 px-4 py-3"
                } rounded-lg text-left font-medium transition-all duration-200 overflow-hidden ${
                  isParentActive(item)
                    ? "text-accent bg-accent/10 border border-accent/20"
                    : "text-base-content/60 hover:text-base-content hover:bg-base-300"
                }`}
                title={isMinimized ? item.label : undefined}
              >
                <span className="flex-shrink-0">{item.icon}</span>
                {!isMinimized && (
                  <>
                    <span className="flex-1 whitespace-nowrap">
                      {item.label}
                    </span>
                    {item.subItems && (
                      <ChevronDown
                        size={16}
                        className={`transition-transform flex-shrink-0 ${
                          expandedItems.has(item.id) ? "rotate-180" : ""
                        }`}
                      />
                    )}
                  </>
                )}
              </button>

              {/* Sub-items */}
              {item.subItems && !isMinimized && expandedItems.has(item.id) && (
                <div className="ml-4 mt-1 space-y-1 border-l-2 border-accent/20">
                  {item.subItems.map((subItem) => (
                    <button
                      key={subItem.id}
                      onClick={() => handleNavigation(subItem.link)}
                      className={`w-full flex items-center gap-3 px-4 py-2 rounded text-left text-sm font-medium transition-all duration-200 ${
                        isActive(subItem.link)
                          ? "text-accent bg-accent/10"
                          : "text-base-content/60 hover:text-base-content hover:bg-base-300"
                      }`}
                    >
                      {subItem.icon}
                      <span>{subItem.label}</span>
                    </button>
                  ))}
                </div>
              )}
            </li>
          ))}
        </ul>
      </div>

      {/* Toggle Button */}
      <button
        onClick={() => setIsMinimized(!isMinimized)}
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

export default NavigationSidebar;
