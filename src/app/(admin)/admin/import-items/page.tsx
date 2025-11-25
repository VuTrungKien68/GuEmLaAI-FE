"use client";

import React, { useState } from "react";
import { Upload, FileJson, AlertCircle, CheckCircle } from "lucide-react";

interface ImportStats {
  total: number;
  successful: number;
  failed: number;
}

export default function ImportItemsPage() {
  const [file, setFile] = useState<File | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [importStats, setImportStats] = useState<ImportStats | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = event.target.files?.[0];
    if (selectedFile) {
      if (selectedFile.type === "application/json") {
        setFile(selectedFile);
        setError(null);
      } else {
        setError("Please select a valid JSON file");
        setFile(null);
      }
    }
  };

  const handleImport = async () => {
    if (!file) {
      setError("Please select a file first");
      return;
    }

    setIsLoading(true);
    setError(null);
    setSuccess(false);

    try {
      // TODO: Implement actual import logic
      // const formData = new FormData();
      // formData.append("file", file);
      // const response = await fetch("/api/admin/import-items", {
      //   method: "POST",
      //   body: formData,
      // });
      // const data = await response.json();
      // setImportStats(data);
      // setSuccess(true);

      setImportStats({
        total: 0,
        successful: 0,
        failed: 0,
      });
      setSuccess(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Import failed");
    } finally {
      setIsLoading(false);
    }
  };

  const handleReset = () => {
    setFile(null);
    setImportStats(null);
    setError(null);
    setSuccess(false);
  };

  return (
    <div className="min-h-screen bg-base-100">
      {/* Header */}
      <div className="bg-gradient-to-r from-accent to-info text-accent-content">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 bg-white/20 backdrop-blur rounded-2xl flex items-center justify-center">
              <Upload className="w-8 h-8" />
            </div>
            <div>
              <h1 className="text-3xl font-bold">Import Items</h1>
              <p className="text-accent-content/80">
                Bulk import items from JSON file
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Upload Section */}
        <div className="bg-base-200 border-2 border-dashed border-base-300 rounded-2xl p-8 mb-8">
          <div className="flex flex-col items-center justify-center text-center">
            <FileJson className="w-16 h-16 text-accent/40 mb-4" />
            <h2 className="text-2xl font-bold text-base-content mb-2">
              Upload JSON File
            </h2>
            <p className="text-base-content/60 mb-6">
              Select a JSON file containing items to import
            </p>

            <input
              type="file"
              accept=".json"
              onChange={handleFileChange}
              className="file-input file-input-bordered file-input-accent w-full max-w-xs mb-4"
            />

            {file && (
              <div className="text-sm text-base-content/60 mb-4">
                Selected file: <span className="font-semibold">{file.name}</span>
              </div>
            )}

            <div className="flex gap-3">
              <button
                onClick={handleImport}
                disabled={!file || isLoading}
                className="btn btn-accent gap-2"
              >
                <Upload size={18} />
                {isLoading ? "Importing..." : "Import Items"}
              </button>
              {file && (
                <button
                  onClick={handleReset}
                  disabled={isLoading}
                  className="btn btn-ghost"
                >
                  Reset
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Error Message */}
        {error && (
          <div className="alert alert-error mb-8">
            <AlertCircle className="w-6 h-6" />
            <div>
              <h3 className="font-bold">Import Error</h3>
              <p className="text-sm">{error}</p>
            </div>
          </div>
        )}

        {/* Success Message and Stats */}
        {success && importStats && (
          <div className="space-y-4">
            <div className="alert alert-success">
              <CheckCircle className="w-6 h-6" />
              <div>
                <h3 className="font-bold">Import Completed</h3>
                <p className="text-sm">
                  Successfully processed {importStats.total} items
                </p>
              </div>
            </div>

            {/* Stats Grid */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="bg-base-200 border border-base-300 rounded-2xl p-6">
                <p className="text-base-content/60 text-sm mb-2">Total Items</p>
                <p className="text-3xl font-bold text-base-content">
                  {importStats.total}
                </p>
              </div>
              <div className="bg-base-200 border border-base-300 rounded-2xl p-6">
                <p className="text-base-content/60 text-sm mb-2">Successful</p>
                <p className="text-3xl font-bold text-success">
                  {importStats.successful}
                </p>
              </div>
              <div className="bg-base-200 border border-base-300 rounded-2xl p-6">
                <p className="text-base-content/60 text-sm mb-2">Failed</p>
                <p className="text-3xl font-bold text-error">
                  {importStats.failed}
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Instructions */}
        {!file && !success && (
          <div className="bg-base-200 border border-base-300 rounded-2xl p-6">
            <h3 className="text-lg font-bold text-base-content mb-4">
              File Format Requirements
            </h3>
            <div className="space-y-3 text-sm text-base-content/70">
              <p>• File must be in JSON format</p>
              <p>• Each item should have the required fields</p>
              <p>• Images should be provided as URLs</p>
              <p>• Check the documentation for the exact schema</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
