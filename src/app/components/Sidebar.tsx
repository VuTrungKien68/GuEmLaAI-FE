import React, { useState, useEffect } from "react";
import { useRouter, usePathname } from "next/navigation";
import {
  Play,
  FileText,
  Clock,
  Palette,
  Share2,
  Wrench,
  Plus,
  Users,
  LogIn,
  Shirt,
  Camera,
  RefreshCw,
  ChevronRight,
  ChevronDown,
  Sparkles,
  Coins,
  Gift,
} from "lucide-react";
import { NavigationItem, Space } from "../types/capcut";
import { useAuth } from "../contexts/AuthContext";

interface SidebarProps {
  navigationItems?: NavigationItem[];
  currentSpace?: Space;
  onCreateNew?: () => void;
  onNavigationClick?: (itemId: string) => void;
  onInviteMembers?: () => void;
  onCreateSpace?: () => void;
}

const defaultNavigationItems: NavigationItem[] = [
  { id: "home", icon: Play, label: "Home" },
  {
    id: "workshop",
    icon: FileText,
    label: "Workshop",
    expanded: false,
    subItems: [
      { id: "tryon", icon: Shirt, label: "Try-On", parentId: "workshop" },
      {
        id: "product-to-model",
        icon: Camera,
        label: "Product to Model",
        parentId: "workshop",
      },
      {
        id: "model-swap",
        icon: RefreshCw,
        label: "Model Swap",
        parentId: "workshop",
      },
      {
        id: "suggest",
        icon: Sparkles,
        label: "Outfit Suggest",
        parentId: "workshop",
      },
    ],
  },
  { id: "wardrobe", icon: Clock, label: "Wardrobe" },
  { id: "referral", icon: Gift, label: "Referral Program" },
  { id: "credit-packs", icon: Coins, label: "Credit Packs" },
  { id: "faq", icon: Palette, label: "FAQ" },
];

