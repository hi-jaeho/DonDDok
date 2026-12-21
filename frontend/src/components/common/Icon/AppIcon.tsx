"use client";

interface AppIconProps {
  name: string;
  className?: string;
  size?: number;
  label?: string;
}

export function AppIcon({ name, className = "", size = 20, label }: AppIconProps) {
  return (
    <span
      className={`material-symbols-outlined select-none ${className}`}
      style={{ fontSize: size, width: size, height: size }}
      aria-hidden={label ? undefined : true}
      aria-label={label}
      role={label ? "img" : undefined}
    >
      {name}
    </span>
  );
}