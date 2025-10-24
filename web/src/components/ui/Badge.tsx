import React from "react";
import { cn } from "@/lib/utils";

interface BadgeProps {
  children: React.ReactNode;
  color?: "purple" | "green" | "yellow" | "teal" | "gray" | "red" | "blue" | "orange";
  className?: string;
}

const Badge: React.FC<BadgeProps> = ({ children, color = "gray", className }) => {
  const colors: Record<string, string> = {
    purple: "bg-purple-200 text-black",
    green: "bg-green-200 text-black",
    yellow: "bg-yellow-200 text-black",
    teal: "bg-teal-200 text-black",
    gray: "bg-gray-200 text-black",
    red: "bg-red-200 text-black",
    blue: "bg-blue-200 text-black",
    orange: "bg-orange-200 text-black"
  };

  return (
    <span
      className={cn(
        "px-3 py-1 rounded-full text-sm font-medium shadow-button-1 transition-all duration-300 hover:scale-105",
        colors[color],
        className
      )}
    >
      {children}
    </span>
  );
};

export default Badge;