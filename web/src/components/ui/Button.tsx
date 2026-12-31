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
    "bg-[var(--accent)] text-[var(--accent-fg)] border border-[var(--border-strong)] shadow-[2px_2px_0_var(--card-offset)] hover:bg-[var(--accent-hover)] hover:-translate-x-[1px] hover:-translate-y-[1px] hover:shadow-[3px_3px_0_var(--card-offset)]",
  secondary:
    "bg-[var(--surface-2)] text-[var(--fg)] border border-[var(--border)] shadow-[2px_2px_0_var(--card-offset)] hover:border-[var(--border-strong)] hover:-translate-x-[1px] hover:-translate-y-[1px]",
  outline:
    "bg-[var(--surface)] text-[var(--fg)] border border-[var(--border-strong)] shadow-[2px_2px_0_var(--card-offset)] hover:bg-[var(--surface-2)] hover:-translate-x-[1px] hover:-translate-y-[1px] hover:shadow-[3px_3px_0_var(--card-offset)]",
  ghost:
    "bg-transparent text-[var(--fg-muted)] border border-transparent hover:text-[var(--fg)] hover:bg-[var(--surface-2)]",
  danger:
    "bg-red-700 text-white border border-red-900 dark:bg-red-600 dark:border-red-400 hover:bg-red-800 dark:hover:bg-red-500 shadow-[2px_2px_0_var(--card-offset)]",
  signal:
    "bg-[var(--signal-soft)] text-[var(--signal)] border border-[var(--signal-line)] shadow-[2px_2px_0_var(--card-offset)] hover:-translate-x-[1px] hover:-translate-y-[1px]",
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: "px-3 py-1.5 text-xs rounded-[4px] min-h-[32px]",
  md: "px-4 py-2 text-sm font-semibold rounded-[4px] min-h-[38px]",
  lg: "px-5 py-2.5 text-sm font-semibold rounded-[4px] min-h-[44px]",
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
  "inline-flex items-center justify-center gap-2 font-semibold transition-[transform,box-shadow,background-color,border-color] duration-150 ease-[steps(2,end)] cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none whitespace-nowrap select-none";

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
