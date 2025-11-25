// "use client";

// import React, { useEffect, useState } from "react";
// import { useAuth } from "@/app/contexts/AuthContext";
// import { useTheme } from "@/app/contexts/ThemeContext";
// import { API_ENDPOINTS, getAuthHeaders } from "@/app/lib/api/config";
// import { Header } from "@/app/components";
// import { Menu, X, Send, CheckCircle, AlertCircle, Loader } from "lucide-react";

// interface TestNotificationRequest {
//   type: string;
//   content: string;
// }

// interface TestNotificationResponse {
//   success: boolean;
//   message: string;
//   data: {
//     id: number;
//     type: string;
//     content: string;
//     isRead: boolean;
//     createdAt: string;
//   };
// }

// const NotificationTestPage = () => {
//   const { user } = useAuth();
//   const { theme } = useTheme();
//   const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);

//   // Form states
//   const [notificationType, setNotificationType] = useState("LIKE");
//   const [notificationContent, setNotificationContent] = useState("");
//   const [isSubmitting, setIsSubmitting] = useState(false);
//   const [responseMessage, setResponseMessage] = useState<string | null>(null);
//   const [responseStatus, setResponseStatus] = useState<
//     "success" | "error" | null
//   >(null);
//   const [createdNotification, setCreatedNotification] = useState<
//     TestNotificationResponse["data"] | null
//   >(null);

//   // Theme helpers
//   const bgClass = theme === "dark" ? "bg-gray-900" : "bg-white";
//   const textClass = theme === "dark" ? "text-gray-100" : "text-gray-900";
//   const inputBgClass =
//     theme === "dark"
//       ? "bg-gray-800 border-gray-700"
//       : "bg-white border-gray-200";
//   const cardBgClass = theme === "dark" ? "bg-gray-800" : "bg-gray-50";
//   const borderClass = theme === "dark" ? "border-gray-700" : "border-gray-200";

//   const notificationTypes = ["LIKE", "COMMENT", "FOLLOW", "MENTION", "MESSAGE"];

//   const handleSubmit = async (e: React.FormEvent) => {
//     e.preventDefault();

//     if (!notificationType || !notificationContent.trim()) {
//       setResponseStatus("error");
//       setResponseMessage("Please fill in all fields");
//       return;
//     }

//     setIsSubmitting(true);
//     setResponseMessage(null);
//     setCreatedNotification(null);

//     try {
//       const token = localStorage.getItem("accessToken");
//       if (!token) {
//         throw new Error("Authentication token not found. Please log in again.");
//       }

//       console.log("📤 Sending test notification request...", {
//         type: notificationType,
//         content: notificationContent,
//       });

//       const payload: TestNotificationRequest = {
//         type: notificationType,
//         content: notificationContent,
//       };

//       const response = await fetch(
//         API_ENDPOINTS.NOTIFICATION.TEST_NOTIFICATION,
//         {
//           method: "POST",
//           headers: {
//             ...getAuthHeaders(token),
//           },
//           body: JSON.stringify(payload),
//         }
//       );

//       console.log("📡 Response status:", response.status, response.statusText);

//       if (!response.ok) {
//         const errorData = await response.text();
//         console.error("❌ API error response:", errorData);
//         throw new Error(
//           `Failed to create test notification (${response.status})`
//         );
//       }

//       const data: TestNotificationResponse = await response.json();
//       console.log("✅ Test notification created successfully:", data);

//       setResponseStatus("success");
//       setResponseMessage(data.message);
//       setCreatedNotification(data.data);

//       // Clear form
//       setNotificationContent("");
//       setNotificationType("LIKE");
//     } catch (error) {
//       console.error("❌ Error creating test notification:", error);
//       setResponseStatus("error");
//       setResponseMessage(
//         error instanceof Error
//           ? error.message
//           : "Failed to create test notification"
//       );
//     } finally {
//       setIsSubmitting(false);
//     }
//   };

//   return (
//     <div className={`min-h-screen ${bgClass}`}>
//       {/* Header */}
//       <Header
//         onUpgrade={() => {}}
//         onDownload={() => {}}
//         onSettings={() => {}}
//         onNotifications={() => {}}
//         onHelp={() => {}}
//         onProfile={() => {}}
//       />

