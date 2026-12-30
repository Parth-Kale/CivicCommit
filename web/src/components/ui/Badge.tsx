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
    "bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-500/15 dark:text-[#00e676] dark:border-[#00e676]/40",
  signal:
    "bg-[var(--signal-soft)] text-[var(--signal)] border-[var(--signal-line)]",
  red: "bg-red-50 text-red-800 border-red-200 dark:bg-red-500/15 dark:text-red-300 dark:border-red-500/35",
  yellow:
    "bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-500/35",
  blue: "bg-blue-50 text-blue-800 border-blue-200 dark:bg-blue-500/15 dark:text-blue-300 dark:border-blue-500/35",
  purple:
    "bg-purple-50 text-purple-800 border-purple-200 dark:bg-purple-500/15 dark:text-purple-300 dark:border-purple-500/35",
  teal: "bg-teal-50 text-teal-800 border-teal-200 dark:bg-teal-500/15 dark:text-teal-300 dark:border-teal-500/35",
  orange:
    "bg-orange-50 text-orange-800 border-orange-200 dark:bg-orange-500/15 dark:text-orange-300 dark:border-orange-500/35",
  gray: "bg-stone-100 text-stone-700 border-stone-200 dark:bg-slate-800/80 dark:text-slate-300 dark:border-slate-700",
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
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold leading-5 whitespace-nowrap",
        COLOR_CLASSES[color] || COLOR_CLASSES.gray,
        className
      )}
    >
      {children}
    </span>
  );
};

export default Badge;
