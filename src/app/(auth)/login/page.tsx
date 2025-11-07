"use client";

import { useSearchParams } from "next/navigation";
import { LoginForm } from "../../components/auth";

export default function LoginPage() {
  const searchParams = useSearchParams();
  const referralCode = searchParams.get("referralCode");

  return (
    <div className="bg-base-100 flex items-center justify-center pt-10 py-8 sm:px-6 lg:px-8 rounded-3xl">
      <div className="w-full max-w-sm">
        <div className="space-y-6">
          <div className="text-center">
            <h1 className="text-3xl sm:text-4xl font-bold text-base-content break-words">
              Welcome back
            </h1>
            <p className="mt-2 text-base-content/60">Sign in to your account</p>
          </div>
          <LoginForm referralCode={referralCode} />
        </div>
      </div>
    </div>
  );
}
