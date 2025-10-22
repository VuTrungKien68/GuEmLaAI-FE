import React from "react";
import { LucideIcon } from "lucide-react";

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "ghost" | "danger" | "success";
  size?: "sm" | "md" | "lg";
  responsive?: boolean;
  fullWidth?: boolean;
  icon?: LucideIcon;
  iconPosition?: "left" | "right";
  loading?: boolean;
  children: React.ReactNode;
}

export const Button: React.FC<ButtonProps> = ({
  variant = "primary",
  size = "md",
  responsive = true,
  fullWidth = false,
  icon: Icon,
  iconPosition = "left",
  loading = false,
  children,
  className = "",
  disabled,
  ...props
}) => {
  const baseStyles =
    "rounded-full font-semibold transition-colors flex items-center justify-center space-x-2 disabled:opacity-50 disabled:cursor-not-allowed focus:outline-none focus:ring-2 focus:ring-offset-2";

  const variants = {
    primary:
      "bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-700 hover:to-cyan-700 text-white focus:ring-blue-500 active:from-blue-800 active:to-cyan-800 shadow-md hover:shadow-lg transform hover:scale-105 transition-all",
    secondary:
      "bg-gray-200 hover:bg-gray-300 text-gray-900 focus:ring-gray-400 active:bg-gray-400",
    ghost:
      "bg-transparent hover:bg-gray-100 text-gray-700 focus:ring-gray-300 active:bg-gray-200",
    danger:
      "bg-red-500 hover:bg-red-600 text-white focus:ring-red-400 active:bg-red-700",
    success:
      "bg-green-600 hover:bg-green-700 text-white focus:ring-green-500 active:bg-green-800",
  };

  const sizes = {
    sm: responsive
      ? "px-3 sm:px-4 py-1.5 sm:py-2 text-xs sm:text-sm"
      : "px-3 py-1.5 text-xs",
    md: responsive
      ? "px-4 sm:px-6 py-2 sm:py-2.5 text-sm sm:text-base"
      : "px-4 py-2 text-sm",
    lg: responsive
      ? "px-6 sm:px-8 py-2.5 sm:py-3 text-base sm:text-lg"
      : "px-6 py-2.5 text-base",
  };

  const iconSizes = {
    sm: responsive ? "w-3 h-3 sm:w-4 sm:h-4" : "w-3 h-3",
    md: responsive ? "w-4 h-4 sm:w-5 sm:h-5" : "w-4 h-4",
    lg: responsive ? "w-5 h-5 sm:w-6 sm:h-6" : "w-5 h-5",
  };

  return (
    <button
      className={`${baseStyles} ${variants[variant]} ${sizes[size]} ${
        fullWidth ? "w-full" : ""
      } ${className}`}
      disabled={disabled || loading}
      {...props}
    >
      {loading ? (
        <>
          <svg
            className={`animate-spin ${iconSizes[size]}`}
            xmlns="http://www.w3.org/2000/svg"
            fill="none"
            viewBox="0 0 24 24"
          >
            <circle
              className="opacity-25"
              cx="12"
              cy="12"
              r="10"
              stroke="currentColor"
              strokeWidth="4"
            ></circle>
            <path
              className="opacity-75"
              fill="currentColor"
              d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
            ></path>
          </svg>
          <span>Loading...</span>
        </>
      ) : (
        <>
          {Icon && iconPosition === "left" && (
            <Icon className={iconSizes[size]} />
          )}
          <span>{children}</span>
          {Icon && iconPosition === "right" && (
            <Icon className={iconSizes[size]} />
          )}
        </>
      )}
    </button>
  );
};