const Sidebar: React.FC<SidebarProps> = ({
  navigationItems = defaultNavigationItems,
  currentSpace,
  onCreateNew,
  onNavigationClick,
  onInviteMembers,
  onCreateSpace,
}) => {
  const { user } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const [isModalOpen, setIsModalOpen] = useState(false);

  // Debug: Log user state
  console.log("Sidebar - user state:", user);
  console.log("Sidebar - user exists:", !!user);

  const [expandedItems, setExpandedItems] = useState<Set<string>>(() => {
    // Auto-expand Workshop if user is on a workshop-related page
    const initialExpanded = new Set<string>();
    if (pathname.startsWith("/workshop") || pathname === "/generate") {
      initialExpanded.add("workshop");
    }
    return initialExpanded;
  });

  // Auto-expand relevant sections when route changes
  useEffect(() => {
    const newExpanded = new Set(expandedItems);
    if (pathname.startsWith("/workshop") || pathname === "/generate") {
      newExpanded.add("workshop");
    }
    setExpandedItems(newExpanded);
  }, [pathname]);

  // Function to determine if a navigation item is active
  const isActiveItem = (itemId: string): boolean => {
    switch (itemId) {
      case "home":
        return pathname === "/";
      case "workshop":
        return pathname.startsWith("/workshop") || pathname === "/generate";
      case "tryon":
        return pathname === "/generate";
      case "product-to-model":
        return pathname === "/workshop/product-to-model";
      case "model-swap":
        return pathname === "/workshop/model-swap";
      case "suggest":
        return pathname === "/suggest";
      case "wardrobe":
        return pathname === "/wardrobe";
      case "referral":
        return pathname === "/referral";
      case "credit-packs":
        return pathname === "/credit-packs";
      case "faq":
        return pathname === "/faq";
      default:
        return false;
    }
  };

  // Function to check if a parent item should be expanded based on active sub-item
  const shouldExpandItem = (item: NavigationItem): boolean => {
    if (expandedItems.has(item.id)) return true;
    if (item.subItems) {
      return item.subItems.some((subItem) => isActiveItem(subItem.id));
    }
    return false;
  };

  // Toggle expanded state for items with sub-items
  const toggleExpanded = (itemId: string) => {
    const newExpanded = new Set(expandedItems);
    if (newExpanded.has(itemId)) {
      newExpanded.delete(itemId);
    } else {
      newExpanded.add(itemId);
    }
    setExpandedItems(newExpanded);
  };

  // Update navigation items with active state and expansion
  const updatedNavigationItems = navigationItems.map((item) => ({
    ...item,
    active: isActiveItem(item.id),
    expanded: shouldExpandItem(item),
    subItems: item.subItems?.map((subItem) => ({
      ...subItem,
      active: isActiveItem(subItem.id),
    })),
  }));

  const handleNavigationClick = (
    itemId: string,
    hasSubItems: boolean = false
  ) => {
    if (hasSubItems) {
      // Toggle expansion for parent items
      toggleExpanded(itemId);
      return;
    }

    // Handle navigation routing
    switch (itemId) {
      case "home":
        router.push("/");
        break;
      case "tryon":
        router.push("/generate");
        break;
      case "product-to-model":
        router.push("/workshop/product-to-model");
        break;
      case "model-swap":
        router.push("/workshop/model-swap");
        break;
      case "suggest":
        router.push("/suggest");
        break;
      case "wardrobe":
        router.push("/wardrobe");
        break;
      case "referral":
        router.push("/referral");
        break;
      case "credit-packs":
        router.push("/credit-packs");
        break;
      case "faq":
        router.push("/faq");
        break;
      case "test":
        setIsModalOpen(true);
        break;
    }
    onNavigationClick?.(itemId);
  };

  const defaultSpace: Space = {
    id: "personal",
    name: user ? user.displayName : "Đăng Nhập",
    type: "personal",
    initial:
      user && user.displayName ? user.displayName.charAt(0).toUpperCase() : "L",
    color: "bg-cyan-400",
  };

  const space = currentSpace || defaultSpace;

  return (
    <aside className="w-64 h-full bg-white border-r border-gray-200 flex flex-col">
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
      <nav className="flex-1 px-4 overflow-y-auto">
        <ul className="space-y-2">
          {updatedNavigationItems.map((item) => (
            <li key={item.id}>
              {/* Parent Navigation Item */}
              <button
                className={`w-full flex items-center space-x-3 px-3 py-2 text-left rounded-lg transition-colors relative ${
                  item.active ||
                  (item.subItems && item.subItems.some((sub) => sub.active))
                    ? "bg-gradient-to-r from-cyan-50 to-blue-50 text-cyan-700 border border-cyan-200 shadow-sm"
                    : "hover:bg-gray-100 text-gray-700"
                }`}
                onClick={() => handleNavigationClick(item.id, !!item.subItems)}
              >
                {/* Active indicator dot */}
                {(item.active ||
                  (item.subItems &&
                    item.subItems.some((sub) => sub.active))) && (
                  <div className="absolute left-1 top-1/2 transform -translate-y-1/2 w-2 h-2 bg-cyan-500 rounded-full"></div>
                )}
                <span
                  className={`w-5 h-5 flex items-center justify-center ${
                    item.active ||
                    (item.subItems && item.subItems.some((sub) => sub.active))
                      ? "ml-2"
                      : ""
                  }`}
                >
                  {typeof item.icon === "string" ? (
                    item.icon
                  ) : (
                    <item.icon size={18} />
                  )}
                </span>
                <span
                  className={`font-semibold flex-1 ${
                    item.active ||
                    (item.subItems && item.subItems.some((sub) => sub.active))
                      ? "font-bold"
                      : ""
                  }`}
                >
                  {item.label}
                </span>
                {/* Expand/Collapse Icon for items with sub-items */}
                {item.subItems && (
                  <span className="w-4 h-4 flex items-center justify-center">
                    {item.expanded ? (
                      <ChevronDown size={16} />
                    ) : (
                      <ChevronRight size={16} />
                    )}
                  </span>
                )}
              </button>

              {/* Sub-items */}
              {item.subItems && item.expanded && (
                <ul className="ml-6 mt-1 space-y-1">
                  {item.subItems.map((subItem) => (
                    <li key={subItem.id}>
                      <button
                        className={`w-full flex items-center space-x-3 px-3 py-2 text-left rounded-lg transition-colors relative text-sm ${
                          subItem.active
                            ? "bg-gradient-to-r from-cyan-50 to-blue-50 text-cyan-700 border border-cyan-200 shadow-sm"
                            : "hover:bg-gray-100 text-gray-600"
                        }`}
                        onClick={() => handleNavigationClick(subItem.id)}
                      >
                        {/* Active indicator dot for sub-items */}
                        {subItem.active && (
                          <div className="absolute left-1 top-1/2 transform -translate-y-1/2 w-2 h-2 bg-cyan-500 rounded-full"></div>
                        )}
                        <span
                          className={`w-4 h-4 flex items-center justify-center ${
                            subItem.active ? "ml-2" : ""
                          }`}
                        >
                          {typeof subItem.icon === "string" ? (
                            subItem.icon
                          ) : (
                            <subItem.icon size={16} />
                          )}
                        </span>
                        <span
                          className={`font-medium ${
                            subItem.active ? "font-semibold" : ""
                          }`}
                        >
                          {subItem.label}
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </li>
          ))}
        </ul>
      </nav>

      {/* Spaces Section or Login Prompt */}
      <div className="p-4 border-t border-gray-200">
        {/* Debug info - remove this later */}
        <div className="text-xs text-gray-400 mb-2">
          Debug: user={user ? "exists" : "null"}, displayName=
          {user?.displayName || "none"}
        </div>

        {user && user.displayName ? (
          <>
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
          </>
        ) : (
          /* Login Prompt */
          <div className="text-center">
            <button
              className="w-full flex items-center justify-center space-x-2 p-3 bg-gradient-to-r from-cyan-500 to-blue-600 text-white rounded-lg font-medium hover:from-cyan-600 hover:to-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 transition-all"
              onClick={() => router.push("/login")}
            >
              <LogIn size={18} />
              <span>Login your account here!</span>
            </button>
          </div>
        )}
      </div>
    </aside>
  );
};

export default Sidebar;
