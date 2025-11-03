"use client";

import { useSearchParams } from "next/navigation";
import { SignUpForm } from "../../components/auth";

export default function SignUpPage() {
  const searchParams = useSearchParams();
  const referralCode = searchParams.get("referralCode");

  return (
    <div className="space-y-6">
      <div className="text-center">
        <h1 className="text-3xl font-bold text-gray-900">Create Account</h1>
        <p className="mt-2 text-gray-600">Join us today</p>
      </div>
      <SignUpForm referralCode={referralCode} />
    </div>
  );
}
