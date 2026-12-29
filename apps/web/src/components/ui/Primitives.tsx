"use client";

import React from "react";
import { clsx } from "clsx";
import { twMerge } from "tailwind-merge";
import { EduxLoader } from "./EduxLoader";

export function cn(...inputs: Array<string | undefined | null | false>): string {
  return twMerge(clsx(inputs));
}

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "outline" | "danger" | "ghost" | "amber";
  size?: "sm" | "md" | "lg";
  loading?: boolean;
}

export function Button({
  className,
  variant = "primary",
  size = "md",
  type = "button",
  loading = false,
  disabled,
  children,
  ...props
}: ButtonProps) {
  const variants: Record<NonNullable<ButtonProps["variant"]>, string> = {
    primary:
      "bg-[#141413] text-white hover:bg-[#2E2D2A] active:scale-[0.99] shadow-[0_1px_2px_rgba(20,20,19,0.12)]",
    secondary:
      "bg-[#0052CC] text-white hover:bg-[#0041A8] active:scale-[0.99] shadow-[0_1px_2px_rgba(0,82,204,0.16)]",
    outline:
      "bg-white text-[#141413] border border-[#E2E0DA] hover:bg-[#FAF9F6] hover:border-[#CFCBC2]",
    danger:
      "bg-red-600 text-white hover:bg-red-700 active:scale-[0.99]",
    ghost: "bg-transparent text-[#6E6C66] hover:text-[#141413] hover:bg-[#F3F2EE]",
    amber:
      "bg-[#9C3D0E] text-white hover:bg-[#7E310B] active:scale-[0.99]",
  };
  const sizes: Record<NonNullable<ButtonProps["size"]>, string> = {
    sm: "min-h-[34px] px-3 py-1.5 text-xs font-semibold",
    md: "min-h-[40px] px-4 py-2 text-[13.5px] font-semibold",
    lg: "min-h-[44px] px-5 py-2.5 text-sm font-semibold",
  };
  const loaderTone = variant === "outline" || variant === "ghost" ? "default" : "light";
  const loaderSize = size === "sm" ? 18 : size === "lg" ? 24 : 20;

  return (
    <button
      type={type}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={cn(
        "relative inline-flex items-center justify-center gap-2 rounded-xl tracking-[-0.01em] transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0052CC] focus-visible:ring-offset-2 disabled:opacity-45 disabled:pointer-events-none",
        loading && "disabled:opacity-90",
        variants[variant],
        sizes[size],
        className
      )}
      {...props}
    >
      {loading ? (
        <>
          <span className="invisible inline-flex items-center gap-2" aria-hidden="true">
            {children}
          </span>
          <span className="pointer-events-none absolute inset-0 flex items-center justify-center">
            <EduxLoader size={loaderSize} tone={loaderTone} label="Loading" />
          </span>
        </>
      ) : (
        children
      )}
    </button>
  );
}

export function Card({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        "rounded-2xl border border-[#E6E4DF] bg-white p-4 sm:p-5",
        className
      )}
      {...props}
    />
  );
}

export function Badge({
  className,
  tone = "teal",
  ...props
}: React.HTMLAttributes<HTMLSpanElement> & {
  tone?: "teal" | "amber" | "slate" | "emerald" | "red" | "blue";
}) {
  const tones = {
    teal: "bg-[#E6F4EF] text-[#057A4B] border-[#C1E4D8]",
    amber: "bg-[#FFF3EB] text-[#9C3D0E] border-[#F8D0B5]",
    slate: "bg-[#F5F4F0] text-[#55534E] border-[#E6E4DF]",
    emerald: "bg-[#ECFDF5] text-[#047857] border-[#A7F3D0]",
    red: "bg-red-50 text-red-700 border-red-200",
    blue: "bg-[#EEF4FF] text-[#0052CC] border-[#C7DCFF]",
  };
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold tracking-[-0.01em]",
        tones[tone],
        className
      )}
      {...props}
    />
  );
}

export function ProgressBar({
  value,
  label,
}: {
  value: number;
  label?: string;
}) {
  const clamped = Math.min(100, Math.max(0, Math.round(value)));
  return (
    <div className="w-full">
      {label && (
        <div className="mb-1.5 flex items-center justify-between text-xs font-medium text-[#6E6C66]">
          <span>{label}</span>
          <span className="font-mono font-semibold tabular-nums text-[#141413]">{clamped}%</span>
        </div>
      )}
      <div
        role="progressbar"
        aria-valuenow={clamped}
        aria-valuemin={0}
        aria-valuemax={100}
        className="h-1.5 w-full overflow-hidden rounded-full bg-[#ECEAE4]"
      >
        <div
          className="h-full rounded-full bg-[#0052CC] transition-[width] duration-300 ease-out"
          style={{ width: `${clamped}%` }}
        />
      </div>
    </div>
  );
}