//       <div className="flex h-screen overflow-hidden">
//         {/* Main Content */}
//         <div className="flex-1 overflow-y-auto">
//           {/* Mobile Menu Button */}
//           <div className="md:hidden p-4 border-b border-base-300 flex items-center justify-between">
//             <h1 className={`text-xl font-bold ${textClass}`}>
//               Notification Test
//             </h1>
//             <button
//               onClick={() => setIsMobileSidebarOpen(!isMobileSidebarOpen)}
//               className="p-2 hover:bg-base-200 rounded-lg"
//             >
//               <Menu size={24} className={textClass} />
//             </button>
//           </div>

//           {/* Content */}
//           <div className="p-4 md:p-8 max-w-4xl">
//             {/* Page Title */}
//             <div className="mb-8">
//               <h1
//                 className={`text-3xl md:text-4xl font-bold ${textClass} mb-2`}
//               >
//                 Notification System Test
//               </h1>
//               <p className={`text-base-content/60`}>
//                 Test the SignalR real-time notification system by creating test
//                 notifications
//               </p>
//             </div>

//             {/* User Info Card */}
//             <div
//               className={`mb-8 p-6 rounded-xl border ${borderClass} ${cardBgClass}`}
//             >
//               <div className="flex items-center justify-between">
//                 <div>
//                   <p className="text-sm text-base-content/60 mb-1">
//                     Logged in as
//                   </p>
//                   <p className={`text-lg font-semibold ${textClass}`}>
//                     {user?.displayName || "Unknown User"}
//                   </p>
//                 </div>
//                 <div className="text-right">
//                   <p className="text-sm text-base-content/60 mb-1">User ID</p>
//                   <div className="flex items-center gap-2">
//                     <code
//                       className={`px-3 py-2 rounded-lg ${
//                         theme === "dark" ? "bg-gray-900" : "bg-gray-100"
//                       } font-mono text-sm`}
//                     >
//                       {user?.id || "N/A"}
//                     </code>
//                     <button
//                       onClick={() => {
//                         navigator.clipboard.writeText(
//                           user?.id?.toString() || ""
//                         );
//                       }}
//                       className="p-2 hover:bg-base-200 rounded-lg transition-colors"
//                       title="Copy User ID"
//                     >
//                       📋
//                     </button>
//                   </div>
//                 </div>
//               </div>
//             </div>

//             {/* Form Card */}
//             <div
//               className={`mb-8 p-6 rounded-xl border ${borderClass} ${cardBgClass}`}
//             >
//               <h2 className={`text-xl font-bold ${textClass} mb-6`}>
//                 Create Test Notification
//               </h2>

//               <form onSubmit={handleSubmit} className="space-y-6">
//                 {/* Notification Type */}
//                 <div>
//                   <label
//                     className={`block text-sm font-medium ${textClass} mb-2`}
//                   >
//                     Notification Type *
//                   </label>
//                   <select
//                     value={notificationType}
//                     onChange={(e) => setNotificationType(e.target.value)}
//                     className={`w-full px-4 py-3 rounded-lg border ${inputBgClass} ${textClass} focus:outline-none focus:ring-2 focus:ring-blue-500 transition-colors`}
//                   >
//                     {notificationTypes.map((type) => (
//                       <option key={type} value={type}>
//                         {type}
//                       </option>
//                     ))}
//                   </select>
//                   <p className="text-xs text-base-content/50 mt-1">
//                     Select the type of notification to send
//                   </p>
//                 </div>

//                 {/* Notification Content */}
//                 <div>
//                   <label
//                     className={`block text-sm font-medium ${textClass} mb-2`}
//                   >
//                     Notification Content *
//                   </label>
//                   <textarea
//                     value={notificationContent}
//                     onChange={(e) => setNotificationContent(e.target.value)}
//                     placeholder="Enter the notification message..."
//                     rows={5}
//                     className={`w-full px-4 py-3 rounded-lg border ${inputBgClass} ${textClass} focus:outline-none focus:ring-2 focus:ring-blue-500 transition-colors resize-none placeholder-base-content/40`}
//                   />
//                   <p className="text-xs text-base-content/50 mt-1">
//                     {notificationContent.length}/500 characters
//                   </p>
//                 </div>

//                 {/* Submit Button */}
//                 <button
//                   type="submit"
//                   disabled={isSubmitting}
//                   className="w-full py-3 px-4 bg-gradient-to-r from-blue-500 to-blue-600 text-white font-semibold rounded-lg hover:shadow-lg hover:from-blue-600 hover:to-blue-700 transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
//                 >
//                   {isSubmitting ? (
//                     <>
//                       <Loader size={20} className="animate-spin" />
//                       Creating...
//                     </>
//                   ) : (
//                     <>
//                       <Send size={20} />
//                       Send Test Notification
//                     </>
//                   )}
//                 </button>
//               </form>
//             </div>

