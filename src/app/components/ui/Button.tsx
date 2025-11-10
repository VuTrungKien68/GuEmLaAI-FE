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
      "bg-gradient-to-r from-accent to-error hover:from-accent/80 hover:to-error/80 text-accent-content focus:ring-accent active:from-accent/60 active:to-error/60 shadow-md hover:shadow-lg transform hover:scale-105 transition-all",
    secondary:
      "bg-base-300 hover:bg-base-300/80 text-base-content focus:ring-base-content active:bg-base-300/60 border border-base-300",
    ghost:
      "bg-transparent hover:bg-base-200 text-base-content focus:ring-base-300 active:bg-base-300",
    danger:
      "bg-error hover:bg-error/80 text-error-content focus:ring-error active:bg-error/60",
    success:
      "bg-success hover:bg-success/80 text-success-content focus:ring-success active:bg-success/60",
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
