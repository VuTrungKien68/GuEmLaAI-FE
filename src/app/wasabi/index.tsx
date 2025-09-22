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
      formData.append("image", selectedImage);

      const response = await fetch("https://localhost:7016/api/wasabi/upload", {
        method: "POST",
        body: formData,
      });

      if (response.ok) {
        const responseData = await response.json();
        setUploadStatus("success");
        setMessage(
          `✅ Upload successful! Response: ${JSON.stringify(
            responseData,
            null,
            2
          )}`
        );
      } else {
        setUploadStatus("error");
        setMessage(
          `❌ Upload failed! Status: ${response.status} - ${response.statusText}`
        );
      }
    } catch (error) {
      setUploadStatus("error");
      setMessage(
        `❌ Upload error: ${
          error instanceof Error ? error.message : "Unknown error occurred"
        }`
      );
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
