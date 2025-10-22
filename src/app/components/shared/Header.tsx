"use client";

import React, { useState, useRef, useEffect } from "react";
import {
  Download,
  Settings,
  Bell,
  HelpCircle,
  User,
  LogOut,
  X,
  CheckCircle,
  AlertTriangle,
  Info,
  Clock,
  Eye,
  Gift,
  Palette,
  Globe,
  Shield,
  FileText,
} from "lucide-react";
import { useAuth } from "../../contexts/AuthContext";
import { useRouter } from "next/navigation";
import { jwtDecode } from "jwt-decode";


interface HeaderProps {
  onUpgrade?: () => void;
  onDownload?: () => void;
  onSettings?: () => void;
  onNotifications?: () => void;
  onHelp?: () => void;
  onProfile?: () => void;
}

// Sample notification data
const sampleNotifications = [
  {
    id: 1,
    type: "success",
    title: "Try-On Complete",
    message: "Your AI try-on result is ready to view",
    time: "2 minutes ago",
    read: false,
  },
  {
    id: 2,
    type: "info",
    title: "New Feature Available",
    message: "Background removal is now available in try-on mode",
    time: "1 hour ago",
    read: false,
  },
  {
    id: 3,
    type: "warning",
    title: "Processing Delay",
    message: "High traffic detected. Processing may take longer than usual",
    time: "3 hours ago",
    read: true,
  },
  {
    id: 4,
    type: "success",
    title: "Account Upgraded",
    message: "Welcome to Premium! You now have access to advanced features",
    time: "1 day ago",
    read: true,
  },
  {
    id: 5,
    type: "info",
    title: "Maintenance Notice",
    message: "Scheduled maintenance tonight from 2-4 AM EST",
    time: "2 days ago",
    read: true,
  },
];

