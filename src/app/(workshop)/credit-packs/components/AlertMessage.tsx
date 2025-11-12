import { CheckCircle2 } from "lucide-react";

interface AlertMessageProps {
  type: "success" | "error";
  message: string;
}

export function AlertMessage({ type, message }: AlertMessageProps) {
  const isSuccess = type === "success";

  return (
    <div
      className={`${
        isSuccess
          ? "bg-success/10 border-success"
          : "bg-error/10 border-error"
      } border rounded-lg p-4 mb-8`}
    >
      <div className="flex items-center space-x-2">
        {isSuccess ? (
          <CheckCircle2 className="w-5 h-5 text-success" />
        ) : (
          <svg
            className="w-5 h-5 text-error"
            fill="currentColor"
            viewBox="0 0 20 20"
          >
            <path
              fillRule="evenodd"
              d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z"
              clipRule="evenodd"
            />
          </svg>
        )}
        <p
          className={`${
            isSuccess ? "text-success" : "text-error"
          } font-medium`}
        >
          {message}
        </p>
      </div>
    </div>
  );
}
