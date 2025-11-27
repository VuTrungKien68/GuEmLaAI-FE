"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";

type Props = {
  imageUrl?: string;
};

export default function SharePageClient({ imageUrl: initialImageUrl }: Props) {
  const router = useRouter();
  const [imageUrl, setImageUrl] = useState<string | null>(initialImageUrl || null);
  const [loading, setLoading] = useState(!initialImageUrl);

  useEffect(() => {
    const resolveImage = async () => {
      if (!initialImageUrl) return;

      // If initialImageUrl looks like a filename (not starting with http), ask backend for presigned URL
      if (!(initialImageUrl.startsWith("http://") || initialImageUrl.startsWith("https://"))) {
        try {
          setLoading(true);
          const backend = process.env.NEXT_PUBLIC_BACKEND_URL || "";
          if (backend) {
            const res = await fetch(`${backend.replace(/\/+$/, "")}/api/Wasabi/presigned-url/${encodeURIComponent(initialImageUrl)}`);
            if (res.ok) {
              const data = await res.json();
              setImageUrl(data.url || data.presignedUrl || data.src || null);
            } else {
              console.warn("Presign endpoint returned", res.status);
              setImageUrl(null);
            }
          } else {
            setImageUrl(null);
          }
        } catch (err) {
          console.error("Failed to resolve presigned url client-side:", err);
          setImageUrl(null);
        } finally {
          setLoading(false);
        }
      } else {
        setImageUrl(initialImageUrl);
        setLoading(false);
      }
    };

    resolveImage();
  }, [initialImageUrl]);

  const handleGoToApp = () => {
    router.push("/generate");
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-purple-50 via-pink-50 to-cyan-50 flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="w-12 h-12 animate-spin text-cyan-500 mx-auto mb-4" />
          <p className="text-gray-600">Loading shared image...</p>
        </div>
      </div>
    );
  }

  if (!imageUrl) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-purple-50 via-pink-50 to-cyan-50 flex items-center justify-center">
        <div className="text-center max-w-md mx-auto p-8">
          <h1 className="text-2xl font-bold text-gray-800 mb-4">
            Image Not Found
          </h1>
          <p className="text-gray-600 mb-6">
            The shared image could not be found or the link is invalid.
          </p>
          <button
            onClick={handleGoToApp}
            className="px-6 py-3 bg-cyan-500 text-white rounded-lg hover:bg-cyan-600 transition-colors"
          >
            Try AI Fashion Try-On
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 via-pink-50 to-cyan-50">
      <div className="container mx-auto px-4 py-12">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-gray-800 mb-2">
            AI-Generated Fashion Try-On
          </h1>
          <p className="text-gray-600">
            Created with GuEmLaAI - Virtual Fashion Try-On
          </p>
        </div>

        {/* Image Display */}
        <div className="max-w-4xl mx-auto">
          <div className="bg-white rounded-2xl shadow-2xl p-8">
            <div className="relative">
              <img
                src={imageUrl}
                alt="AI-generated fashion try-on result"
                className="w-full h-auto rounded-lg"
              />
            </div>

            {/* Action Buttons */}
            <div className="mt-8 flex flex-col sm:flex-row gap-4 justify-center">
              <button
                onClick={handleGoToApp}
                className="px-8 py-3 bg-gradient-to-r from-cyan-500 to-purple-500 text-white rounded-lg hover:from-cyan-600 hover:to-purple-600 transition-all shadow-lg hover:shadow-xl font-semibold"
              >
                Create Your Own Try-On
              </button>
              <a
                href={imageUrl}
                download="ai-fashion-tryon.png"
                className="px-8 py-3 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 transition-colors font-semibold text-center"
              >
                Download Image
              </a>
            </div>
          </div>
        </div>

        {/* Footer Info */}
        <div className="text-center mt-12">
          <p className="text-gray-600 mb-2">
            Experience AI-powered virtual fashion try-on
          </p>
          <p className="text-sm text-gray-500">
            Try different outfits, styles, and backgrounds instantly
          </p>
        </div>
      </div>
    </div>
  );
}
