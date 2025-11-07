"use client";

import { useSearchParams } from "next/navigation";
import { SignUpForm } from "../../components/auth";

export default function SignUpPage() {
  const searchParams = useSearchParams();
  const referralCode = searchParams.get("referralCode");

  return (
    <div className="bg-base-100 flex items-center justify-center py-4 sm:px-6 lg:px-4 rounded-3xl">
      <div className="w-full max-w-sm">
        <div className="space-y-4">
          <div className="text-center"></div>
          <SignUpForm referralCode={referralCode} />
        </div>
      </div>
    </div>
  );
}
