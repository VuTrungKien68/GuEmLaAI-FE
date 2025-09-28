"use client";

import { Header, Sidebar } from "../../components";

export default function ModelSwapPage() {
  const handleSidebarAction = (action: string, data?: unknown) => {
    console.log("Sidebar action:", action, data);
  };

  const handleHeaderAction = (action: string) => {
    console.log("Header action:", action);
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <Header
        onUpgrade={() => handleHeaderAction("upgrade")}
        onDownload={() => handleHeaderAction("download")}
        onSettings={() => handleHeaderAction("settings")}
        onNotifications={() => handleHeaderAction("notifications")}
        onHelp={() => handleHeaderAction("help")}
        onProfile={() => handleHeaderAction("profile")}
      />

      <div className="flex h-screen">
        {/* Sidebar */}
        <Sidebar
          onCreateNew={() => handleSidebarAction("create-new")}
          onNavigationClick={(itemId) =>
            handleSidebarAction("navigation", itemId)
          }
          onInviteMembers={() => handleSidebarAction("invite-members")}
          onCreateSpace={() => handleSidebarAction("create-space")}
        />

        {/* Main Content */}
        <main className="flex-1 overflow-y-auto p-8">
          <div className="max-w-4xl mx-auto">
            <h1 className="text-3xl font-bold text-gray-900 mb-6">
              Model Swap
            </h1>
            <div className="bg-white rounded-lg border border-gray-200 p-8 text-center">
              <div className="text-gray-500 mb-4">
                <svg
                  className="mx-auto h-16 w-16"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={1}
                    d="M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4"
                  />
                </svg>
              </div>
              <h2 className="text-xl font-semibold text-gray-900 mb-2">
                Model Swap
              </h2>
              <p className="text-gray-600 mb-4">
                Seamlessly swap models in your fashion photos while maintaining
                the clothing and styling. Perfect for showcasing the same outfit
                on different models.
              </p>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-8">
                <div className="p-4 border-2 border-dashed border-gray-300 rounded-lg">
                  <h3 className="font-medium text-gray-700 mb-2">
                    Original Photo
                  </h3>
                  <p className="text-sm text-gray-500">
                    Upload the photo with current model
                  </p>
                </div>
                <div className="p-4 border-2 border-dashed border-gray-300 rounded-lg">
                  <h3 className="font-medium text-gray-700 mb-2">
                    Target Model
                  </h3>
                  <p className="text-sm text-gray-500">
                    Upload photo of the new model
                  </p>
                </div>
                <div className="p-4 border-2 border-dashed border-gray-300 rounded-lg">
                  <h3 className="font-medium text-gray-700 mb-2">
                    Swapped Result
                  </h3>
                  <p className="text-sm text-gray-500">
                    AI-generated result will appear here
                  </p>
                </div>
              </div>
              <div className="mt-6">
                <span className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-purple-100 text-purple-800">
                  Coming Soon
                </span>
              </div>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
