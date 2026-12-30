import React from "react";
import { AlertTriangle, CheckCircle2, Info, XCircle } from "lucide-react";
import Button from "./Button";
import { cn } from "@/lib/utils";

interface AlertAction {
  label: string;
  onClick?: () => void;
  href?: string;
  external?: boolean;
}

interface AlertProps {
  type: "warning" | "info" | "success" | "error";
  title: string;
  message: React.ReactNode;
  action?: AlertAction;
  secondaryAction?: AlertAction;
  className?: string;
}

const ALERT_STYLES = {
  warning: {
    container:
      "bg-amber-50 border-amber-300 text-amber-950 dark:bg-amber-500/10 dark:border-amber-500/35 dark:text-amber-100",
    icon: "text-amber-600 dark:text-amber-400",
    Icon: AlertTriangle,
  },
  info: {
    container:
      "bg-blue-50 border-blue-200 text-blue-950 dark:bg-blue-500/10 dark:border-blue-500/35 dark:text-blue-100",
    icon: "text-blue-600 dark:text-blue-400",
    Icon: Info,
  },
  success: {
    container:
      "bg-emerald-50 border-emerald-200 text-emerald-950 dark:bg-[var(--signal-soft)] dark:border-[var(--signal-line)] dark:text-emerald-100",
    icon: "text-emerald-700 dark:text-[var(--signal)]",
    Icon: CheckCircle2,
  },
  error: {
    container:
      "bg-red-50 border-red-200 text-red-950 dark:bg-red-500/10 dark:border-red-500/35 dark:text-red-100",
    icon: "text-red-700 dark:text-red-400",
    Icon: XCircle,
  },
} as const;

export default function Alert({
  type,
  title,
  message,
  action,
  secondaryAction,
  className,
}: AlertProps) {
  const { container, icon, Icon } = ALERT_STYLES[type];

  const renderAction = (a: AlertAction, variant: "secondary" | "outline") => {
    if (a.href) {
      return (
        <Button href={a.href} external={a.external} variant={variant} size="sm">
          {a.label}
        </Button>
      );
    }
    return (
      <Button onClick={a.onClick} variant={variant} size="sm">
        {a.label}
      </Button>
    );
  };

  return (
    <div
      role={type === "error" ? "alert" : "status"}
      className={cn("rounded-lg border p-4", container, className)}
    >
      <div className="flex gap-3">
        <Icon className={cn("h-5 w-5 shrink-0 mt-0.5", icon)} aria-hidden="true" />
        <div className="flex-1 min-w-0">
          <p className="text-sm font-semibold">{title}</p>
          <div className="mt-1 text-sm opacity-90 leading-relaxed">{message}</div>
          {(action || secondaryAction) && (
            <div className="mt-3 flex flex-wrap gap-2">
              {action && renderAction(action, "secondary")}
              {secondaryAction && renderAction(secondaryAction, "outline")}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
