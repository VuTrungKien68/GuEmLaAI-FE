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
import ThemeToggle from "../ThemeToggle";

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
  }, []);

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
        return <Bell size={16} className="text-text-primary" />;
    }
  };

  return (
    <header className="bg-base-200 border-b border-base-300 px-4 sm:px-6 py-3 sm:py-4 sticky top-0 z-40">
      <div className="flex items-center justify-between max-w-full">
        {/* Logo Section */}
        <div className="flex items-center space-x-4">
          <div className="flex items-center space-x-2">
            <div className="w-8 h-8 bg-gradient-to-r from-accent to-error rounded-lg flex items-center justify-center">
              <span className="text-accent-content font-bold text-sm">AI</span>
            </div>
            <span className="text-lg sm:text-xl font-bold text-base-content">
              GuEmLaAI
            </span>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center space-x-2 sm:space-x-4">
          {/* Notification Button with Dropdown */}
          <div className="relative" ref={notificationRef}>
            <button
              className="btn btn-ghost btn-sm relative hover:bg-base-300 text-base-content/60 hover:text-accent transition-colors"
              onClick={handleNotificationClick}
              title="Notifications"
            >
              <Bell size={18} />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 bg-error text-error-content text-xs rounded-full h-5 w-5 flex items-center justify-center font-bold">
                  {unreadCount > 9 ? "9+" : unreadCount}
                </span>
              )}
            </button>

            {/* Notification Dropdown Panel */}
            {showNotifications && (
              <div className="absolute right-0 mt-2 w-80 bg-base-100 border border-base-300 rounded-lg shadow-lg z-50 max-h-96 overflow-hidden">
                {/* Header */}
                <div className="px-4 py-3 border-b border-base-300 flex items-center justify-between">
                  <h3 className="text-sm font-semibold text-base-content">
                    Notifications
                  </h3>
                  <div className="flex items-center space-x-2">
                    {unreadCount > 0 && (
                      <button
                        onClick={markAllAsRead}
                        className="text-xs text-accent hover:text-accent/80 transition-colors"
                      >
                        Mark all read
                      </button>
                    )}
                    <button
                      onClick={() => setShowNotifications(false)}
                      className="text-base-content/50 hover:text-base-content/70 transition-colors"
                    >
                      <X size={14} />
                    </button>
                  </div>
                </div>

                {/* Notification List */}
                <div className="max-h-80 overflow-y-auto">
                  {notifications.length === 0 ? (
                    <div className="px-4 py-8 text-center text-base-content/50">
                      <Bell size={24} className="mx-auto mb-2 text-base-300" />
                      <p className="text-sm">No notifications</p>
                    </div>
                  ) : (
                    notifications.map((notification) => (
                      <div
                        key={notification.id}
                        className={`px-4 py-3 border-b border-base-300 hover:bg-base-200 cursor-pointer transition-colors ${
                          !notification.read ? "bg-accent/5" : ""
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
                                <p className="text-sm font-medium text-base-content">
                                  {notification.title}
                                </p>
                                <p className="text-sm text-base-content/60 mt-1">
                                  {notification.message}
                                </p>
                                <div className="flex items-center mt-2 text-xs text-base-content/50">
                                  <Clock size={12} className="mr-1" />
                                  {notification.time}
                                </div>
                              </div>
                              <div className="flex items-center space-x-1 ml-2">
                                {!notification.read && (
                                  <div className="w-2 h-2 bg-accent rounded-full"></div>
                                )}
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    removeNotification(notification.id);
                                  }}
                                  className="text-base-content/50 hover:text-base-content/70 transition-colors"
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
                  <div className="px-4 py-3 border-t border-base-300 bg-base-200">
                    <button className="w-full text-center text-sm text-accent hover:text-accent/80 font-medium transition-colors">
                      View all notifications
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Theme Toggle Button */}
          <ThemeToggle />

          {/* Login Button - Only show if user is NOT logged in */}
          {!user && (
            <button
              onClick={() => router.push("/login")}
              className="px-4 py-2 login-button text-base-accent font-medium rounded-xl transition-all duration-200 hover:bg-accent/90 hover:shadow-lg hover:scale-110 active:scale-95"
            >
              Login
            </button>
          )}

          {/* User Profile Avatar with Dropdown - Only show if user is logged in */}
          {user && (
            <div className="relative" ref={profileMenuRef}>
              <button
                className="relative hover:ring-2 hover:ring-accent/50 rounded-full transition-all"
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
                    className="w-8 h-8 rounded-full object-cover border-2 border-dark-border hover:border-accent-cyan transition-colors"
                  />
                ) : (
                  // No profile picture - show initial
                  <div className="w-8 h-8 bg-gradient-to-r from-accent-cyan to-accent-red rounded-full flex items-center justify-center text-white font-bold text-sm border-2 border-dark-border hover:border-accent-cyan transition-colors cursor-pointer">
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
                <div className="absolute right-0 mt-2 w-64 bg-base-100 border border-base-300 rounded-lg shadow-lg z-50">
                  {/* Header with User Info */}
                  <div className="px-4 py-3 border-b border-base-300">
                    <div className="flex items-center space-x-3">
                      {user && user.avatar ? (
                        <img
                          src={user.avatar}
                          alt={user.displayName || user.email || "User"}
                          className="w-10 h-10 rounded-full object-cover border border-base-300"
                        />
                      ) : (
                        <div className="w-10 h-10 bg-gradient-to-r from-accent to-error rounded-full flex items-center justify-center text-accent-content font-bold">
                          {user && user.displayName
                            ? user.displayName.charAt(0).toUpperCase()
                            : user && user.email
                            ? user.email.charAt(0).toUpperCase()
                            : "U"}
                        </div>
                      )}
                      <div className="flex-1">
                        <div className="text-sm font-semibold text-base-content">
                          {user?.displayName || user?.email || "User"}
                        </div>
                        {user?.email && user?.displayName && (
                          <div className="text-xs text-base-content/50">
                            {user.email}
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Upgrade Button */}
                    <button className="w-full mt-3 bg-gradient-to-r from-accent to-error text-accent-content py-2 px-4 rounded-lg text-sm font-bold hover:shadow-lg transition-all">
                      Upgrade
                    </button>
                  </div>

                  {/* Menu Items */}
                  <div className="py-2">
                    <button
                      className="w-full flex items-center space-x-3 px-4 py-2 text-left text-sm text-base-content/60 hover:text-base-content hover:bg-base-200 transition-colors"
                      onClick={() => {
                        setShowProfileMenu(false);
                        router.push("/profile");
                      }}
                    >
                      <Eye size={16} />
                      <span>View profile</span>
                    </button>

                    <button
                      className="w-full flex items-center space-x-3 px-4 py-2 text-left text-sm text-base-content/60 hover:text-base-content hover:bg-base-200 transition-colors"
                      onClick={() => {
                        setShowProfileMenu(false);
                        // Add redeem code logic here
                      }}
                    >
                      <Gift size={16} />
                      <span>Redeem code</span>
                    </button>

                    <button
                      className="w-full flex items-center justify-between px-4 py-2 text-left text-sm text-base-content/60 hover:text-base-content hover:bg-base-200 transition-colors"
                      onClick={() => {
                        setShowProfileMenu(false);
                        // Add theme logic here
                      }}
                    >
                      <div className="flex items-center space-x-3">
                        <Palette size={16} />
                        <span>Theme</span>
                      </div>
                      <span className="text-base-content/40">→</span>
                    </button>

                    <button
                      className="w-full flex items-center justify-between px-4 py-2 text-left text-sm text-base-content/60 hover:text-base-content hover:bg-base-200 transition-colors"
                      onClick={() => {
                        setShowProfileMenu(false);
                        // Add language logic here
                      }}
                    >
                      <div className="flex items-center space-x-3">
                        <Globe size={16} />
                        <span>Language</span>
                      </div>
                      <span className="text-base-content/40">→</span>
                    </button>

                    <button
                      className="w-full flex items-center space-x-3 px-4 py-2 text-left text-sm text-base-content/60 hover:text-base-content hover:bg-base-200 transition-colors"
                      onClick={() => {
                        setShowProfileMenu(false);
                        if (onSettings) onSettings();
                      }}
                    >
                      <Settings size={16} />
                      <span>Settings</span>
                    </button>

                    <button
                      className="w-full flex items-center space-x-3 px-4 py-2 text-left text-sm text-base-content/60 hover:text-base-content hover:bg-base-200 transition-colors"
                      onClick={() => {
                        setShowProfileMenu(false);
                        // Add trust center logic here
                      }}
                    >
                      <Shield size={16} />
                      <span>Trust Center</span>
                    </button>

                    <button
                      className="w-full flex items-center justify-between px-4 py-2 text-left text-sm text-base-content/60 hover:text-base-content hover:bg-base-200 transition-colors"
                      onClick={() => {
                        setShowProfileMenu(false);
                        // Add terms and policies logic here
                      }}
                    >
                      <div className="flex items-center space-x-3">
                        <FileText size={16} />
                        <span>Terms and Policies</span>
                      </div>
                      <span className="text-base-content/40">→</span>
                    </button>

                    {/* Sign Out */}
                    <div className="border-t border-base-300 mt-2 pt-2">
                      <button
                        className="w-full flex items-center space-x-3 px-4 py-2 text-left text-sm text-error hover:bg-base-200 transition-colors"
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
