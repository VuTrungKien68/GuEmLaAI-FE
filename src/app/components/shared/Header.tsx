"use client";

import React from "react";
import {
  Download,
  Settings,
  Bell,
  HelpCircle,
  User,
  LogOut,
} from "lucide-react";
import { useAuth } from "../../contexts/AuthContext";
import { useRouter } from "next/navigation";

interface HeaderProps {
  onUpgrade?: () => void;
  onDownload?: () => void;
  onSettings?: () => void;
  onNotifications?: () => void;
  onHelp?: () => void;
  onProfile?: () => void;
}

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

  const handleLogout = () => {
    logout();
    router.push("/login");
  };

  return (
    <header className="bg-white border-b border-gray-200 px-6 py-4">
      <div className="flex items-center justify-between">
        {/* Logo Section */}
        <div className="flex items-center space-x-4">
          <div className="flex items-center space-x-2">
            <div className="w-8 h-8 bg-black rounded-lg flex items-center justify-center">
              <span className="text-white font-bold text-sm">CC</span>
            </div>
            <span className="text-xl font-semibold text-gray-900">CapCut</span>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center space-x-4">
          <button className="btn btn-primary" onClick={onUpgrade}>
            Upgrade
          </button>
          <button
            className="btn btn-ghost btn-sm"
            onClick={onDownload}
            title="Download"
          >
            <Download size={16} />
          </button>
          <button
            className="btn btn-ghost btn-sm"
            onClick={onSettings}
            title="Settings"
          >
            <Settings size={16} />
          </button>
          <button
            className="btn btn-ghost btn-sm"
            onClick={onNotifications}
            title="Notifications"
          >
            <Bell size={16} />
          </button>
          <button
            className="btn btn-ghost btn-sm"
            onClick={onHelp}
            title="Help"
          >
            <HelpCircle size={16} />
          </button>
          <button
            className="btn btn-ghost btn-sm"
            onClick={onProfile}
            title="Profile"
          >
            <User size={16} />
          </button>
          {user && (
            <button
              className="btn btn-ghost btn-sm text-red-600 hover:text-red-700"
              onClick={handleLogout}
              title="Logout"
            >
              <LogOut size={16} />
            </button>
          )}
        </div>
      </div>
    </header>
  );
};

export default Header;
