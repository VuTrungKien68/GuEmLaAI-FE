import { ForgotPasswordForm } from "../../components/auth";

export default function ForgotPasswordPage() {
  return (
    <div className="bg-base-100 flex items-center justify-center py-4 sm:px-6 lg:px-4 rounded-3xl">
      <div className="w-full max-w-sm">
        <div className="space-y-4">
          <h1 className="text-3xl text-base-content font-bold ">
            Forgot Password
          </h1>
          <p className="mt-2 text-sm text-base-content">
            Enter your email below, and we’ll send you a link to reset your
            password.
          </p>
          <div className="text-center"></div>
          <ForgotPasswordForm />
        </div>
      </div>
    </div>
  );
}
