"use client";

import { Header, Sidebar } from "../../components";

export default function ProductToModelPage() {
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
              Product to Model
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
                    d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z"
                  />
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={1}
                    d="M15 13a3 3 0 11-6 0 3 3 0 016 0z"
                  />
                </svg>
              </div>
              <h2 className="text-xl font-semibold text-gray-900 mb-2">
                Product to Model
              </h2>
              <p className="text-gray-600 mb-4">
                Transform product photos into professional model shots using AI.
                Upload your product images and our AI will generate realistic
                model photography.
              </p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-8">
                <div className="p-4 border-2 border-dashed border-gray-300 rounded-lg">
                  <h3 className="font-medium text-gray-700 mb-2">
                    Upload Product Image
                  </h3>
                  <p className="text-sm text-gray-500">
                    Drag and drop or click to upload your product photo
                  </p>
                </div>
                <div className="p-4 border-2 border-dashed border-gray-300 rounded-lg">
                  <h3 className="font-medium text-gray-700 mb-2">
                    AI Generated Result
                  </h3>
                  <p className="text-sm text-gray-500">
                    Professional model photography will appear here
                  </p>
                </div>
              </div>
              <div className="mt-6">
                <span className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-orange-100 text-orange-800">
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
