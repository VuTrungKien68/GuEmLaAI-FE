"use client";

import { useSearchParams } from "next/navigation";
import { LoginForm } from "../../components/auth";

export default function LoginPage() {
  const searchParams = useSearchParams();
  const referralCode = searchParams.get("referralCode");
  const message = searchParams.get("message");
  const returnUrl = searchParams.get("returnUrl");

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
          
          {message && (
            <div className="bg-orange-100 dark:bg-orange-900/30 border border-orange-300 dark:border-orange-700 text-orange-800 dark:text-orange-200 px-4 py-3 rounded-lg">
              <p className="text-sm text-center">{message}</p>
            </div>
          )}
          
          <LoginForm referralCode={referralCode} returnUrl={returnUrl} />
        </div>
      </div>
    </div>
  );
}
