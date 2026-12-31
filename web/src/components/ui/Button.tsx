import React from "react";
import Link from "next/link";
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

type ButtonVariant =
  | "primary"
  | "secondary"
  | "outline"
  | "ghost"
  | "danger"
  | "signal";
type ButtonSize = "sm" | "md" | "lg";

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    "letterpress-btn bg-[var(--accent)] text-[var(--accent-fg)] border-2 border-[var(--border-strong)] shadow-[4px_4px_0_var(--btn-shadow)] hover:bg-[var(--accent-hover)] hover:-translate-x-[2px] hover:-translate-y-[2px] hover:shadow-[6px_6px_0_var(--btn-shadow)] active:translate-x-[2px] active:translate-y-[2px] active:shadow-[1px_1px_0_var(--btn-shadow)]",
  secondary:
    "bg-[var(--bg-subtle)] text-[var(--fg)] border-2 border-[var(--border-strong)] shadow-[3px_3px_0_var(--card-offset)] hover:bg-[var(--surface)] hover:-translate-x-[1px] hover:-translate-y-[1px] hover:shadow-[4px_4px_0_var(--btn-shadow)] active:translate-x-[2px] active:translate-y-[2px] active:shadow-[1px_1px_0_var(--btn-shadow)]",
  outline:
    "letterpress-btn bg-[var(--surface)] text-[var(--fg)] border-2 border-[var(--border-strong)] shadow-[4px_4px_0_var(--btn-shadow)] hover:bg-[var(--surface-2)] hover:-translate-x-[2px] hover:-translate-y-[2px] hover:shadow-[6px_6px_0_var(--btn-shadow)] active:translate-x-[2px] active:translate-y-[2px] active:shadow-[1px_1px_0_var(--btn-shadow)]",
  ghost:
    "bg-transparent text-[var(--fg-muted)] border-2 border-transparent hover:text-[var(--fg)] hover:bg-[var(--surface-2)] hover:border-[var(--border)]",
  danger:
    "bg-red-700 text-white border-2 border-[var(--border-strong)] dark:bg-red-600 dark:border-red-300 shadow-[3px_3px_0_var(--btn-shadow)] hover:bg-red-800 dark:hover:bg-red-500 hover:-translate-x-[1px] hover:-translate-y-[1px] active:translate-x-[2px] active:translate-y-[2px] active:shadow-[1px_1px_0_var(--btn-shadow)]",
  signal:
    "bg-[var(--signal-soft)] text-[var(--signal)] border-2 border-[var(--signal-line)] shadow-[3px_3px_0_var(--card-offset)] hover:-translate-x-[1px] hover:-translate-y-[1px] hover:shadow-[4px_4px_0_var(--signal-line)] active:translate-x-[2px] active:translate-y-[2px] active:shadow-[1px_1px_0_var(--signal-line)]",
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: "letterpress-btn-sm px-3 py-1.5 text-xs font-mono uppercase tracking-[0.06em] rounded-[2px] min-h-[32px] shadow-[2px_2px_0_var(--btn-shadow)]",
  md: "px-5 py-2.5 text-xs font-mono font-semibold uppercase tracking-[0.08em] rounded-[2px] min-h-[42px]",
  lg: "px-7 py-3.5 text-sm font-mono font-semibold uppercase tracking-[0.1em] rounded-[2px] min-h-[50px]",
};

interface BaseProps {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  className?: string;
  children: React.ReactNode;
}

type ButtonAsButton = BaseProps &
  Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, keyof BaseProps> & {
    href?: undefined;
    external?: undefined;
  };

type ButtonAsLink = BaseProps & {
  href: string;
  external?: boolean;
  target?: string;
  rel?: string;
  onClick?: React.MouseEventHandler<HTMLAnchorElement>;
  "aria-label"?: string;
  title?: string;
};

export type ButtonProps = ButtonAsButton | ButtonAsLink;

const BASE_CLASSES =
  "inline-flex items-center justify-center gap-2 font-semibold transition-[transform,box-shadow,background-color,border-color] duration-150 ease-[steps(2,end)] cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none disabled:shadow-none whitespace-nowrap select-none";

const Button: React.FC<ButtonProps> = (props) => {
  const {
    variant = "primary",
    size = "md",
    loading = false,
    className,
    children,
  } = props;

  const classes = cn(
    BASE_CLASSES,
    VARIANT_CLASSES[variant],
    SIZE_CLASSES[size],
    variant === "ghost" && "shadow-none",
    className
  );

  if (typeof props.href === "string") {
    const { href, external, target, rel, onClick, title } = props;
    const ariaLabel = props["aria-label"];
    if (external) {
      return (
        <a
          href={href}
          target={target ?? "_blank"}
          rel={rel ?? "noopener noreferrer"}
          className={classes}
          onClick={onClick}
          title={title}
          aria-label={ariaLabel}
        >
          {children}
        </a>
      );
    }
    return (
      <Link
        href={href}
        className={classes}
        onClick={onClick}
        title={title}
        aria-label={ariaLabel}
      >
        {children}
      </Link>
    );
  }

  const { type = "button", disabled, ...rest } = props as ButtonAsButton;

  return (
    <button
      {...rest}
      type={type}
      disabled={disabled || loading}
      className={classes}
    >
      {loading && (
        <Loader2 className="h-4 w-4 animate-spin shrink-0" aria-hidden="true" />
      )}
      {children}
    </button>
  );
};

export default Button;
