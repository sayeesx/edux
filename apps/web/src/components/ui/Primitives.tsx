"use client";

import React from "react";
import { clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: Array<string | undefined | null | false>): string {
  return twMerge(clsx(inputs));
}

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "outline" | "danger" | "ghost" | "amber";
  size?: "sm" | "md" | "lg";
}

export function Button({
  className,
  variant = "primary",
  size = "md",
  type = "button",
  ...props
}: ButtonProps) {
  const variants: Record<NonNullable<ButtonProps["variant"]>, string> = {
    primary:
      "bg-[#1B1A18] text-[#FEFDFB] hover:bg-[#32302C] active:scale-[0.99] shadow-[0_1px_2px_rgba(27,26,24,0.10)]",
    secondary:
      "bg-[#035D44] text-white hover:bg-[#024B37] active:scale-[0.99] shadow-[0_1px_2px_rgba(3,93,68,0.14)]",
    outline:
      "bg-[#FEFDFB] text-[#1B1A18] border border-[#E6E3DC] hover:bg-[#F4F3F0] hover:border-[#D4CFC4]",
    danger:
      "bg-red-600 text-white hover:bg-red-700 active:scale-[0.99]",
    ghost: "bg-transparent text-[#6B6860] hover:text-[#1B1A18] hover:bg-[#F4F3F0]",
    amber:
      "bg-[#B53D0A] text-white hover:bg-[#933108] active:scale-[0.99]",
  };
  const sizes: Record<NonNullable<ButtonProps["size"]>, string> = {
    sm: "min-h-[34px] px-3 py-1.5 text-xs font-medium",
    md: "min-h-[40px] px-4 py-2 text-sm font-medium",
    lg: "min-h-[44px] px-5 py-2.5 text-sm font-medium",
  };
  return (
    <button
      type={type}
      className={cn(
        "inline-flex items-center justify-center gap-2 rounded-xl tracking-[-0.01em] transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#035D44] focus-visible:ring-offset-2 disabled:opacity-45 disabled:pointer-events-none",
        variants[variant],
        sizes[size],
        className
      )}
      {...props}
    />
  );
}

export function Card({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        "rounded-[20px] border border-[#E6E3DC] bg-[#FEFDFB] p-5 shadow-[0_2px_8px_rgba(27,26,24,0.03)]",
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
    teal: "bg-[#E6F4EF] text-[#035D44] border-[#C1E4D8]",
    amber: "bg-[#FFF3ED] text-[#B53D0A] border-[#F9D0BC]",
    slate: "bg-[#F4F3F0] text-[#55534E] border-[#E6E3DC]",
    emerald: "bg-[#FCFEE2] text-[#4E5A00] border-[#E1E98C]",
    red: "bg-red-50 text-red-800 border-red-200/80",
    blue: "bg-[#F0F8FF] text-[#395AFA] border-[#CBE0FE]",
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
        <div className="mb-1.5 flex items-center justify-between text-xs font-medium text-[#6B6860]">
          <span>{label}</span>
          <span className="font-mono font-medium tabular-nums text-[#1B1A18]">{clamped}%</span>
        </div>
      )}
      <div
        role="progressbar"
        aria-valuenow={clamped}
        aria-valuemin={0}
        aria-valuemax={100}
        className="h-1.5 w-full overflow-hidden rounded-full bg-[#ECE9E2]"
      >
        <div
          className="h-full rounded-full bg-[#035D44] transition-all duration-300 ease-out"
          style={{ width: `${clamped}%` }}
        />
      </div>
    </div>
  );
}
