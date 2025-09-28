"use client";

import { Header, Sidebar } from "../../components";

export default function FAQPage() {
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
              Frequently Asked Questions
            </h1>
            <div className="space-y-6">
              <div className="bg-white rounded-lg border border-gray-200 p-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-3">
                  How does the AI Try-On feature work?
                </h3>
                <p className="text-gray-600">
                  Our AI Try-On feature uses advanced machine learning
                  algorithms to virtually apply clothing items to your photos.
                  Simply upload a model photo and select the garments you want
                  to try on.
                </p>
              </div>

              <div className="bg-white rounded-lg border border-gray-200 p-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-3">
                  What file formats are supported for uploads?
                </h3>
                <p className="text-gray-600">
                  We support common image formats including JPG, JPEG, PNG, and
                  WebP. For best results, use high-resolution images with good
                  lighting.
                </p>
              </div>

              <div className="bg-white rounded-lg border border-gray-200 p-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-3">
                  How long does processing take?
                </h3>
                <p className="text-gray-600">
                  The AI processing typically takes 5-10 seconds depending on
                  image complexity and server load. You'll see a progress
                  indicator during processing.
                </p>
              </div>

              <div className="bg-white rounded-lg border border-gray-200 p-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-3">
                  Can I save my try-on results?
                </h3>
                <p className="text-gray-600">
                  Yes! You can save your favorite try-on results to your
                  Wardrobe for future reference and comparison.
                </p>
              </div>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
