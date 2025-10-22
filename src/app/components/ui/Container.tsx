import React from "react";

interface ContainerProps {
  children: React.ReactNode;
  maxWidth?: "sm" | "md" | "lg" | "xl" | "2xl" | "full";
  padding?: boolean;
  className?: string;
}

export const Container: React.FC<ContainerProps> = ({
  children,
  maxWidth = "xl",
  padding = true,
  className = "",
}) => {
  const maxWidthStyles = {
    sm: "max-w-screen-sm", // 640px
    md: "max-w-screen-md", // 768px
    lg: "max-w-screen-lg", // 1024px
    xl: "max-w-7xl", // 1280px
    "2xl": "max-w-screen-2xl", // 1536px
    full: "max-w-full",
  };

  const paddingStyles = padding ? "px-4 sm:px-6 lg:px-8" : "";

  return (
    <div
      className={`mx-auto ${maxWidthStyles[maxWidth]} ${paddingStyles} ${className}`}
    >
      {children}
    </div>
  );
};
