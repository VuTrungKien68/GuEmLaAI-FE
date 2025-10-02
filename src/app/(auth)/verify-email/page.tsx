import { VerifyEmailForm } from "../../components/auth";

export default function VerifyEmailPage() {
  return (
    <div className="space-y-6">
      <div className="text-center">
        <h1 className="text-3xl font-bold text-gray-900">Email Verification</h1>
        <p className="mt-2 text-gray-600">
          We are verifying your email. This may take a moment.
        </p>
      </div>
      <VerifyEmailForm />
    </div>
  );
}
