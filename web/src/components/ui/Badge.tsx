import React from "react";
import { cn } from "@/lib/utils";

export type BadgeColor =
  | "green"
  | "red"
  | "yellow"
  | "blue"
  | "purple"
  | "teal"
  | "orange"
  | "gray"
  | "signal";

const COLOR_CLASSES: Record<BadgeColor, string> = {
  green:
    "bg-emerald-50 text-emerald-900 border-emerald-700/40 dark:bg-emerald-500/12 dark:text-[#00e676] dark:border-[#00e676]/45",
  signal:
    "bg-[var(--signal-soft)] text-[var(--signal)] border-[var(--signal-line)]",
  red: "bg-red-50 text-red-900 border-red-700/35 dark:bg-red-500/12 dark:text-red-300 dark:border-red-500/40",
  yellow:
    "bg-amber-50 text-amber-900 border-amber-700/35 dark:bg-amber-500/12 dark:text-amber-300 dark:border-amber-500/40",
  blue: "bg-blue-50 text-blue-900 border-blue-700/35 dark:bg-blue-500/12 dark:text-blue-300 dark:border-blue-500/40",
  purple:
    "bg-purple-50 text-purple-900 border-purple-700/35 dark:bg-purple-500/12 dark:text-purple-300 dark:border-purple-500/40",
  teal: "bg-teal-50 text-teal-900 border-teal-700/35 dark:bg-teal-500/12 dark:text-teal-300 dark:border-teal-500/40",
  orange:
    "bg-orange-50 text-orange-900 border-orange-700/35 dark:bg-orange-500/12 dark:text-orange-300 dark:border-orange-500/40",
  gray: "bg-[var(--surface-2)] text-[var(--fg-muted)] border-[var(--border)]",
};

interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  children: React.ReactNode;
  color?: BadgeColor;
}

const Badge: React.FC<BadgeProps> = ({
  children,
  color = "gray",
  className,
  ...props
}) => {
  return (
    <span
      {...props}
      className={cn(
        "inline-flex items-center gap-1 rounded-[3px] border px-2 py-0.5 font-mono text-[11px] font-semibold uppercase tracking-[0.04em] leading-4 whitespace-nowrap",
        COLOR_CLASSES[color] || COLOR_CLASSES.gray,
        className
      )}
    >
      {children}
    </span>
  );
};

export default Badge;
