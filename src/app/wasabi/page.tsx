"use client";

import React, { useState } from "react";

const WasabiPage = () => {
  const [selectedImage, setSelectedImage] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [message, setMessage] = useState<string>("");
  const [isUploading, setIsUploading] = useState<boolean>(false);
  const [uploadStatus, setUploadStatus] = useState<
    "idle" | "success" | "error"
  >("idle");
  const [useHttps, setUseHttps] = useState<boolean>(true);
  const [uploadedImageUrl, setUploadedImageUrl] = useState<string | null>(null);

  const handleImageUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      setSelectedImage(file);
      const reader = new FileReader();
      reader.onload = (e) => {
        setImagePreview(e.target?.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleRemoveImage = () => {
    setSelectedImage(null);
    setImagePreview(null);
    setUploadStatus("idle");
  };

  const uploadImageToServer = async () => {
    if (!selectedImage) {
      setMessage("No image selected for upload.");
      return;
    }

    setIsUploading(true);
    setUploadStatus("idle");

    try {
      const formData = new FormData();
      formData.append("file", selectedImage); // Changed from "image" to "file" to match your API

      const protocol = useHttps ? "https" : "http";
      const apiUrl = `${protocol}://localhost:7016/api/Wasabi/upload`;

      console.log("Making request to:", apiUrl);
      console.log("FormData contents:", selectedImage.name, selectedImage.type);

      const response = await fetch(apiUrl, {
        method: "POST",
        body: formData,
        // Add headers to handle HTTPS and CORS if needed
        headers: {
          Accept: "*/*",
        },
      });

      console.log("Response status:", response.status);
      console.log("Response ok:", response.ok);
      console.log("Response headers:", [...response.headers.entries()]);

      if (response.ok) {
        try {
          const responseData = await response.json();
          console.log("Parsed response data:", responseData);
          setUploadStatus("success");
          setUploadedImageUrl(responseData.url);
          setMessage(
            `✅ Upload successful!\n\n` +
              `File Name: ${responseData.fileName}\n` +
              `Wasabi URL: ${responseData.url}\n\n` +
              `Full Response: ${JSON.stringify(responseData, null, 2)}`
          );
        } catch (jsonError) {
          console.error("JSON parsing error:", jsonError);
          const rawText = await response.text();
          console.log("Raw response text:", rawText);
          setUploadStatus("error");
          setMessage(
            `❌ Response parsing failed!\n` +
              `Status: ${response.status}\n` +
              `Raw response: ${rawText}\n` +
              `JSON Error: ${
                jsonError instanceof Error ? jsonError.message : jsonError
              }`
          );
        }
      } else {
        // Try to get the response text for more details
        let errorDetails = "";
        try {
          errorDetails = await response.text();
          console.log("Error response body:", errorDetails);
        } catch (e) {
          console.log("Could not read error response body");
        }

        setUploadStatus("error");
        setMessage(
          `❌ Upload failed!\n` +
            `Status: ${response.status} - ${response.statusText}\n` +
            `Details: ${errorDetails}\n` +
            `URL: ${apiUrl}`
        );
      }
    } catch (error) {
      console.error("Upload error:", error);
      setUploadStatus("error");
      const errorMessage =
        error instanceof Error ? error.message : "Unknown error occurred";

      // Provide specific guidance for common HTTPS localhost issues
      if (
        errorMessage.includes("fetch") ||
        errorMessage.includes("Failed to fetch")
      ) {
        setMessage(
          `❌ CORS Error Detected!\n\n` +
            `The request was blocked by CORS policy. Your backend server needs to allow requests from your frontend.\n\n` +
            `� Backend Fix Required (ASP.NET Core):\n` +
            `Add these CORS settings to your Program.cs:\n\n` +
            `builder.Services.AddCors(options => {\n` +
            `  options.AddDefaultPolicy(builder => {\n` +
            `    builder.WithOrigins("http://localhost:3000", "http://localhost:3001")\n` +
            `           .AllowAnyMethod()\n` +
            `           .AllowAnyHeader();\n` +
            `  });\n` +
            `});\n\n` +
            `And add: app.UseCors(); before app.UseRouting();\n\n` +
            `💡 Quick Test: Try HTTP mode (uncheck HTTPS checkbox above)\n` +
            `Current error: ${errorMessage}`
        );
      } else {
        setMessage(`❌ Upload error: ${errorMessage}`);
      }
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <div className="min-h-screen bg-base-100 p-6">
      <div className="max-w-2xl mx-auto">
        <h1 className="text-3xl font-bold text-center mb-8 text-primary">
          Wasabi Image Upload
        </h1>

        {/* Image Upload Section */}
        <div className="card bg-base-200 shadow-xl mb-6">
          <div className="card-body">
            <h2 className="card-title mb-4">Upload Image</h2>

            {/* Protocol Toggle */}
            <div className="form-control mb-4">
              <label className="label cursor-pointer justify-start gap-2">
                <input
                  type="checkbox"
                  checked={useHttps}
                  onChange={(e) => setUseHttps(e.target.checked)}
                  className="checkbox checkbox-primary checkbox-sm"
                />
                <span className="label-text">
                  Use HTTPS (uncheck if getting connection errors)
                </span>
              </label>
              <div className="text-xs opacity-60 ml-6">
                Current URL: {useHttps ? "https" : "http"}
                ://localhost:7016/api/Wasabi/upload
              </div>
            </div>

            {/* Upload Box */}
            <div className="border-2 border-dashed border-primary border-opacity-50 rounded-lg p-8 text-center">
              {!imagePreview ? (
                <div>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleImageUpload}
                    className="file-input file-input-primary w-full max-w-xs mb-4"
                  />
                  <p className="text-base-content opacity-70">
                    Choose an image file to upload
                  </p>
                  <div className="text-4xl opacity-50 mb-2">📁</div>
                </div>
              ) : (
                <div>
                  <img
                    src={imagePreview}
                    alt="Preview"
                    className="max-w-full max-h-64 mx-auto rounded-lg shadow-md mb-4"
                  />
                  <div className="flex gap-2 justify-center">
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleImageUpload}
                      className="file-input file-input-primary file-input-sm"
                    />
                    <button
                      onClick={handleRemoveImage}
                      className="btn btn-error btn-sm"
                    >
                      Remove
                    </button>
                  </div>
                </div>
              )}
            </div>

            {selectedImage && (
              <div className="mt-4 p-4 bg-base-300 rounded-lg">
                <p className="text-sm">
                  <strong>File:</strong> {selectedImage.name}
                </p>
                <p className="text-sm">
                  <strong>Size:</strong>{" "}
                  {(selectedImage.size / 1024 / 1024).toFixed(2)} MB
                </p>
                <p className="text-sm">
                  <strong>Type:</strong> {selectedImage.type}
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Message Holder Section */}
        <div className="card bg-base-200 shadow-xl">
          <div className="card-body">
            <h2 className="card-title mb-4">Message</h2>

            <textarea
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Enter your message here..."
              className="textarea textarea-primary w-full h-32 resize-none"
            />

            {message && (
              <div
                className={`mt-4 p-4 rounded-lg ${
                  uploadStatus === "success"
                    ? "bg-success bg-opacity-20 border border-success"
                    : uploadStatus === "error"
                    ? "bg-error bg-opacity-20 border border-error"
                    : "bg-base-300"
                }`}
              >
                <h3 className="font-semibold mb-2">
                  {uploadStatus === "success"
                    ? "Upload Result:"
                    : uploadStatus === "error"
                    ? "Error Details:"
                    : "Message Preview:"}
                </h3>
                <p className="whitespace-pre-wrap">{message}</p>
                <div className="text-sm opacity-70 mt-2">
                  Character count: {message.length}
                </div>
              </div>
            )}

            {/* Uploaded Image from Wasabi */}
            {uploadedImageUrl && uploadStatus === "success" && (
              <div className="mt-4 p-4 bg-success bg-opacity-20 border border-success rounded-lg">
                <h3 className="font-semibold mb-2">
                  ✅ Image Successfully Uploaded to Wasabi!
                </h3>
                <div className="space-y-3">
                  <img
                    src={uploadedImageUrl}
                    alt="Uploaded to Wasabi"
                    className="max-w-full max-h-48 mx-auto rounded-lg shadow-md"
                    onLoad={() =>
                      console.log("Wasabi image loaded successfully")
                    }
                    onError={() => console.error("Failed to load Wasabi image")}
                  />
                  <div className="flex gap-2 justify-center">
                    <button
                      onClick={() => window.open(uploadedImageUrl, "_blank")}
                      className="btn btn-sm btn-primary"
                    >
                      🔗 Open Full Image
                    </button>
                    <button
                      onClick={() =>
                        navigator.clipboard.writeText(uploadedImageUrl)
                      }
                      className="btn btn-sm btn-outline"
                    >
                      📋 Copy URL
                    </button>
                  </div>
                </div>
              </div>
            )}

            {isUploading && (
              <div className="mt-4 p-4 bg-info bg-opacity-20 border border-info rounded-lg">
                <div className="flex items-center gap-2">
                  <span className="loading loading-spinner loading-sm"></span>
                  <span>Uploading image to server...</span>
                </div>
              </div>
            )}

            <div className="card-actions justify-end mt-4">
              <button
                onClick={() => {
                  setMessage("");
                  setUploadStatus("idle");
                }}
                className="btn btn-outline btn-sm"
                disabled={!message || isUploading}
              >
                Clear Message
              </button>
              <button
                onClick={uploadImageToServer}
                className={`btn btn-sm ${
                  uploadStatus === "success"
                    ? "btn-success"
                    : uploadStatus === "error"
                    ? "btn-error"
                    : "btn-primary"
                }`}
                disabled={!selectedImage || isUploading}
              >
                {isUploading ? (
                  <>
                    <span className="loading loading-spinner loading-xs"></span>
                    Uploading...
                  </>
                ) : uploadStatus === "success" ? (
                  "Upload Successful"
                ) : uploadStatus === "error" ? (
                  "Upload Failed"
                ) : (
                  "Upload Image"
                )}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default WasabiPage;