const Header: React.FC<HeaderProps> = ({
  onUpgrade,
  onDownload,
  onSettings,
  onNotifications,
  onHelp,
  onProfile,
}) => {
  const { user, logout } = useAuth();
  const router = useRouter();
  const [showNotifications, setShowNotifications] = useState(false);
  const [showProfileMenu, setShowProfileMenu] = useState(false);
  const [notifications, setNotifications] = useState(sampleNotifications);
  const notificationRef = useRef<HTMLDivElement>(null);
  const profileMenuRef = useRef<HTMLDivElement>(null);

  // Close notification panel when clicking outside
  useEffect(() => {
    const token = localStorage.getItem("accessToken");
    if (!token) return;

    try {
      const decoded: { exp?: number } = jwtDecode(token);

      if (decoded?.exp) {
        const currentTime = Date.now() / 1000; // in seconds

        if (decoded.exp < currentTime) {
          console.warn("JWT expired — signing out user");
          logout();
          router.push("/login");
        } else {
          // Optional: set timer to auto logout when token expires
          const timeout = (decoded.exp - currentTime) * 1000;
          const timer = setTimeout(() => {
            console.warn("JWT expired — auto logging out");
            logout();
            router.push("/login");
          }, timeout);

          return () => clearTimeout(timer);
        }
      }
    } catch (error) {
      console.error("Invalid JWT token", error);
      logout();
      router.push("/login");
    }

    const handleClickOutside = (event: MouseEvent) => {
      if (
        notificationRef.current &&
        !notificationRef.current.contains(event.target as Node)
      ) {
        setShowNotifications(false);
      }
      if (
        profileMenuRef.current &&
        !profileMenuRef.current.contains(event.target as Node)
      ) {
        setShowProfileMenu(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [logout, router]);

  const handleLogout = () => {
    logout();
    router.push("/login");
  };

  const handleNotificationClick = () => {
    setShowNotifications(!showNotifications);
    if (onNotifications) {
      onNotifications();
    }
  };

  const handleProfileClick = () => {
    setShowProfileMenu(!showProfileMenu);
    if (onProfile) {
      onProfile();
    }
  };

  const markAsRead = (id: number) => {
    setNotifications(
      notifications.map((notif) =>
        notif.id === id ? { ...notif, read: true } : notif
      )
    );
  };

  const markAllAsRead = () => {
    setNotifications(notifications.map((notif) => ({ ...notif, read: true })));
  };

  const removeNotification = (id: number) => {
    setNotifications(notifications.filter((notif) => notif.id !== id));
  };

  const unreadCount = notifications.filter((notif) => !notif.read).length;

  const getNotificationIcon = (type: string) => {
    switch (type) {
      case "success":
        return <CheckCircle size={16} className="text-green-500" />;
      case "warning":
        return <AlertTriangle size={16} className="text-yellow-500" />;
      case "info":
        return <Info size={16} className="text-blue-500" />;
      default:
        return <Bell size={16} className="text-gray-500" />;
    }
  };

  return (
    <header className="bg-white border-b border-gray-200 px-6 py-4">
      <div className="flex items-center justify-between">
        {/* Logo Section */}
        <div className="flex items-center space-x-4">
          <div className="flex items-center space-x-2">
            <div className="w-8 h-8 bg-gradient-to-r from-purple-500 to-pink-500 rounded-lg flex items-center justify-center">
              <span className="text-white font-bold text-sm">AI</span>
            </div>
            <span className="text-xl font-semibold text-gray-900">
              GuEmLaAI
            </span>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center space-x-4">
          <button className="btn btn-primary" onClick={onUpgrade}>
            Upgrade
          </button>
          {/* Notification Button with Dropdown */}
          <div className="relative" ref={notificationRef}>
            <button
              className="btn btn-ghost btn-sm relative"
              onClick={handleNotificationClick}
              title="Notifications"
            >
              <Bell size={16} />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs rounded-full h-5 w-5 flex items-center justify-center">
                  {unreadCount > 9 ? "9+" : unreadCount}
                </span>
              )}
            </button>

            {/* Notification Dropdown Panel */}
            {showNotifications && (
              <div className="absolute right-0 mt-2 w-80 bg-white border border-gray-200 rounded-lg shadow-lg z-50 max-h-96 overflow-hidden">
                {/* Header */}
                <div className="px-4 py-3 border-b border-gray-200 flex items-center justify-between">
                  <h3 className="text-sm font-semibold text-gray-900">
                    Notifications
                  </h3>
                  <div className="flex items-center space-x-2">
                    {unreadCount > 0 && (
                      <button
                        onClick={markAllAsRead}
                        className="text-xs text-blue-600 hover:text-blue-700"
                      >
                        Mark all read
                      </button>
                    )}
                    <button
                      onClick={() => setShowNotifications(false)}
                      className="text-gray-400 hover:text-gray-600"
                    >
                      <X size={14} />
                    </button>
                  </div>
                </div>

                {/* Notification List */}
                <div className="max-h-80 overflow-y-auto">
                  {notifications.length === 0 ? (
                    <div className="px-4 py-8 text-center text-gray-500">
                      <Bell size={24} className="mx-auto mb-2 text-gray-300" />
                      <p className="text-sm">No notifications</p>
                    </div>
                  ) : (
                    notifications.map((notification) => (
                      <div
                        key={notification.id}
                        className={`px-4 py-3 border-b border-gray-100 hover:bg-gray-50 cursor-pointer transition-colors ${!notification.read ? "bg-blue-50" : ""
                          }`}
                        onClick={() => markAsRead(notification.id)}
                      >
                        <div className="flex items-start space-x-3">
                          <div className="flex-shrink-0 mt-0.5">
                            {getNotificationIcon(notification.type)}
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-start justify-between">
                              <div className="flex-1">
                                <p className="text-sm font-medium text-gray-900">
                                  {notification.title}
                                </p>
                                <p className="text-sm text-gray-600 mt-1">
                                  {notification.message}
                                </p>
                                <div className="flex items-center mt-2 text-xs text-gray-400">
                                  <Clock size={12} className="mr-1" />
                                  {notification.time}
                                </div>
                              </div>
                              <div className="flex items-center space-x-1 ml-2">
                                {!notification.read && (
                                  <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
                                )}
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    removeNotification(notification.id);
                                  }}
                                  className="text-gray-400 hover:text-gray-600"
                                >
                                  <X size={14} />
                                </button>
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    ))
                  )}
                </div>

                {/* Footer */}
                {notifications.length > 0 && (
                  <div className="px-4 py-3 border-t border-gray-200 bg-gray-50">
                    <button className="w-full text-center text-sm text-blue-600 hover:text-blue-700 font-medium">
                      View all notifications
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* User Profile Avatar with Dropdown - Only show if user is logged in */}
          {user && (
            <div className="relative" ref={profileMenuRef}>
              <button
                className="relative"
                onClick={handleProfileClick}
                title={
                  user
                    ? `Profile - ${user.displayName || user.email}`
                    : "Profile"
                }
              >
                {user && user.avatar ? (
                  // User has profile picture
                  <img
                    src={user.avatar}
                    alt={user.displayName || user.email || "User"}
                    className="w-8 h-8 rounded-full object-cover border-2 border-gray-200 hover:border-gray-300 transition-colors"
                  />
                ) : (
                  // No profile picture - show initial
                  <div className="w-8 h-8 bg-cyan-400 rounded-full flex items-center justify-center text-white font-bold text-sm border-2 border-gray-200 hover:border-gray-300 transition-colors cursor-pointer">
                    {user && user.displayName
                      ? user.displayName.charAt(0).toUpperCase()
                      : user && user.email
                        ? user.email.charAt(0).toUpperCase()
                        : "U"}
                  </div>
                )}
              </button>

              {/* Profile Dropdown Menu */}
              {showProfileMenu && (
                <div className="absolute right-0 mt-2 w-64 bg-white border border-gray-200 rounded-lg shadow-lg z-50">
                  {/* Header with User Info */}
                  <div className="px-4 py-3 border-b border-gray-200">
                    <div className="flex items-center space-x-3">
                      {user && user.avatar ? (
                        <img
                          src={user.avatar}
                          alt={user.displayName || user.email || "User"}
                          className="w-10 h-10 rounded-full object-cover"
                        />
                      ) : (
                        <div className="w-10 h-10 bg-cyan-400 rounded-full flex items-center justify-center text-white font-bold">
                          {user && user.displayName
                            ? user.displayName.charAt(0).toUpperCase()
                            : user && user.email
                              ? user.email.charAt(0).toUpperCase()
                              : "U"}
                        </div>
                      )}
                      <div className="flex-1">
                        <div className="text-sm font-semibold text-gray-900">
                          {user?.displayName || user?.email || "User"}
                        </div>
                        {user?.email && user?.displayName && (
                          <div className="text-xs text-gray-500">
                            {user.email}
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Upgrade Button */}
                    <button className="w-full mt-3 bg-gradient-to-r from-purple-500 to-pink-500 text-white py-2 px-4 rounded-lg text-sm font-medium hover:from-purple-600 hover:to-pink-600 transition-all">
                      Upgrade
                    </button>
                  </div>

                  {/* Menu Items */}
                  <div className="py-2">
                    <button
                      className="w-full flex items-center space-x-3 px-4 py-2 text-left text-sm text-gray-700 hover:bg-gray-50 transition-colors"
                      onClick={() => {
                        setShowProfileMenu(false);
                        router.push("/profile");
                      }}
                    >
                      <Eye size={16} />
                      <span>View profile</span>
                    </button>

                    <button
                      className="w-full flex items-center space-x-3 px-4 py-2 text-left text-sm text-gray-700 hover:bg-gray-50 transition-colors"
                      onClick={() => {
                        setShowProfileMenu(false);
                        // Add redeem code logic here
                      }}
                    >
                      <Gift size={16} />
                      <span>Redeem code</span>
                    </button>

                    <button
                      className="w-full flex items-center justify-between px-4 py-2 text-left text-sm text-gray-700 hover:bg-gray-50 transition-colors"
                      onClick={() => {
                        setShowProfileMenu(false);
                        // Add theme logic here
                      }}
                    >
                      <div className="flex items-center space-x-3">
                        <Palette size={16} />
                        <span>Theme</span>
                      </div>
                      <span className="text-gray-400">→</span>
                    </button>

                    <button
                      className="w-full flex items-center justify-between px-4 py-2 text-left text-sm text-gray-700 hover:bg-gray-50 transition-colors"
                      onClick={() => {
                        setShowProfileMenu(false);
                        // Add language logic here
                      }}
                    >
                      <div className="flex items-center space-x-3">
                        <Globe size={16} />
                        <span>Language</span>
                      </div>
                      <span className="text-gray-400">→</span>
                    </button>

                    <button
                      className="w-full flex items-center space-x-3 px-4 py-2 text-left text-sm text-gray-700 hover:bg-gray-50 transition-colors"
                      onClick={() => {
                        setShowProfileMenu(false);
                        if (onSettings) onSettings();
                      }}
                    >
                      <Settings size={16} />
                      <span>Settings</span>
                    </button>

                    <button
                      className="w-full flex items-center space-x-3 px-4 py-2 text-left text-sm text-gray-700 hover:bg-gray-50 transition-colors"
                      onClick={() => {
                        setShowProfileMenu(false);
                        // Add trust center logic here
                      }}
                    >
                      <Shield size={16} />
                      <span>Trust Center</span>
                    </button>

                    <button
                      className="w-full flex items-center justify-between px-4 py-2 text-left text-sm text-gray-700 hover:bg-gray-50 transition-colors"
                      onClick={() => {
                        setShowProfileMenu(false);
                        // Add terms and policies logic here
                      }}
                    >
                      <div className="flex items-center space-x-3">
                        <FileText size={16} />
                        <span>Terms and Policies</span>
                      </div>
                      <span className="text-gray-400">→</span>
                    </button>

                    {/* Sign Out */}
                    <div className="border-t border-gray-200 mt-2 pt-2">
                      <button
                        className="w-full flex items-center space-x-3 px-4 py-2 text-left text-sm text-red-600 hover:bg-red-50 transition-colors"
                        onClick={() => {
                          setShowProfileMenu(false);
                          handleLogout();
                        }}
                      >
                        <LogOut size={16} />
                        <span>Sign out</span>
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </header>
  );
};

export default Header;
