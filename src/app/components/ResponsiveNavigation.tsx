"use client";

import React, { useState, useRef, useEffect } from "react";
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
  Sparkles,
  Coins,
  Gift,
  Menu,
  X,
  Calendar,
} from "lucide-react";

interface NavItem {
  id: string;
  icon: React.ReactNode;
  label: string;
  link?: string;
  subItems?: NavItem[];
}

const ResponsiveNavigation: React.FC = () => {
  const router = useRouter();
  const pathname = usePathname();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [openDropdown, setOpenDropdown] = useState<string | null>(null);
  const [expandedMobileItems, setExpandedMobileItems] = useState<Set<string>>(
    new Set()
  );
  const [expandedXlItems, setExpandedXlItems] = useState<Set<string>>(
    new Set()
  );
  const menuRef = useRef<HTMLDivElement>(null);
  const mobileNavRef = useRef<HTMLDivElement>(null);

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

  // Close mobile menu when route changes
  useEffect(() => {
    setIsMobileMenuOpen(false);
    setExpandedMobileItems(new Set());
  }, [pathname]);

  // Debug: Log expandedMobileItems changes
  useEffect(() => {
    console.log("expandedMobileItems state changed:", expandedMobileItems);
  }, [expandedMobileItems]);

  // Close mobile menu when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      console.log("handleClickOutside triggered");
      console.log("mobileNavRef.current:", mobileNavRef.current);
      console.log("event.target:", event.target);

      if (!mobileNavRef.current) {
        console.log("mobileNavRef is null, cannot check containment");
        return;
      }

      const isInsideNav = mobileNavRef.current.contains(event.target as Node);
      console.log("Is target inside mobileNavRef?", isInsideNav);

      if (!isInsideNav && isMobileMenuOpen) {
        console.log("Click is outside mobile nav, closing mobile menu");
        setIsMobileMenuOpen(false);
      }
    };

    if (isMobileMenuOpen) {
      console.log("Attaching click outside listener");
      document.addEventListener("mousedown", handleClickOutside);
      return () => {
        console.log("Removing click outside listener");
        document.removeEventListener("mousedown", handleClickOutside);
      };
    }
  }, [isMobileMenuOpen]);

  const isActive = (link?: string) => link && pathname === link;

  const isParentActive = (item: NavItem) => {
    if (item.subItems) {
      return item.subItems.some((sub) => isActive(sub.link));
    }
    return isActive(item.link);
  };

  const handleNavigation = (link?: string) => {
    console.log("handleNavigation called with link:", link);
    if (link) {
      console.log("Navigating to:", link);
      router.push(link);
      setOpenDropdown(null);
      setIsMobileMenuOpen(false);
    }
  };

  const toggleMobileDropdown = (itemId: string) => {
    console.log("toggleMobileDropdown called with itemId:", itemId);
    console.log("Current expandedMobileItems:", expandedMobileItems);

    const newExpanded = new Set(expandedMobileItems);
    if (newExpanded.has(itemId)) {
      console.log("Removing itemId from expanded:", itemId);
      newExpanded.delete(itemId);
    } else {
      console.log("Adding itemId to expanded:", itemId);
      newExpanded.add(itemId);
    }
    console.log("New expandedMobileItems:", newExpanded);
    setExpandedMobileItems(newExpanded);
  };

  const toggleXlDropdown = (itemId: string) => {
    const newExpanded = new Set(expandedXlItems);
    if (newExpanded.has(itemId)) {
      newExpanded.delete(itemId);
    } else {
      newExpanded.add(itemId);
    }
    setExpandedXlItems(newExpanded);
  };

  return (
    <>
      {/* XL Sidebar Navigation - Only visible on 2xl screens (1536px+) */}
      <aside className="hidden 2xl:flex flex-col fixed left-0 top-0 h-screen w-64 bg-base-200 border-r border-base-300 overflow-y-auto pt-20">
        <div className="flex flex-col space-y-2 px-4 py-6">
          {navItems.map((item) => (
            <div key={item.id}>
              <button
                onClick={() => {
                  if (item.subItems) {
                    toggleXlDropdown(item.id);
                  } else {
                    handleNavigation(item.link);
                  }
                }}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg text-left font-medium transition-all duration-200 hover:scale-105 ${
                  isParentActive(item)
                    ? "text-accent bg-accent/10 border border-accent/20"
                    : "text-base-content/60 hover:text-base-content hover:bg-base-300"
                }`}
              >
                {item.icon}
                <span className="flex-1">{item.label}</span>
                {item.subItems && (
                  <ChevronDown
                    size={16}
                    className={`transition-transform flex-shrink-0 ${
                      expandedXlItems.has(item.id) ? "rotate-180" : ""
                    }`}
                  />
                )}
              </button>

              {/* XL Sub-items */}
              {item.subItems && expandedXlItems.has(item.id) && (
                <div className="ml-4 mt-1 space-y-1 border-l-2 border-accent/20">
                  {item.subItems.map((subItem) => (
                    <button
                      key={subItem.id}
                      onClick={() => handleNavigation(subItem.link)}
                      className={`w-full flex items-center gap-3 px-4 py-2 rounded text-left text-sm font-medium transition-all duration-200 hover:scale-105 ${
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
            </div>
          ))}
        </div>
      </aside>

      {/* Main navigation wrapper */}
      <nav className="bg-base-200 border-b border-base-300 2xl:border-b-0 relative z-30 overflow-visible">
        {/* Desktop Navigation - Hidden on mobile/tablet/2xl, visible on lg-xl */}
        <div className="hidden lg:flex 2xl:hidden items-center space-x-1 px-6 py-4 overflow-visible">
          {navItems.map((item) => (
            <div key={item.id} className="relative group">
              <button
                onClick={() => {
                  if (item.subItems) {
                    setOpenDropdown(openDropdown === item.id ? null : item.id);
                  } else {
                    handleNavigation(item.link);
                  }
                }}
                className={`flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium transition-all duration-200 whitespace-nowrap hover:scale-105 ${
                  isParentActive(item)
                    ? "text-accent bg-accent/10 border border-accent/20"
                    : "text-base-content/60 hover:text-base-content hover:bg-base-300"
                }`}
              >
                {item.icon}
                <span>{item.label}</span>
                {item.subItems && (
                  <ChevronDown
                    size={14}
                    className={`transition-transform ${
                      openDropdown === item.id ? "rotate-180" : ""
                    }`}
                  />
                )}
              </button>

              {/* Desktop Dropdown Menu */}
              {item.subItems && (
                <div
                  className={`absolute left-0 top-full mt-1 bg-base-100 border border-base-300 rounded-lg shadow-lg transition-all ${
                    openDropdown === item.id
                      ? "opacity-100 visible"
                      : "opacity-0 invisible"
                  }`}
                >
                  {item.subItems.map((subItem) => (
                    <button
                      key={subItem.id}
                      onClick={() => handleNavigation(subItem.link)}
                      className={`flex items-center gap-2 w-full px-4 py-2.5 text-sm font-medium transition-all duration-200 hover:scale-105 hover:bg-base-200 ${
                        isActive(subItem.link)
                          ? "text-accent bg-accent/10"
                          : "text-base-content/70 hover:text-base-content"
                      }`}
                    >
                      {subItem.icon}
                      <span>{subItem.label}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>

        {/* Tablet Navigation - Simplified version for md screens */}
        <div className="hidden md:flex lg:hidden items-center space-x-1 px-4 py-3 overflow-visible">
          <div className="flex items-center space-x-1">
            {navItems.slice(0, 5).map((item) => (
              <div key={item.id} className="relative">
                <button
                  onClick={() => {
                    if (item.subItems) {
                      setOpenDropdown(
                        openDropdown === item.id ? null : item.id
                      );
                    } else {
                      handleNavigation(item.link);
                    }
                  }}
                  className={`flex items-center gap-1 px-2 py-2 rounded text-xs sm:text-sm font-medium transition-all duration-200 whitespace-nowrap hover:scale-105 ${
                    isParentActive(item)
                      ? "text-accent bg-accent/10 border border-accent/20"
                      : "text-base-content/60 hover:text-base-content hover:bg-base-300"
                  }`}
                >
                  {item.icon}
                  <span className="hidden sm:inline">{item.label}</span>
                  {item.subItems && (
                    <ChevronDown
                      size={12}
                      className={`transition-transform ${
                        openDropdown === item.id ? "rotate-180" : ""
                      }`}
                    />
                  )}
                </button>

                {/* Tablet Dropdown Menu */}
                {item.subItems && (
                  <div
                    className={`absolute left-0 top-full mt-1 bg-base-100 border border-base-300 rounded shadow-lg transition-all ${
                      openDropdown === item.id
                        ? "opacity-100 visible"
                        : "opacity-0 invisible"
                    }`}
                  >
                    {item.subItems.map((subItem) => (
                      <button
                        key={subItem.id}
                        onClick={() => handleNavigation(subItem.link)}
                        className={`flex items-center gap-2 w-full px-3 py-2 text-xs font-medium transition-all duration-200 hover:scale-105 hover:bg-base-200 ${
                          isActive(subItem.link)
                            ? "text-accent bg-accent/10"
                            : "text-base-content/70 hover:text-base-content"
                        }`}
                      >
                        {subItem.icon}
                        <span>{subItem.label}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Mobile Navigation Section - Hamburger menu + Menu Panel */}
        <div ref={mobileNavRef} className="md:hidden relative">
          {/* Mobile Navigation - Hamburger menu button */}
          <div className="flex items-center px-4 py-3">
            <button
              onClick={() => {
                console.log("Hamburger button clicked");
                setIsMobileMenuOpen(!isMobileMenuOpen);
              }}
              className="p-2 hover:bg-base-300 rounded-lg transition-colors"
            >
              {isMobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
            </button>
          </div>

          {/* Mobile Menu Panel */}
          {isMobileMenuOpen && (
            <div className="bg-base-200 border-t border-base-300 max-h-96 overflow-y-auto">
              <div className="px-4 py-2 space-y-1">
                {navItems.map((item) => (
                  <div key={item.id}>
                    {/* Mobile Nav Item */}
                    <button
                      onClick={() => {
                        console.log(
                          "Mobile nav item clicked:",
                          item.id,
                          "hasSubItems:",
                          !!item.subItems
                        );
                        if (item.subItems) {
                          console.log("Item has subItems, toggling dropdown");
                          toggleMobileDropdown(item.id);
                        } else {
                          console.log(
                            "Item has no subItems, navigating to:",
                            item.link
                          );
                          handleNavigation(item.link);
                        }
                      }}
                      className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg text-left font-medium transition-all ${
                        isParentActive(item)
                          ? "text-accent bg-accent/10 border border-accent/20"
                          : "text-base-content/60 hover:text-base-content hover:bg-base-300"
                      }`}
                    >
                      {item.icon}
                      <span className="flex-1">{item.label}</span>
                      {item.subItems && (
                        <ChevronDown
                          size={16}
                          className={`transition-transform flex-shrink-0 ${
                            expandedMobileItems.has(item.id) ? "rotate-180" : ""
                          }`}
                        />
                      )}
                    </button>

                    {/* Mobile Sub-items */}
                    {item.subItems && expandedMobileItems.has(item.id) && (
                      <div className="ml-4 mt-1 space-y-1 border-l-2 border-accent/20">
                        {item.subItems.map((subItem) => (
                          <button
                            key={subItem.id}
                            onClick={() => handleNavigation(subItem.link)}
                            className={`w-full flex items-center gap-3 px-4 py-2 rounded text-left text-sm font-medium transition-all ${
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
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </nav>
    </>
  );
};

export default ResponsiveNavigation;
