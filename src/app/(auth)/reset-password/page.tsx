import { ResetPasswordForm } from "../../components/auth";

export default function ResetPasswordPage() {
  return (
    <div className="space-y-6">
      <div className="text-center">
        <h1 className="text-3xl font-bold text-gray-900">Reset Password</h1>
        <p className="mt-2 text-gray-600">
          Enter your new password below to reset your account access.
        </p>
      </div>
      <ResetPasswordForm />
    </div>
  );
}
