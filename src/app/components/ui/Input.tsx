import React from "react";
import { LucideIcon } from "lucide-react";

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  icon?: LucideIcon;
  iconPosition?: "left" | "right";
  fullWidth?: boolean;
  responsive?: boolean;
}

export const Input: React.FC<InputProps> = ({
  label,
  error,
  icon: Icon,
  iconPosition = "left",
  fullWidth = false,
  responsive = true,
  className = "",
  ...props
}) => {
  const baseStyles =
    "bg-base-100 border border-base-300 rounded-full focus:outline-none focus:ring-2 focus:ring-accent focus:bg-base-100 focus:border-accent transition-all text-base-content placeholder-base-content/40";

  const sizeStyles = responsive
    ? "px-4 py-2 text-xs sm:text-sm"
    : "px-4 py-2 text-sm";

  const iconStyles = responsive ? "w-4 h-4 sm:w-5 sm:h-5" : "w-4 h-4";

  const paddingWithIcon =
    Icon && iconPosition === "left" ? "pl-10 sm:pl-11" : "";
  const paddingWithIconRight =
    Icon && iconPosition === "right" ? "pr-10 sm:pr-11" : "";

  return (
    <div className={fullWidth ? "w-full" : ""}>
      {label && (
        <label
          className={`block mb-2 font-medium text-base-content ${
            responsive ? "text-sm sm:text-base" : "text-sm"
          }`}
        >
          {label}
        </label>
      )}
      <div className="relative">
        {Icon && iconPosition === "left" && (
          <Icon
            className={`absolute left-3 sm:left-3 top-1/2 -translate-y-1/2 text-base-content/50 ${iconStyles}`}
          />
        )}
        <input
          className={`${baseStyles} ${sizeStyles} ${paddingWithIcon} ${paddingWithIconRight} ${
            fullWidth ? "w-full" : ""
          } ${error ? "ring-2 ring-error border-error" : ""} ${className}`}
          {...props}
        />
        {Icon && iconPosition === "right" && (
          <Icon
            className={`absolute right-3 sm:right-3 top-1/2 -translate-y-1/2 text-base-content/50 ${iconStyles}`}
          />
        )}
      </div>
      {error && (
        <p
          className={`mt-1 text-error ${
            responsive ? "text-xs sm:text-sm" : "text-xs"
          }`}
        >
          {error}
        </p>
      )}
    </div>
  );
};