//             {/* Response Messages */}
//             {responseMessage && (
//               <div
//                 className={`mb-8 p-6 rounded-xl border-2 flex gap-4 ${
//                   responseStatus === "success"
//                     ? "border-green-500 bg-green-50 dark:bg-green-950"
//                     : "border-red-500 bg-red-50 dark:bg-red-950"
//                 }`}
//               >
//                 {responseStatus === "success" ? (
//                   <CheckCircle
//                     size={24}
//                     className="text-green-600 dark:text-green-400 flex-shrink-0 mt-0.5"
//                   />
//                 ) : (
//                   <AlertCircle
//                     size={24}
//                     className="text-red-600 dark:text-red-400 flex-shrink-0 mt-0.5"
//                   />
//                 )}
//                 <div className="flex-1">
//                   <p
//                     className={`font-semibold ${
//                       responseStatus === "success"
//                         ? "text-green-900 dark:text-green-100"
//                         : "text-red-900 dark:text-red-100"
//                     }`}
//                   >
//                     {responseStatus === "success" ? "✅ Success" : "❌ Error"}
//                   </p>
//                   <p
//                     className={`text-sm mt-1 ${
//                       responseStatus === "success"
//                         ? "text-green-800 dark:text-green-200"
//                         : "text-red-800 dark:text-red-200"
//                     }`}
//                   >
//                     {responseMessage}
//                   </p>
//                 </div>
//               </div>
//             )}

//             {/* Created Notification Details */}
//             {createdNotification && (
//               <div
//                 className={`mb-8 p-6 rounded-xl border ${borderClass} ${cardBgClass}`}
//               >
//                 <h2 className={`text-xl font-bold ${textClass} mb-4`}>
//                   📨 Notification Created
//                 </h2>
//                 <div className="space-y-3">
//                   <div className="flex justify-between items-start">
//                     <span className="text-base-content/60">ID:</span>
//                     <code
//                       className={`px-3 py-1 rounded ${
//                         theme === "dark" ? "bg-gray-900" : "bg-gray-100"
//                       } font-mono`}
//                     >
//                       {createdNotification.id}
//                     </code>
//                   </div>
//                   <div className="flex justify-between items-start">
//                     <span className="text-base-content/60">Type:</span>
//                     <span className="px-3 py-1 bg-blue-100 dark:bg-blue-900 text-blue-800 dark:text-blue-100 rounded-full text-sm font-semibold">
//                       {createdNotification.type}
//                     </span>
//                   </div>
//                   <div className="flex justify-between items-start">
//                     <span className="text-base-content/60">Content:</span>
//                     <span className={`text-right max-w-xs ${textClass}`}>
//                       {createdNotification.content}
//                     </span>
//                   </div>
//                   <div className="flex justify-between items-start">
//                     <span className="text-base-content/60">Status:</span>
//                     <span
//                       className={`px-3 py-1 rounded-full text-sm font-semibold ${
//                         createdNotification.isRead
//                           ? "bg-gray-200 dark:bg-gray-700 text-gray-800 dark:text-gray-200"
//                           : "bg-yellow-100 dark:bg-yellow-900 text-yellow-800 dark:text-yellow-100"
//                       }`}
//                     >
//                       {createdNotification.isRead ? "Read" : "Unread"}
//                     </span>
//                   </div>
//                   <div className="flex justify-between items-start">
//                     <span className="text-base-content/60">Created At:</span>
//                     <span className="text-sm font-mono">
//                       {new Date(createdNotification.createdAt).toLocaleString()}
//                     </span>
//                   </div>
//                 </div>
//               </div>
//             )}

//             {/* Info Box */}
//             <div
//               className={`p-6 rounded-xl border border-blue-300 dark:border-blue-700 bg-blue-50 dark:bg-blue-950`}
//             >
//               <p className="text-sm text-blue-900 dark:text-blue-100 mb-2">
//                 <strong>💡 Tip:</strong> When you submit this form, the backend
//                 will:
//               </p>
//               <ul className="text-sm text-blue-900 dark:text-blue-100 space-y-1 ml-4 list-disc">
//                 <li>Create a notification in the database</li>
//                 <li>Use SignalR to push it to your browser in real-time</li>
//                 <li>
//                   You should see a toast notification pop-up at the top right
//                 </li>
//                 <li>
//                   The notification bell in the header will also show an unread
//                   badge
//                 </li>
//               </ul>
//             </div>
//           </div>
//         </div>
//       </div>
//     </div>
//   );
// };

// export default NotificationTestPage;
