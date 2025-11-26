"use client";

import React, { useState } from "react";
import { X, Facebook, Twitter, Mail, Link2, Download } from "lucide-react";

interface Props {
  isOpen: boolean;
  onClose: () => void;
  // imageId is either a filename (preferred) or a full URL fallback
  imageId: string | null;
}

export default function ShareModalLocal({ isOpen, onClose, imageId }: Props) {
  const [copied, setCopied] = useState(false);

  if (!isOpen) return null;

  const sharePageBase = (process.env.NEXT_PUBLIC_FRONTEND_URL && process.env.NEXT_PUBLIC_FRONTEND_URL !== "")
    ? process.env.NEXT_PUBLIC_FRONTEND_URL.replace(/\/+$/, "")
    : (typeof window !== "undefined" ? window.location.origin : "");

  const extractName = (id: string) => {
    try {
      if (!id) return "";
      if (id.startsWith("http://") || id.startsWith("https://")) {
        const u = new URL(id);
        const seg = u.pathname.split("/").filter(Boolean).pop();
        return seg ? seg.split("?")[0] : id;
      }
      return id;
    } catch (e) {
      const parts = id.split("/");
      return parts[parts.length - 1].split("?")[0] || id;
    }
  };

  const shareParam = imageId ? extractName(imageId) : "";
  const shareUrl = `${sharePageBase}/share?img=${encodeURIComponent(shareParam)}`;

  const openWindow = (url: string) => window.open(url, "_blank", "width=600,height=600");

  const onFacebook = () => openWindow(`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(shareUrl)}`);
  const onTwitter = () => openWindow(`https://twitter.com/intent/tweet?url=${encodeURIComponent(shareUrl)}&text=${encodeURIComponent("Check out my AI try-on")}`);
  const onEmail = () => { window.location.href = `mailto:?subject=${encodeURIComponent("My AI try-on")}&body=${encodeURIComponent(shareUrl)}`; };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error("Copy failed", err);
    }
  };

  return (
    <div className="modal modal-open">
      <div className="modal-box max-w-sm">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-lg font-semibold">Share</h3>
          <button onClick={onClose} className="btn btn-ghost btn-sm">
            <X size={18} />
          </button>
        </div>

        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <button onClick={onFacebook} className="btn btn-primary w-full inline-flex items-center justify-center gap-2">
              <Facebook size={16} /> <span>Facebook</span>
            </button>
            <button onClick={onTwitter} className="btn btn-info w-full inline-flex items-center justify-center gap-2">
              <Twitter size={16} /> <span>Twitter</span>
            </button>
            <button onClick={onEmail} className="btn btn-secondary w-full inline-flex items-center justify-center gap-2">
              <Mail size={16} /> <span>Email</span>
            </button>
            <button onClick={handleCopy} className="btn w-full inline-flex items-center justify-center gap-2">
              <Link2 size={16} /> <span>{copied ? "Copied" : "Copy Link"}</span>
            </button>
          </div>

          <div>
            <a href={shareUrl} target="_blank" rel="noreferrer" className="btn btn-outline w-full inline-flex items-center justify-center gap-2">
              <Download size={16} /> <span>Open Share Page</span>
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
