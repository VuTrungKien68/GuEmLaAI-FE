"use client";

import { useSearchParams } from "next/navigation";
import { LoginForm } from "../../components/auth";

export default function LoginPage() {
  const searchParams = useSearchParams();
  const referralCode = searchParams.get("referralCode");

  return (
    <div className="space-y-6">
      <div className="text-center">
        <h1 className="text-3xl font-bold text-gray-900">Welcome back</h1>
        <p className="mt-2 text-gray-600">Sign in to your account</p>
      </div>
      <LoginForm referralCode={referralCode} />
    </div>
  );
}
