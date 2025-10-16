import React from "react";

interface GridProps {
  children: React.ReactNode;
  cols?: {
    default?: number;
    sm?: number;
    md?: number;
    lg?: number;
    xl?: number;
    "2xl"?: number;
  };
  gap?: number;
  autoFit?: boolean;
  minItemWidth?: number;
  className?: string;
}

export const Grid: React.FC<GridProps> = ({
  children,
  cols = { default: 1, sm: 2, md: 3, lg: 4, xl: 5 },
  gap = 4,
  autoFit = false,
  minItemWidth = 150,
  className = "",
}) => {
  // Auto-fit grid (fluid, no breakpoints needed)
  if (autoFit) {
    return (
      <div
        className={`grid gap-${gap} ${className}`}
        style={{
          gridTemplateColumns: `repeat(auto-fit, minmax(${minItemWidth}px, 1fr))`,
        }}
      >
        {children}
      </div>
    );
  }

  // Responsive grid with breakpoints
  const colClasses = [
    cols.default ? `grid-cols-${cols.default}` : "",
    cols.sm ? `sm:grid-cols-${cols.sm}` : "",
    cols.md ? `md:grid-cols-${cols.md}` : "",
    cols.lg ? `lg:grid-cols-${cols.lg}` : "",
    cols.xl ? `xl:grid-cols-${cols.xl}` : "",
    cols["2xl"] ? `2xl:grid-cols-${cols["2xl"]}` : "",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <div className={`grid ${colClasses} gap-${gap} ${className}`}>
      {children}
    </div>
  );
};
